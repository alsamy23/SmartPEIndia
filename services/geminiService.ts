import { BoardType, LessonPlan, YearlyPlan, TheoryContent, Language, FitnessAssessment, BiomechanicsConcept, TestPaper } from "../types.ts";
import { auth } from "./firebase.ts";
import { reportAIFailure } from "./telemetryService.ts";
import { redactFreeTextPII, sanitizePromptParams } from "../utils/privacyRedaction.ts";
import { scoreKheloBattery } from "../utils/kheloScoring.ts";
import { buildLessonPlanSupportCode, classifyLessonPlanError, LessonPlanFallbackReason, sanitizeLessonPlanSupportCode } from "../utils/lessonPlanSource.ts";
import { buildLessonPlanTrialFields, LESSON_PLAN_RESPONSE_SCHEMA, LessonPlanTrialFields } from "../utils/lessonPlanTrial.ts";
import { lessonDiagramDataUrl } from "../utils/lessonDiagram.ts";
import { getComprehensiveMindMapFallback, getComprehensiveTheoryFallback } from "./cbseTheoryDatabase.ts";
// Honest labelling (additive): every tool result below carries an explicit
// source tag ('ai' | 'template') + true fallback reason, so components can
// never present template fallback content as AI-generated. See
// utils/contentSource.ts.
import { classifyContentError, isUsableSkillProgression, type ContentFallbackReason, type ContentSourceInfo } from "../utils/contentSource.ts";
import {
  buildGamesRubricFallback,
  buildUnitPlanFallback,
  buildAIToolContentFallback,
  buildTestPaperFallback,
  buildLessonPlanFallback,
  buildStateComplianceFallback,
  buildSkillProgressionFallback,
  buildBiomechanicsFallback,
  buildSportsRuleFallback,
  buildParentLetterFallback,
  buildWeeklyAcademicPlanFallback
} from "./toolFallbacks.ts";

function escapeXmlText(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const callAIBase = async (payload: any, retries = 2, timeoutMs = 65000): Promise<any> => {
  // Map deprecated/legacy names to current best supported model
  const m = (payload.model || "").toLowerCase();
  if (m.includes("3.1-pro") || m.includes("pro-preview") || m.includes("pro")) {
    payload.model = "gemini-3.1-pro-preview";
  } else if (m.includes("3.8-flash") || m.includes("flash-large")) {
    payload.model = "gemini-3.8-flash";
  } else if (m.includes("4-hydrogen") || m.includes("hydrogen")) {
    payload.model = "gemini-4-hydrogen";
  } else {
    // Unknown/default flash names use the proven hydrogen model.
    payload.model = "gemini-4-hydrogen";
  }
  
  // ThinkingLevel.LOW bounds latency on Gemini 3 AND 4 (hydrogen).
  // Previously gemini-4 had thinkingConfig deleted, leaving unbounded
  // thinking that timed out logged-in lesson plans. MINIMAL is rejected
  // upstream, so normalize it to LOW.
  if (!payload.config) payload.config = {};
  const isGemini4 = payload.model && payload.model.includes("gemini-4");
  const supportsThinking = payload.model && (payload.model.includes("gemini-3") || isGemini4);

  if (supportsThinking) {
    const level = payload.config.thinkingConfig?.thinkingLevel;
    payload.config.thinkingConfig = {
      thinkingLevel: !level || String(level).toUpperCase() === 'MINIMAL' ? 'LOW' : level
    };
  } else if (payload.config.thinkingConfig) {
    delete payload.config.thinkingConfig;
  }

  // Gemini 4 models disallow deprecated sampling parameters (temperature, topP, topK, candidateCount)
  if (isGemini4) {
    delete payload.config.temperature;
    delete payload.config.topP;
    delete payload.config.topK;
    delete payload.config.candidateCount;
  }
  
  const controller = new AbortController();
  // Server deadline is 52s; client must wait past it (65s) or it aborts
  // a generation that would have succeeded, then retries the sweep.
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    if (typeof (auth as any).authStateReady === "function") {
      try {
        await (auth as any).authStateReady();
      } catch {
        // Ignore authStateReady errors and fall back to auth.currentUser check
      }
    }

    if (!auth.currentUser) {
      const authErr: any = new Error("Please sign in to your SmartPE India account to unlock live AI generation.");
      authErr.code = "AUTH_REQUIRED";
      authErr.status = 401;
      authErr.nonRetryable = true;
      throw authErr;
    }

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    try {
      const idToken = await auth.currentUser.getIdToken();
      headers["Authorization"] = `Bearer ${idToken}`;
    } catch (tokenErr) {
      console.warn("Could not retrieve Firebase ID token:", tokenErr);
    }

    const response = await fetch(`/api/ai/generate?t=${Date.now()}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      let errorData: any = null;
      let responseText = "";
      try {
        responseText = await response.text();
        if (responseText) {
          errorData = JSON.parse(responseText);
        }
      } catch (e) {
        console.error("Could not parse error response as JSON", e);
      }
      
      const errorMessage = typeof errorData?.error === 'string'
        ? errorData.error
        : (errorData?.error?.message || errorData?.message || responseText || `Server returned ${response.status}: ${response.statusText}`);
      
      // Handle Quota Exceeded (429)
      const isQuotaError = response.status === 429 || errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.toLowerCase().includes("quota");
      if (isQuotaError) {
        const quotaErr: any = new Error("AI Quota Exceeded: You've reached the rate/daily limit for Gemini. Please try again in a few moments.");
        quotaErr.status = 429;
        quotaErr.code = errorData?.code;
        quotaErr.diagnostics = errorData?.diagnostics;
        quotaErr.nonRetryable = true;
        throw quotaErr;
      }

      const lowerErr = errorMessage.toLowerCase();
      const isInvalidKeyError = (response.status === 401 && (errorMessage.includes("API_KEY") || lowerErr.includes("key"))) || 
                               errorMessage.includes("API_KEY_INVALID") || 
                               lowerErr.includes("api key not valid") ||
                               lowerErr.includes("upstream ai service credentials");
      if (isInvalidKeyError) {
        const keyErr: any = new Error("The AI service is temporarily unavailable on the server. Please try again shortly.");
        keyErr.status = response.status;
        keyErr.code = errorData?.code;
        keyErr.diagnostics = errorData?.diagnostics;
        keyErr.nonRetryable = true;
        throw keyErr;
      }

      if (response.status === 401) {
        const authErr: any = new Error(errorData?.message || "Please sign in to your SmartPE India account to unlock live AI generation.");
        authErr.code = errorData?.code || "AUTH_REQUIRED";
        authErr.status = 401;
        authErr.diagnostics = errorData?.diagnostics;
        authErr.nonRetryable = true;
        throw authErr;
      }

      const isNonRetryableClientError = response.status >= 400 && response.status < 500;

      const error: any = new Error(errorMessage);
      error.status = response.status;
      error.nonRetryable = isNonRetryableClientError || isQuotaError || isInvalidKeyError;
      if (errorData?.originalError) error.originalError = errorData.originalError;
      if (errorData?.diagnostics) error.diagnostics = errorData.diagnostics;
      if (errorData?.code) error.code = errorData.code;

      if (retries > 0 && !error.nonRetryable && response.status >= 500) {
        return callAIBase(payload, retries - 1, timeoutMs);
      }
      throw error;
    }

    const text = await response.text();
    if (!text) {
      const emptyErr: any = new Error("Empty response from AI server.");
      emptyErr.status = response.status;
      throw emptyErr;
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      const parseErr: any = new Error("Server returned an invalid response format from AI service.");
      parseErr.status = response.status;
      throw parseErr;
    }

    return parsed;
  } catch (error: any) {
    clearTimeout(timeoutId);

    if (error?.name === 'AbortError') {
      const timeoutErr: any = new Error("The AI took too long to respond (Timeout). Please try again.");
      timeoutErr.nonRetryable = true;
      throw timeoutErr;
    }

    const isFetchNetworkFailure =
      !error?.status &&
      (error instanceof TypeError ||
        /failed to fetch|networkerror|load failed|network request failed/i.test(error?.message || ''));

    if (retries > 0 && !error?.nonRetryable && !error?.status && isFetchNetworkFailure) {
      return callAIBase(payload, retries - 1, timeoutMs);
    }

    const finalError: any = isFetchNetworkFailure
      ? Object.assign(
          new Error("Unable to reach the AI service right now. Please check your connection and try again."),
          { isNetworkError: true, cause: error }
        )
      : error;

    // Report genuine failure metadata silently (never trigger error alerts for normal sign-in prompts)
    const isAuthGate = finalError?.code === 'AUTH_REQUIRED' || finalError?.status === 401;
    if (!isAuthGate) {
      reportAIFailure(finalError, 'AI Service', {
        model: payload?.model
      }).catch(() => {});
    }

    throw finalError;
  }
};

/**
 * Anonymous trial: sends ONLY validated planner fields. The server builds
 * the prompt, enforces hashed-IP/global caps, and never exposes the AI key.
 * Errors are shaped like callAIBase errors so fallback labelling stays true.
 */
export const callLessonPlanTrial = async (fields: LessonPlanTrialFields): Promise<any> => {
  const controller = new AbortController();
  // 70s: server deadline is 52s and slow generations (37s observed live)
  // must not be aborted client-side into a template.
  const timeoutId = setTimeout(() => controller.abort(), 70000);
  try {
    const response = await fetch(`/api/ai/lesson-plan-trial?t=${Date.now()}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    let data: any = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const message = typeof data?.error === "string" ? data.error : "AI trial is temporarily unavailable.";
      const err: any = new Error(
        response.status === 429
          ? "AI Quota Exceeded: free AI trial quota is busy right now. Please try again in a few moments."
          : message
      );
      err.status = response.status;
      err.code = data?.code;
      err.diagnostics = data?.diagnostics;
      err.nonRetryable = true;
      throw err;
    }
    if (!data?.text) {
      const err: any = new Error("Empty response from AI trial service.");
      err.status = response.status;
      throw err;
    }
    return data;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error?.name === "AbortError") {
      const timeoutErr: any = new Error("The AI took too long to respond (Timeout). Please try again.");
      timeoutErr.nonRetryable = true;
      throw timeoutErr;
    }
    const isFetchNetworkFailure =
      !error?.status &&
      (error instanceof TypeError ||
        /failed to fetch|networkerror|load failed|network request failed/i.test(error?.message || ""));
    if (isFetchNetworkFailure) {
      throw Object.assign(
        new Error("Unable to reach the AI service right now. Please check your connection and try again."),
        { isNetworkError: true, cause: error }
      );
    }
    throw error;
  }
};

const safeParseJson = (data: any): any => {
  if (!data) throw new Error("AI response was empty.");
  
  // If it's already an object, return it (sometimes the proxy parses it)
  if (typeof data === 'object') return data;
  
  // If it's a string, try to parse it
  if (typeof data === 'string') {
    let cleanText = data.replace(/```json/g, '').replace(/```/g, '').trim();

    try {
      return JSON.parse(cleanText);
    } catch (e) {
      const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("The AI response was malformed. Please try again.");
      }
      
      try {
        return JSON.parse(jsonMatch[0]);
      } catch (innerE) {
        throw new Error("The AI generated an invalid format. Try simplifying your request.");
      }
    }
  }

  return data;
};

export const normalizeLessonPlan = (data: any, fallbackDefaults?: Partial<LessonPlan>): LessonPlan => {
  if (!data || typeof data !== 'object') {
    data = {};
  }

  const safeArray = (val: any): string[] => {
    if (!val) return [];
    if (Array.isArray(val)) {
      return val
        .map(item => {
          if (item == null) return '';
          if (typeof item === 'object') {
            return item.title || item.name || item.text || item.description || JSON.stringify(item);
          }
          return String(item);
        })
        .map(s => s.trim())
        .filter(s => s.length > 0);
    }
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed) return [];
      if (trimmed.includes('\n')) {
        return trimmed.split('\n').map(s => s.replace(/^[-*•\d.]+\s*/, '').trim()).filter(Boolean);
      }
      if (trimmed.includes(';') || trimmed.includes(',')) {
        return trimmed.split(/[;,]/).map(s => s.trim()).filter(Boolean);
      }
      return [trimmed];
    }
    if (typeof val === 'object') {
      return Object.values(val)
        .map(v => typeof v === 'object' && v !== null ? (v as any).title || (v as any).name || JSON.stringify(v) : String(v))
        .map(s => s.trim())
        .filter(s => s.length > 0);
    }
    return [String(val).trim()].filter(Boolean);
  };

  const safeString = (val: any, fallback = ''): string => {
    if (val == null) return fallback;
    if (typeof val === 'string') return val;
    if (typeof val === 'object') {
      return val.description || val.title || val.text || JSON.stringify(val);
    }
    return String(val);
  };

  // Starter / Warmup
  const starterRaw = data.starter || data.warmup || {};
  const starter = {
    time: safeString(starterRaw.time, '10 min'),
    title: safeString(starterRaw.title || (typeof starterRaw === 'string' ? starterRaw : ''), 'Warm-up & Movement Prep'),
    description: safeString(starterRaw.description || (typeof starterRaw === 'string' ? starterRaw : ''), 'Dynamic warm-up focusing on pulse raising and joint mobility.')
  };

  // Main Activities
  const mainRaw = data.mainActivity || {};
  let activitiesRaw: any = mainRaw.activities || data.activities || data.explanationSkillDrills;
  let activitiesList: { title: string; description: string; coachingPoints: string[] }[] = [];

  if (Array.isArray(activitiesRaw)) {
    activitiesList = activitiesRaw.map((act: any, idx: number) => {
      if (typeof act === 'string') {
        return {
          title: `Drill ${idx + 1}`,
          description: act,
          coachingPoints: ['Focus on proper technique and posture']
        };
      }
      return {
        title: safeString(act?.title || act?.name, `Activity ${idx + 1}`),
        description: safeString(act?.description || act?.details, 'Technical drill practice.'),
        coachingPoints: safeArray(act?.coachingPoints || act?.teachingPoints || act?.cues)
      };
    });
  } else if (activitiesRaw && typeof activitiesRaw === 'object') {
    activitiesList = Object.keys(activitiesRaw).map((key, idx) => {
      const act = activitiesRaw[key];
      if (typeof act === 'string') {
        return {
          title: `Activity ${idx + 1}`,
          description: act,
          coachingPoints: ['Focus on proper technique']
        };
      }
      return {
        title: safeString(act?.title || act?.name || key, `Activity ${idx + 1}`),
        description: safeString(act?.description || act?.details, 'Skill progression practice.'),
        coachingPoints: safeArray(act?.coachingPoints || act?.teachingPoints || act?.cues)
      };
    });
  } else if (typeof activitiesRaw === 'string' && activitiesRaw.trim()) {
    activitiesList = [{
      title: 'Main Activity',
      description: activitiesRaw,
      coachingPoints: ['Focus on proper skill execution']
    }];
  }

  if (activitiesList.length === 0) {
    activitiesList = [
      {
        title: 'Core Skill Development',
        description: safeString(mainRaw.description || data.topic, 'Skill practice with progression drills.'),
        coachingPoints: ['Focus on fundamental movement mechanics', 'Maintain active body posture']
      }
    ];
  }

  // Plenary / Cool-down
  const plenaryRaw = data.plenary || data.coolingDown || {};
  const plenary = {
    time: safeString(plenaryRaw.time, '10 min'),
    title: safeString(plenaryRaw.title || (typeof plenaryRaw === 'string' ? plenaryRaw : ''), 'Plenary & Cool-down'),
    description: safeString(plenaryRaw.description || (typeof plenaryRaw === 'string' ? plenaryRaw : ''), 'Cool-down stretches and review questions.')
  };

  // Objectives
  const objectivesRaw = data.objectives || {};
  const objectives = {
    know: safeString(objectivesRaw.know || data.learningObjectives?.[0], 'Understand the core movement concepts and sport rules.'),
    understand: safeString(objectivesRaw.understand || data.learningObjectives?.[1], 'Develop technical execution and spatial awareness.'),
    beAbleTo: safeString(objectivesRaw.beAbleTo || data.learningObjectives?.[2], 'Apply skills in structured drills and small-sided games.')
  };

  // Success Criteria
  const scRaw = data.successCriteria || {};
  const successCriteria = {
    all: safeString(scRaw.all || data.assessmentCriteria?.[0], 'Participate actively and perform basic technical actions.'),
    most: safeString(scRaw.most || data.assessmentCriteria?.[1], 'Demonstrate consistent technique with proper footwork/coordination.'),
    some: safeString(scRaw.some || data.assessmentCriteria?.[2], 'Execute advanced game application and guide peers effectively.')
  };

  // SEN
  const senRaw = data.sen || {};
  const sen = {
    wave1: safeString(senRaw.wave1, 'Provide larger markers and frequent rest intervals.'),
    wave2: safeString(senRaw.wave2, 'Pair with peer mentor and adjust court size / distances.'),
    wave3: safeString(senRaw.wave3, 'Individualized target task with high visual cues.')
  };

  return {
    teacher: safeString(data.teacher || fallbackDefaults?.teacher, 'PE Coach'),
    subject: safeString(data.subject, 'Physical Education'),
    grade: safeString(data.grade || fallbackDefaults?.grade, '6'),
    date: safeString(data.date || fallbackDefaults?.date, new Date().toISOString().split('T')[0]),
    topic: safeString(data.topic || fallbackDefaults?.topic, 'General Physical Education'),
    period: safeString(data.period, '1'),
    termWeek: safeString(data.termWeek, 'Term 1 / Wk 1'),
    duration: safeString(data.duration || fallbackDefaults?.duration, '40 min'),

    equipment: safeArray(data.equipment || data.equipmentNeeded || ['Cones', 'Whistle', 'Marker Bibs']),
    teachingAids: safeArray(data.teachingAids || ['Whistle', 'Tactical board', 'Cones']),
    safety: safeArray(data.safety || data.safetyGuidelines || ['Ensure ground is free of obstacles', 'Adequate water breaks']),
    keyVocabulary: safeArray(data.keyVocabulary || ['Coordination', 'Agility', 'Teamwork']),

    sen,
    objectives,
    successCriteria,

    starter,
    mainActivity: {
      time: safeString(mainRaw.time, '25 min'),
      activities: activitiesList
    },
    plenary,

    homework: safeString(data.homework, 'Practice 10 minutes of daily core mobility at home.'),
    collaboration: safeString(data.collaboration, 'Pair and small-group teamwork in drills.'),
    differentiation: safeString(data.differentiation, 'Tiered progression distances based on student confidence.'),
    criticalThinking: safeString(data.criticalThinking, 'Encourage students to analyze best passing angles.'),

    warmupDiagramPrompt: safeString(data.warmupDiagramPrompt, 'Warmup drill grid layout'),
    warmupDiagramUrl: data.warmupDiagramUrl,
    explanationDiagramPrompt: safeString(data.explanationDiagramPrompt, 'Skill drill technical demonstration'),
    explanationDiagramUrl: data.explanationDiagramUrl,
    gameDiagramPrompt: safeString(data.gameDiagramPrompt, 'Small sided game pitch layout'),
    gameDiagramUrl: data.gameDiagramUrl,
    isFallbackPreview: Boolean(data.isFallbackPreview),
    source: data.source === 'ai' || data.source === 'template'
      ? data.source
      : (data.isFallbackPreview ? 'template' : undefined),
    fallbackReason: data.fallbackReason,
    fallbackSupportCode: sanitizeLessonPlanSupportCode(data.fallbackSupportCode),
    requestedLanguage: data.requestedLanguage,
    planLanguage: data.planLanguage
  };
};

export const generateLessonPlan = async (
  board: BoardType,
  grade: string,
  sport: string,
  topic: string,
  teacherName: string,
  duration: string,
  date: string,
  language: Language,
  equipment: string,
  options?: { allowAnonymousTrial?: boolean }
): Promise<LessonPlan> => {
  const schema = LESSON_PLAN_RESPONSE_SCHEMA;

  const safeTopic = redactFreeTextPII(topic);
  const safeSport = redactFreeTextPII(sport);
  const safeEquipment = redactFreeTextPII(equipment || 'Standard PE equipment') || 'Standard PE equipment';
  let fallbackReason: LessonPlanFallbackReason = 'generic';
  let fallbackSupportCode: string | undefined;
  // Trial payload is sanitized/canonicalized client-side so UI state or a
  // restored draft (unknown equipment labels, "40 Minutes", Hinglish, ...)
  // can never fail server validation into a silent template.
  const trialFields = buildLessonPlanTrialFields({
    board,
    grade,
    sport: safeSport,
    topic: safeTopic,
    duration,
    language,
    equipment: safeEquipment
  });

  const parseAiResponse = (response: any, planLanguage: string): LessonPlan | null => {
    const aiText = response?.text || (typeof response === 'string' ? response : null);
    let parsed: any = null;
    if (aiText) {
      parsed = safeParseJson(aiText);
    } else if (typeof response === 'object' && response !== null && !Array.isArray(response) && Object.keys(response).length > 2) {
      parsed = response;
    }
    if (!parsed) return null;
    return normalizeLessonPlan(
      { ...parsed, source: 'ai', isFallbackPreview: false, requestedLanguage: language, planLanguage },
      { teacher: teacherName, grade, topic, duration, date }
    );
  };

  try {
    // Logged-out teachers in the lesson planner get the anonymous trial
    // (5 free AI plans, server-capped). Everywhere else stays login-only.
    let isLoggedIn = false;
    if (options?.allowAnonymousTrial) {
      if (typeof (auth as any).authStateReady === "function") {
        try {
          await (auth as any).authStateReady();
        } catch {
          // Fall through to auth.currentUser check below
        }
      }
      isLoggedIn = Boolean(auth.currentUser);
    }

    if (options?.allowAnonymousTrial && !isLoggedIn) {
      const plan = parseAiResponse(await callLessonPlanTrial(trialFields), trialFields.language);
      if (plan) return plan;
      throw Object.assign(new Error("Empty response from AI trial service."), { code: "TRIAL_EMPTY_RESPONSE" });
    }

    try {
      const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `Detailed PE Lesson Plan. Board: ${board}, Grade: ${grade}, Sport: ${safeSport}, Topic: ${safeTopic}, Lang: ${language}, Duration: ${duration}, Available Equipment: ${safeEquipment}.`,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `You are an expert Physical Education Curriculum Designer following CBSE / NCERT standards.
      Be decisive; do not ask for clarification. Create a structured PE lesson plan for a ${duration} session.
      BE CONCISE: complete every schema field, but keep each description to 1-2 short sentences, at most 3 short coaching points per activity, and list items brief. Brevity over detail.
      PEDAGOGICAL ADAPTATION:
      - On-field game/athletic skill: active motor drills, progressive practice, coaching cues, small-sided game.
      - PE Theory unit (e.g. Biomechanics, Sports Nutrition, Test & Measurement): Starter = concept hook, Main Activity = concept demonstrations, calculations/case studies, board-style questions, Plenary = formative review.
      Format:
      1. Objectives: Psychomotor (Know), Cognitive (Understand), Affective (Apply).
      2. Success Criteria: Differentiated (All, Most, Some).
      3. Starter: Warm-up / concept hook (${duration} appropriate).
      4. Main Activity: Exactly 3 progressive drills/stages, concise coaching points.
      5. Plenary: Cool-down / reflective review.
      6. Safety: Specific risks and precautions.
      7. Equipment: Design around the available equipment provided; if none, standard PE equipment.
      8. Teaching Aids: Brief list.
      9. Key Vocabulary: Terms students should learn.
      Translate all content to ${language}. Ensure NO fields are empty. Time activities to ${duration}.`,
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 6144
      }
      // No client retries: server tries Gemini hydrogen once (20s)
      // then Groq fallback (25s) inside a 52s deadline;
      // retrying repeats the whole generation and guarantees a
      // template fallback on slow generations.
    }, 0, 65000);
      const plan = parseAiResponse(response, language);
      if (plan) return plan;
      throw Object.assign(new Error("Empty response from AI server."), { code: "AI_EMPTY_RESPONSE" });
    } catch (authErr: any) {
      // Logged-in generation failed (auth/approval/upstream): before
      // serving a template, try the proven anonymous trial endpoint.
      // Success is labelled AI; free-plan counting stays logged-out-only
      // in the planner UI, so logged-in trial success burns no free plan.
      if (!options?.allowAnonymousTrial) throw authErr;
      console.warn(
        "Logged-in AI lesson generation failed, trying anonymous trial fallback:",
        buildLessonPlanSupportCode(authErr) || classifyLessonPlanError(authErr)
      );
      try {
        const plan = parseAiResponse(await callLessonPlanTrial(trialFields), trialFields.language);
        if (plan) return plan;
        throw Object.assign(new Error("Empty response from AI trial service."), { code: "TRIAL_EMPTY_RESPONSE" });
      } catch (trialErr: any) {
        const authCode = buildLessonPlanSupportCode(authErr);
        const trialCode = buildLessonPlanSupportCode(trialErr);
        fallbackSupportCode = [authCode && `LOGIN ${authCode}`, trialCode && `TRIAL ${trialCode}`]
          .filter(Boolean)
          .join(' → ')
          .slice(0, 96) || undefined;
        throw trialErr;
      }
    }
  } catch (err: any) {
    fallbackReason = classifyLessonPlanError(err);
    if (!fallbackSupportCode) fallbackSupportCode = buildLessonPlanSupportCode(err);
    console.warn("Live AI lesson generation unavailable, serving labelled template lesson plan:", fallbackReason, fallbackSupportCode || err?.message || err);
  }

  return normalizeLessonPlan(
    { ...buildLessonPlanFallback(board, grade, safeSport, safeTopic, teacherName, duration, date, language, safeEquipment), fallbackReason, fallbackSupportCode },
    {
      teacher: teacherName,
      grade,
      topic,
      duration,
      date
    }
  );
};

export const buildComprehensiveYearlyPlanFallback = (
  grade: string,
  board: BoardType | string = BoardType.CBSE,
  duration: string = '40 min',
  term1Focus: string = '',
  term2Focus: string = '',
  planTrack: 'integrated' | 'theory' | 'practical' = 'integrated',
  term1Game: string = 'Football & Athletics',
  term2Game: string = 'Basketball & Volleyball'
): YearlyPlan & ContentSourceInfo => {
  const cleanGrade = (grade || '12').trim();
  const lowerGrade = cleanGrade.toLowerCase();
  const isSenior12 = lowerGrade.includes('12') || lowerGrade.includes('xii');
  const isSenior11 = lowerGrade.includes('11') || lowerGrade.includes('xi');

  let terms: YearlyPlan['terms'] = [];

  if (isSenior12) {
    terms = [
      {
        termName: 'Term 1 (April to September)',
        months: [
          {
            monthName: 'April',
            weeks: [
              {
                weekNumber: 1,
                status: 'Instructional',
                dates: '01 Apr - 07 Apr',
                topic: 'Unit 1: Management of Sporting Events — Planning & Committees',
                theoryTopic: 'Unit 1: Management of Sporting Events — Meaning, Objectives & Organizational Committees',
                gameSkill: `${term1Game} — Grip, Stance, Dynamic Ball Familiarization & Fundamentals`,
                details: 'Core concepts of sports administration; objectives of planning; formation of organizational, technical, ground, and reception committees + Athletic track stance.'
              },
              {
                weekNumber: 2,
                status: 'Instructional',
                dates: '08 Apr - 14 Apr',
                topic: 'Unit 1: Tournaments & Knock-Out Fixture Calculations',
                theoryTopic: 'Unit 1: Fixture Calculations — Knock-Out Tournaments, Seeding & Formula for Byes ((N+1)/2)',
                gameSkill: `${term1Game} — Passing Mechanics (Push Pass, 2-Touch Control) & Agility Cone Drills`,
                details: 'Classifying tournaments (Knock-out, League, Combination); mathematical calculation of byes ((N+1)/2, next power of 2 minus N) + Basketball ball-handling & stance.'
              },
              {
                weekNumber: 3,
                status: 'Instructional',
                dates: '15 Apr - 21 Apr',
                topic: 'Unit 1: League Fixtures (Cyclic & Staircase) & Intramurals',
                theoryTopic: 'Unit 1: League Tournament Fixtures (Cyclic & Staircase Methods) & Intramural Organization',
                gameSkill: `${term1Game} — Dribbling Footwork, Speed Changes & Spatial Awareness Squares`,
                details: 'Drawing league tournament fixtures using cyclic and staircase methods; organizing school intramural vs extramural events + Basketball chest & bounce passes.'
              },
              {
                weekNumber: 4,
                status: 'Instructional',
                dates: '22 Apr - 30 Apr',
                topic: 'Unit 2: Children & Women in Sports — Motor Development',
                theoryTopic: 'Unit 2: Children & Women in Sports — Motor Development Stages (Early/Middle/Late) & Exercise Guidelines',
                gameSkill: `${term1Game} — Shooting Mechanics, Instep / Layup Execution & Target Precision`,
                details: 'Stages of motor development in early, middle, and late childhood; WHO daily physical activity guidelines + Basketball shooting & layup footwork.'
              }
            ]
          },
          {
            monthName: 'May',
            weeks: [
              {
                weekNumber: 5,
                status: 'Instructional',
                dates: '01 May - 07 May',
                topic: 'Unit 2: Common Postural Deformities & Corrective Exercises',
                theoryTopic: 'Unit 2: Postural Deformities (Kyphosis, Lordosis, Scoliosis, Knock Knees, Flat Foot) & Corrective Asanas',
                gameSkill: `${term1Game} — Defensive Positioning, Jockeying & 1v1 Defensive Containment Drills`,
                details: 'Diagnosing Kyphosis, Lordosis, Scoliosis, Knock Knees, Flat Foot, Bow Legs; therapeutic corrective asanas (Tadasana, Gomukhasana, Chakrasana).'
              },
              {
                weekNumber: 6,
                status: 'Holiday',
                dates: '08 May - 15 May',
                topic: 'Summer Vacation Break — Personal Fitness & Posture Log',
                theoryTopic: 'Summer Vacation Academic Task — Posture Log & Lifestyle Disease Risk Mapping',
                gameSkill: 'Summer Break Physical Habit — Daily 30m Aerobic Movement (Skipping, Jogging & Surya Namaskar)',
                details: 'School summer recess begins. Students record baseline self-assessment posture logs and maintain a home hydration diary.'
              },
              {
                weekNumber: 7,
                status: 'Holiday',
                dates: '16 May - 23 May',
                topic: 'Summer Vacation Break — Aerobic Conditioning Routine',
                theoryTopic: 'Summer Vacation Independent Study — Sports Nutrition & Hydration Diary',
                gameSkill: 'Home Aerobic Conditioning — Core Planks, Shuttle Runs & Functional Calisthenics',
                details: 'Independent home physical activity: 30 minutes daily aerobic movement (skipping, jogging, Surya Namaskar) for cardiovascular stamina.'
              },
              {
                weekNumber: 8,
                status: 'Holiday',
                dates: '24 May - 31 May',
                topic: 'Summer Vacation Break — Sports History & Rules Project',
                theoryTopic: 'Summer Project — Court / Field Dimensions & Rules of Chosen CBSE Practical Sport',
                gameSkill: 'Individual Ball Mastery & Wall Rebound Drills at Home',
                details: 'Vacation project: Documenting rules and field dimensions of one chosen CBSE game (Football/Basketball/Volleyball).'
              }
            ]
          },
          {
            monthName: 'June',
            weeks: [
              {
                weekNumber: 9,
                status: 'Instructional',
                dates: '01 Jun - 07 Jun',
                topic: 'Unit 2: Female Athlete Triad & Special Considerations',
                theoryTopic: 'Unit 2: Female Athlete Triad — Osteoporosis, Amenorrhea, Eating Disorders & Menarche Facts',
                gameSkill: `${term1Game} — Transition Passing & Small-Sided 3v3 Possession Drills`,
                details: 'School reopens; analyzing Menarche, Menstrual Dysfunction, Osteoporosis, Amenorrhea, and Eating Disorders in sports performance.'
              },
              {
                weekNumber: 10,
                status: 'Instructional',
                dates: '08 Jun - 14 Jun',
                topic: 'Unit 3: Yoga as Preventive Measure for Obesity',
                theoryTopic: 'Unit 3: Yoga for Obesity — Tadasana, Katichakrasana, Pavanmuktasana, Matsyasana (Procedures & Contraindications)',
                gameSkill: `${term1Game} — Combination Plays, Give-and-Go Drills & Rapid Spatial Scanning`,
                details: 'Obesity etiology and BMI standards; procedures, benefits, and contraindications of Tadasana, Katichakrasana, Pavanmuktasana, Matsyasana + Football inside-foot passing.'
              },
              {
                weekNumber: 11,
                status: 'Instructional',
                dates: '15 Jun - 21 Jun',
                topic: 'Unit 3: Yoga for Diabetes & Asthma (International Yoga Day)',
                theoryTopic: 'Unit 3: Yoga for Diabetes & Asthma — Bhujangasana, Paschimottanasana, Sukhasana & Yoga Day Protocol',
                gameSkill: `${term1Game} — Attacking Runs, Overlapping Movement & Finishing Drills`,
                details: 'Asanas for Diabetes (Bhujangasana, Paschimottanasana) and Asthma (Sukhasana, Matsyasana); executing 21st June International Yoga Day protocol.'
              },
              {
                weekNumber: 12,
                status: 'Instructional',
                dates: '22 Jun - 30 Jun',
                topic: 'Unit 3: Yoga for Hypertension & Back Pain Relief',
                theoryTopic: 'Unit 3: Yoga for Hypertension & Back Pain — Vakrasana, Bhujangasana, Shalabhasana (Therapeutic Rationale)',
                gameSkill: `${term1Game} — Set-Piece Tactics (Corner Drills, Direct Shots & Goalkeeping / Rebounding)`,
                details: 'Contraindications for high blood pressure; executing Vakrasana, Bhujangasana, Shalabhasana for spinal alignment + Football control & instep drive.'
              }
            ]
          },
          {
            monthName: 'July',
            weeks: [
              {
                weekNumber: 13,
                status: 'Instructional',
                dates: '01 Jul - 07 Jul',
                topic: 'Unit 4: PE & Sports for CWSN (Children with Special Needs)',
                theoryTopic: 'Unit 4: Adaptive PE — Aims, Objectives & Inclusive Education Models (TREE Framework)',
                gameSkill: `${term1Game} — Full Pitch Positional Awareness, Midfield Distribution & Team Shape`,
                details: 'Aims and objectives of Adaptive Physical Education; inclusion concepts (TREE framework) in mainstream physical education + Volleyball service.'
              },
              {
                weekNumber: 14,
                status: 'Instructional',
                dates: '08 Jul - 14 Jul',
                topic: 'Unit 4: Disability Sports Organizations & Classifications',
                theoryTopic: 'Unit 4: Organizations — Special Olympics Bharat, Paralympics & Deaflympics (Divisions & Governance)',
                gameSkill: 'Athletics Track Foundations — Sprint Accelerations (50m/100m) & Crouch Start Mechanics',
                details: 'History, divisioning, and governance of Special Olympics Bharat, Paralympics, and Deaflympics + Volleyball underhand & overhead passing.'
              },
              {
                weekNumber: 15,
                status: 'Instructional',
                dates: '15 Jul - 21 Jul',
                topic: 'Unit 4: Roles of Professionals for CWSN & IEP Creation',
                theoryTopic: 'Unit 4: Inclusion Professionals — Counselor, Occupational Therapist, Physiotherapist, PE Teacher & IEP Design',
                gameSkill: 'Athletics Relay Coordination — 4x100m Baton Exchange in Official 20m Acceleration Zone',
                details: 'Functions of Counselor, Occupational Therapist, Physiotherapist, Physical Educator, and Speech Therapist in multi-disciplinary student support.'
              },
              {
                weekNumber: 16,
                status: 'Instructional',
                dates: '22 Jul - 31 Jul',
                topic: 'Unit 5: Sports & Nutrition — Balanced Diet & Nutrients',
                theoryTopic: 'Unit 5: Sports & Nutrition — Macronutrients (Carbs, Fats, Proteins) vs Micronutrients (Vitamins, Minerals) & Nutritive Components',
                gameSkill: 'SAI Khelo India Physical Fitness Battery Baseline Rehearsal (BMI, 50m Sprint, 600m Run/Walk)',
                details: 'Macro nutrients (Carbohydrates, Fats, Proteins) vs Micro nutrients (Vitamins, Minerals); nutritive vs non-nutritive dietary components + Badminton high clear.'
              }
            ]
          },
          {
            monthName: 'August',
            weeks: [
              {
                weekNumber: 17,
                status: 'Instructional',
                dates: '01 Aug - 07 Aug',
                topic: 'Unit 5: Eating for Weight Control, Diet Pitfalls & Food Myths',
                theoryTopic: 'Unit 5: Weight Control — Meaning of Healthy Weight, Pitfalls of Dieting, Food Intolerance vs Food Allergy & Myths',
                gameSkill: `${term1Game} — High-Intensity Agility Ladders, Reaction Shuttles & Footwork`,
                details: 'Calculating healthy BMI; debunking common food myths and crash dieting hazards; food intolerance vs food allergy + Badminton drop shot & net play.'
              },
              {
                weekNumber: 18,
                status: 'Event',
                dates: '08 Aug - 15 Aug',
                topic: '15.08 Independence Day Celebrations & Inter-House March Past',
                theoryTopic: 'National Sports Culture & Independence Day Fitness Awareness in Schools',
                gameSkill: 'Independence Day Inter-House March Past Rehearsals & Synchronization Drills',
                details: 'National day celebrations, parade drill coordination, patriotic sports events, and school fitness awareness rallies.'
              },
              {
                weekNumber: 19,
                status: 'Instructional',
                dates: '16 Aug - 23 Aug',
                topic: 'SAI Khelo India National Fitness Assessment Battery (Term 1)',
                theoryTopic: 'SAI Khelo India Test Protocols — Benchmark Standards, Scoring Formulas & Motor Norms',
                gameSkill: 'SAI Khelo India Battery Assessment (Sit & Reach, Curl-ups, Push-ups, 600m Run)',
                details: 'Administering mandatory battery: BMI, 50m Sprint, 600m Run/Walk, Sit & Reach Flexibility, Standing Broad Jump, Partial Curl-ups; recording scorecards.'
              },
              {
                weekNumber: 20,
                status: 'Instructional',
                dates: '24 Aug - 31 Aug',
                topic: 'Term 1 Theory Comprehensive Revision (Units 1 to 5)',
                theoryTopic: 'Term 1 Master Blueprint Revision — Units 1-5 PYQs, Fixture Numerical Practice & Case Studies',
                gameSkill: `${term1Game} — Tactical Match Situation, Team Offense vs Defense Scrimmage`,
                details: 'Board exam model answer writing: 3-mark & 5-mark fixture calculations, postural deformities diagnosis, and yoga contraindications review.'
              }
            ]
          },
          {
            monthName: 'September',
            weeks: [
              {
                weekNumber: 21,
                status: 'Exam',
                dates: '01 Sep - 07 Sep',
                topic: 'Term 1 Mid-Term Examination (Theory Units 1-5)',
                theoryTopic: 'CBSE Mid-Term Written Examination (70 Marks Full Assessment — Units 1 to 5)',
                gameSkill: 'Light Aerobic De-Stressing Jogging, Posture Alignment & Breathing Stretches',
                details: '70-Mark CBSE patterned written examination covering Units 1 to 5; evaluating fixture diagrams and case-study responses.'
              },
              {
                weekNumber: 22,
                status: 'Exam',
                dates: '08 Sep - 15 Sep',
                topic: 'Mid-Term Exam Evaluation & Answer Sheet Discussion',
                theoryTopic: 'Mid-Term Paper Diagnostic Review — Rectifying CBSE Marking Scheme Errors & Common Mistakes',
                gameSkill: 'Active Recovery Mobility Drills & Gentle Hamstring / Core Stretches',
                details: 'Distributing evaluated papers, error rectification workshops, and marking scheme explanations.'
              },
              {
                weekNumber: 23,
                status: 'Instructional',
                dates: '16 Sep - 22 Sep',
                topic: 'Term 1 Practical Assessment & On-Field Match Play',
                theoryTopic: 'Practical Record File Orientation — Sport Rules, Field Layout Diagrams & Specifications',
                gameSkill: `${term1Game} — Inter-House League Matches & Individual Skill Proficiency Scoring`,
                details: 'Compiling Term 1 fitness scores, conducting inter-section basketball and football tournament matches.'
              },
              {
                weekNumber: 24,
                status: 'Instructional',
                dates: '23 Sep - 30 Sep',
                topic: 'Term 1 Consolidation, Feedback & Portfolio Upload',
                theoryTopic: 'Term 1 Academic Wrap-up & Transition to Term 2 (Units 6-10 Scheme of Work)',
                gameSkill: `${term1Game} — Friendly Culminating Tournament & Team Sportsmanship Review`,
                details: 'Uploading Term 1 assessment scores to student portals; remedial planning for students needing physical intervention.'
              }
            ]
          }
        ]
      },
      {
        termName: 'Term 2 (October to March)',
        months: [
          {
            monthName: 'October',
            weeks: [
              {
                weekNumber: 25,
                status: 'Holiday',
                dates: '01 Oct - 07 Oct',
                topic: 'Gandhi Jayanti & Autumn Pooja Holidays',
                theoryTopic: 'Autumn Recess — Mid-Year Concept Review (Units 1-5)',
                gameSkill: `${term2Game} — Active Home Conditioning & Agility Maintenance`,
                details: 'School closed for autumn/Pooja holidays; students review Term 1 notes and maintain baseline aerobic conditioning.'
              },
              {
                weekNumber: 26,
                status: 'Instructional',
                dates: '08 Oct - 14 Oct',
                topic: 'Unit 6: Test & Measurement in Sports (SAI Khelo India & Harvard Step Test)',
                theoryTopic: 'Unit 6: Test & Measurement — SAI Khelo India Battery, Harvard Step Test & Barrow Motor Ability',
                gameSkill: `${term2Game} — Basic Grip, Stance, Court Familiarization & Primary Ball Handling`,
                details: 'Cardiovascular endurance evaluation; calculating Fitness Index via 5-min step test formula: (100 x Duration) / (2 x Pulse sum); Barrow 3-item test and Rikli & Jones senior tests.'
              },
              {
                weekNumber: 27,
                status: 'Instructional',
                dates: '15 Oct - 21 Oct',
                topic: 'Unit 7: Physiology & Injuries in Sports (Effects of Exercise & PRICE)',
                theoryTopic: 'Unit 7: Physiology & Injuries — Determinants of Fitness, Cardiorespiratory Adaptations, Soft/Bone Injuries & PRICE',
                gameSkill: `${term2Game} — Passing Mechanics, Footwork Agility & Partner Receiving Drills`,
                details: 'Physiological determinants of fitness; cardiac hypertrophy, stroke volume, vital capacity; soft tissue injuries (Sprain vs Strain) and practical PRICE compression wrap.'
              },
              {
                weekNumber: 28,
                status: 'Instructional',
                dates: '22 Oct - 31 Oct',
                topic: 'Unit 8: Biomechanics and Sports (Newton’s Laws, Levers & Projectiles)',
                theoryTopic: 'Unit 8: Biomechanics — Newton’s 3 Laws in Sports, Anatomical Levers (Class 1/2/3) & Projectile Motion',
                gameSkill: `${term2Game} — Target Precision Drills, Serving / Throwing Accuracy & Court Positioning`,
                details: 'Inertia, acceleration, and action-reaction in track and field; Class 1, 2, and 3 anatomical levers in joints; optimum projectile release angles and centre of gravity.'
              }
            ]
          },
          {
            monthName: 'November',
            weeks: [
              {
                weekNumber: 29,
                status: 'Instructional',
                dates: '01 Nov - 07 Nov',
                topic: 'Unit 9: Psychology and Sports (Personality, Motivation & Aggression)',
                theoryTopic: 'Unit 9: Psychology — Big Five Traits, Intrinsic/Extrinsic Motivation & Sports Aggression Types',
                gameSkill: `${term2Game} — Defensive Movement, Footwork Jockeying, Interceptions & Blocking`,
                details: 'Carl Jung & Big Five (OCEAN) traits; intrinsic vs extrinsic motivation; differentiating hostile vs instrumental vs assertive aggression in competitive sports.'
              },
              {
                weekNumber: 30,
                status: 'Instructional',
                dates: '08 Nov - 14 Nov',
                topic: 'Unit 10: Training in Sports & Doping (Methods, Periodization & WADA)',
                theoryTopic: 'Unit 10: Training & Doping — Strength/Endurance/Speed Methods, Periodization & WADA/NADA Prohibited List',
                gameSkill: `${term2Game} — 3v3 / 4v4 Small-Sided Scrimmage & Fast-Break Transitions`,
                details: 'Isometric, isotonic, isokinetic methods; continuous, interval, and Fartlek running; circuit training layout; WADA/NADA anti-doping regulations and health hazards.'
              },
              {
                weekNumber: 31,
                status: 'Event',
                dates: '15 Nov - 21 Nov',
                topic: 'Annual Athletic Meet Trials & Sports Day Preparation',
                theoryTopic: 'Pre-Sports Day Theory Application — Track Pacing & Recovery Physiology',
                gameSkill: 'Athletic Meet Field Heats — Sprints (100m/200m/400m), Relays (4x100m) & Jumps',
                details: 'Qualifying heats for sprint and middle-distance races; field trials (Long Jump, Shot Put); march-past parade synchronization rehearsals.'
              },
              {
                weekNumber: 32,
                status: 'Instructional',
                dates: '22 Nov - 30 Nov',
                topic: 'Full Theory Syllabus Completion (Units 1-10) & Annual Sports Day',
                theoryTopic: 'Complete Theory Syllabus 100% Finished — Master Chapter Review & Mind Maps (Units 1-10)',
                gameSkill: 'Annual Sports Day Final Championships & Inter-House Tournaments',
                details: 'Final track races, awards ceremony, and 100% completion of CBSE Class 12 PE Theory syllabus (all 10 units finished by Nov 30).'
              }
            ]
          },
          {
            monthName: 'December',
            weeks: [
              {
                weekNumber: 33,
                status: 'Exam',
                dates: '01 Dec - 07 Dec',
                topic: 'CBSE Pre-Board I Examination (70 Marks Full Syllabus Written Exam)',
                theoryTopic: 'Pre-Board I Theory Exam (Units 1 to 10 Complete Syllabus Written Test)',
                gameSkill: `${term2Game} — Active Stress-Relief Play & Non-Strenuous Mobility Drills`,
                details: 'School 3-hour Pre-Board I theory examination modeled strictly on latest CBSE blueprint (70 marks); assessing case studies and fixture drawings.'
              },
              {
                weekNumber: 34,
                status: 'Exam',
                dates: '08 Dec - 14 Dec',
                topic: 'Pre-Board I Paper Discussion, Error Rectification & Remedial Solutions',
                theoryTopic: 'Pre-Board I Answer Sheet Analysis, Common Marking Traps & Fixture Rectification',
                gameSkill: `${term2Game} — Recreational Half-Court Match Play & Team Communication`,
                details: 'Detailed distribution and class discussion of Pre-Board I answer sheets; targeted remediation for students on 3-mark and 5-mark case studies.'
              },
              {
                weekNumber: 35,
                status: 'Instructional',
                dates: '15 Dec - 21 Dec',
                topic: 'CBSE Model Sample Paper Solving & High-Yield Blueprint Review',
                theoryTopic: 'CBSE Practice Sample Paper 2026 Solving & Scoring Strategies (Units 1 to 10)',
                gameSkill: `${term2Game} — Full-Court Match Play with Structured Scoring & Refereeing Practice`,
                details: 'Timed solving of latest CBSE sample question papers; assertion-reason practice and step-by-step formula review.'
              },
              {
                weekNumber: 36,
                status: 'Holiday',
                dates: '22 Dec - 31 Dec',
                topic: 'Winter Vacation — CBSE Practical Record File Completion',
                theoryTopic: 'Winter Vacation Academic Task — CBSE Physical Education Practical Record File',
                gameSkill: 'Home Flexibility & Core Strengthening Routine (Surya Namaskar & Asanas)',
                details: 'Winter recess. Students finalize their 30-mark CBSE Practical File (Athletics, chosen major sport rules & ground diagram, yogic asanas).'
              }
            ]
          },
          {
            monthName: 'January',
            weeks: [
              {
                weekNumber: 37,
                status: 'Instructional',
                dates: '01 Jan - 07 Jan',
                topic: 'CBSE Board Practical Trial 1: SAI Khelo India Physical Fitness Battery',
                theoryTopic: 'Practical Exam Revision — Test Battery Protocols & Calculation Formulas',
                gameSkill: 'SAI Khelo India Physical Fitness Battery Full Rehearsal (BMI, 50m, 600m, Flexibility, Curl-ups)',
                details: 'School reopens; conducting formal mock trials of the SAI Khelo India fitness tests to ensure all students meet benchmark performance protocols.'
              },
              {
                weekNumber: 38,
                status: 'Instructional',
                dates: '08 Jan - 14 Jan',
                topic: 'CBSE Board Practical Trial 2: Proficiency in Chosen Game / Sport',
                theoryTopic: 'Practical Exam Revision — Chosen Sport History, Rules, Court Specifications & Officiating',
                gameSkill: `${term2Game} — Official Skill Demonstration, Fundamental Drills & Match Play for Examiner`,
                details: 'Staging individual sport skill demonstrations (e.g. Football inside-foot passing, Basketball layups, Volleyball service) under exam-like assessment.'
              },
              {
                weekNumber: 39,
                status: 'Instructional',
                dates: '15 Jan - 21 Jan',
                topic: 'CBSE Board Practical Trial 3: Record File Inspection & Viva Voce Rehearsals',
                theoryTopic: 'Viva Voce Intensive Rehearsals — Asanas for Lifestyle Diseases & Sports Terminology',
                gameSkill: 'Individual Skill Fine-Tuning & Record File Verification',
                details: 'Mock viva voce sessions testing students on contraindications of lifestyle asanas, rules of chosen sport, and physical fitness components.'
              },
              {
                weekNumber: 40,
                status: 'Exam',
                dates: '22 Jan - 31 Jan',
                topic: 'CBSE Class 12 Board Practical Examination (30 Marks)',
                theoryTopic: 'CBSE Board Practical Examination (30 Marks with External CBSE Examiner)',
                gameSkill: 'Board Practical Exam: Fitness Battery, Game Skill Demonstration, Record File & Viva Voce',
                details: 'Conducting CBSE Board Practical Assessment with External Examiner: Physical Fitness (6M), Chosen Game Proficiency (7M), Yogic Asanas (7M), Record File (5M), Viva Voce (5M).'
              }
            ]
          },
          {
            monthName: 'February',
            weeks: [
              {
                weekNumber: 41,
                status: 'Exam',
                dates: '01 Feb - 07 Feb',
                topic: 'CBSE Pre-Board II Theory Examination (70 Marks Model Board Trial)',
                theoryTopic: 'Pre-Board II Full Syllabus Examination (Strict CBSE Board Examination Environment)',
                gameSkill: 'Light Aerobic De-Stressing Runs & Recreational Walking',
                details: 'Final full-scale simulation of the 3-hour CBSE board examination paper under standard board exam timing and invigilation protocols.'
              },
              {
                weekNumber: 42,
                status: 'Exam',
                dates: '08 Feb - 14 Feb',
                topic: 'Pre-Board II Diagnostic Review & Marking Scheme Insights',
                theoryTopic: 'Pre-Board II Detailed Feedback, Marking Scheme Insights & Remedial Clinics',
                gameSkill: 'Light Mobility & Active Recovery Drills',
                details: 'Individual performance review, identifying high-yield areas for improvement, and providing personalized model answer templates.'
              },
              {
                weekNumber: 43,
                status: 'Instructional',
                dates: '15 Feb - 21 Feb',
                topic: 'High-Yield Case Studies, Assertion-Reason & Past 5-Year Board Question Mastery',
                theoryTopic: 'Past 5-Year CBSE Question Papers Marathon & Assertion-Reason Mastery',
                gameSkill: 'Recreational Table Tennis / Badminton Free Play for Mental Wellness',
                details: 'Intensive practice of 3-mark & 5-mark case studies, fixture calculations for 11, 13, 19, 21 teams, and WADA prohibited substances recall.'
              },
              {
                weekNumber: 44,
                status: 'Instructional',
                dates: '22 Feb - 28 Feb',
                topic: 'Final Board Exam Preparation, Mental Relaxation & Hall Ticket Distribution',
                theoryTopic: 'Final Board Exam Psychological Preparedness & Last-Minute Formula Cheat-Sheets',
                gameSkill: 'Farewell Friendly Exhibition Match & Wellness Reflection',
                details: 'Distribution of CBSE admit cards, stress management guidance (box breathing & positive visualization), and physical readiness confirmation.'
              }
            ]
          },
          {
            monthName: 'March',
            weeks: [
              {
                weekNumber: 45,
                status: 'Exam',
                dates: '01 Mar - 07 Mar',
                topic: 'CBSE All India Senior School Certificate Examination (AISSCE)',
                theoryTopic: 'CBSE Board Theory Examination Session (AISSCE Code 048 - 70 Marks Paper)',
                gameSkill: 'Post-Exam Light Aerobic Walking & Mind-Body Relaxation Breathing',
                details: 'CBSE Board Examinations commence. Final revision doubt clearance sessions and student psychological readiness.'
              },
              {
                weekNumber: 46,
                status: 'Exam',
                dates: '08 Mar - 15 Mar',
                topic: 'CBSE Board Examination Session',
                theoryTopic: 'CBSE Board Theory Examination Period (Subject Examination Windows)',
                gameSkill: 'Recreational Active Recovery & Stress Decompression Drills',
                details: 'Official Board theory examination schedule.'
              },
              {
                weekNumber: 47,
                status: 'Exam',
                dates: '16 Mar - 23 Mar',
                topic: 'CBSE Board Examination Session',
                theoryTopic: 'CBSE Board Examinations Final Papers & Post-Assessment Evaluation',
                gameSkill: 'Light Recreational Badminton / Table Tennis Free Play',
                details: 'Completion of Board examinations and student transition support.'
              },
              {
                weekNumber: 48,
                status: 'Event',
                dates: '24 Mar - 31 Mar',
                topic: 'Academic Year Review, Curriculum Audit & Next Session Planning',
                theoryTopic: 'Annual PE Department Curriculum Review, Record Archive & New Session Audit',
                gameSkill: 'Sports Facility Maintenance, Field Lining & Equipment Inventory Audit',
                details: 'Physical Education department review meeting, inventory audit of sports equipment, and planning for upcoming academic year.'
              }
            ]
          }
        ]
      }
    ];
  } else if (isSenior11) {
    terms = [
      {
        termName: 'Term 1 (April to September)',
        months: [
          {
            monthName: 'April',
            weeks: [
              { weekNumber: 1, status: 'Instructional', dates: '01 Apr - 07 Apr', topic: 'Unit 1: Changing Trends & Career in Physical Education', details: 'Meaning, aims, objectives of PE; development of sports in post-independence India + Athletics track warmups.' },
              { weekNumber: 2, status: 'Instructional', dates: '08 Apr - 14 Apr', topic: 'Unit 1: Khelo India Programme & Fit India Movement', details: 'Verticals of Khelo India programme; career options in physical education & coaching + Sprint acceleration drills.' },
              { weekNumber: 3, status: 'Instructional', dates: '15 Apr - 21 Apr', topic: 'Unit 2: Olympic Value Education — Ancient & Modern Olympics', details: 'Origin of ancient Olympics; modern Olympic revival by Pierre de Coubertin; Olympic symbols & motto + Basketball handling.' },
              { weekNumber: 4, status: 'Instructional', dates: '22 Apr - 30 Apr', topic: 'Unit 2: Olympic Values & Indian Olympic Association (IOA)', details: 'Values of Excellence, Friendship, Respect; governance and role of IOA in national athlete selection.' }
            ]
          },
          {
            monthName: 'May',
            weeks: [
              { weekNumber: 5, status: 'Instructional', dates: '01 May - 07 May', topic: 'Unit 3: Yoga — Meaning, Importance & Elements (Ashtanga Yoga)', details: '8 limbs of Ashtanga Yoga (Yama, Niyama, Asana, Pranayama, Pratyahara, Dharana, Dhyana, Samadhi).' },
              { weekNumber: 6, status: 'Holiday', dates: '08 May - 15 May', topic: 'Summer Vacation Break — Personal Asana Practice Diary', details: 'Students maintain independent daily yogic breathing and Surya Namaskar routines.' },
              { weekNumber: 7, status: 'Holiday', dates: '16 May - 23 May', topic: 'Summer Vacation Break — Aerobic Conditioning', details: 'Home physical conditioning routine: 30 minutes continuous brisk jogging, skipping, and agility.' },
              { weekNumber: 8, status: 'Holiday', dates: '24 May - 31 May', topic: 'Summer Vacation Break — Sports Rules Review', details: 'Vacation assignment: Analyzing ground dimensions and technical fouls for one team sport.' }
            ]
          },
          {
            monthName: 'June',
            weeks: [
              { weekNumber: 9, status: 'Instructional', dates: '01 Jun - 07 Jun', topic: 'Unit 3: Shatkarmas (Kriyas) & Pranayama Techniques', details: 'Yogic cleansing processes (Neti, Dhauti, Nauli, Basti, Kapalbhati, Trataka); cooling vs heating pranayamas.' },
              { weekNumber: 10, status: 'Instructional', dates: '08 Jun - 14 Jun', topic: 'Unit 4: Physical Education & Sports for CWSN (Inclusion)', details: 'Concept of disability vs impairment; aims of adaptive physical education; inclusive PE strategies + Football passing.' },
              { weekNumber: 11, status: 'Instructional', dates: '15 Jun - 21 Jun', topic: 'Unit 4: Adaptive PE Sports & International Yoga Day', details: 'Celebrating 21st June Yoga Day; Special Olympics Bharat and Paralympic games history + Football shooting.' },
              { weekNumber: 12, status: 'Instructional', dates: '22 Jun - 30 Jun', topic: 'Unit 4: Role of Inclusive Educators for CWSN', details: 'Special educators, physiotherapists, and PE teachers in designing Individualized Education Plans (IEP).' }
            ]
          },
          {
            monthName: 'July',
            weeks: [
              { weekNumber: 13, status: 'Instructional', dates: '01 Jul - 07 Jul', topic: 'Unit 5: Physical Fitness, Wellness and Lifestyle', details: 'Components of health-related and skill-related physical fitness; meaning of positive wellness.' },
              { weekNumber: 14, status: 'Instructional', dates: '08 Jul - 14 Jul', topic: 'Unit 5: Principles of Physical Fitness Development', details: 'Overload, progression, specificity, reversibility; developing cardiovascular endurance + Volleyball service.' },
              { weekNumber: 15, status: 'Instructional', dates: '15 Jul - 21 Jul', topic: 'Unit 5: Lifestyle Management & Stress Reduction', details: 'Role of regular physical activity and balanced diet in stress mitigation + Volleyball match setting.' },
              { weekNumber: 16, status: 'Instructional', dates: '22 Jul - 31 Jul', topic: 'SAI Khelo India National Fitness Assessment (Term 1)', details: 'Administering battery: BMI, 50m sprint, 600m run, sit and reach, curl-ups, push-ups.' }
            ]
          },
          {
            monthName: 'August',
            weeks: [
              { weekNumber: 17, status: 'Instructional', dates: '01 Aug - 07 Aug', topic: 'Term 1 Syllabus Review: Units 1 to 5 Key Concept Mapping', details: 'Review of Olympic charter, Ashtanga yoga, adaptive physical education, and fitness principles.' },
              { weekNumber: 18, status: 'Event', dates: '08 Aug - 15 Aug', topic: 'Independence Day Celebrations & Inter-House Marching', details: 'School celebrations, marching drills, patriotic games and physical fitness awareness.' },
              { weekNumber: 19, status: 'Instructional', dates: '16 Aug - 23 Aug', topic: 'On-Field Games Assessment (Cricket / Basketball / Football)', details: 'Evaluating motor skills, tactical positioning, and rules compliance under competitive play.' },
              { weekNumber: 20, status: 'Instructional', dates: '24 Aug - 31 Aug', topic: 'Mid-Term Exam Blueprint Practice & Problem Solving', details: 'Solving previous CBSE Class 11 sample papers and 3-mark analytical questions.' }
            ]
          },
          {
            monthName: 'September',
            weeks: [
              { weekNumber: 21, status: 'Exam', dates: '01 Sep - 07 Sep', topic: 'Term 1 Mid-Term Examination (Theory Units 1-5)', details: 'Formal written examination covering Units 1 to 5; assessing conceptual clarity.' },
              { weekNumber: 22, status: 'Exam', dates: '08 Sep - 15 Sep', topic: 'Mid-Term Paper Evaluation & Feedback Session', details: 'Reviewing student answer scripts, rectifying common syllabus misconceptions.' },
              { weekNumber: 23, status: 'Instructional', dates: '16 Sep - 22 Sep', topic: 'Term 1 Practical Skill Validation & Games Tournament', details: 'Compiling fitness battery marks, inter-house league tournament matches.' },
              { weekNumber: 24, status: 'Instructional', dates: '23 Sep - 30 Sep', topic: 'Term 1 Academic Wrap-up & Transition Planning', details: 'Entering marks into school portal; preparing for Term 2 anatomy and kinesiology units.' }
            ]
          }
        ]
      },
      {
        termName: 'Term 2 (October to March)',
        months: [
          {
            monthName: 'October',
            weeks: [
              { weekNumber: 25, status: 'Holiday', dates: '01 Oct - 07 Oct', topic: 'Gandhi Jayanti & Autumn Pooja Holidays', details: 'School recess for autumn festivities.' },
              { weekNumber: 26, status: 'Instructional', dates: '08 Oct - 14 Oct', topic: 'Unit 6: Test, Measurement & Evaluation in Sports', details: 'Defining test, measurement, evaluation; importance of classification and norms + Badminton footwork.' },
              { weekNumber: 27, status: 'Instructional', dates: '15 Oct - 21 Oct', topic: 'Unit 6: Anthropometric & BMI Measurements', details: 'Calculating BMI, waist-hip ratio, somatotypes (Endomorph, Mesomorph, Ectomorph) + Badminton strokes.' },
              { weekNumber: 28, status: 'Instructional', dates: '22 Oct - 31 Oct', topic: 'Unit 7: Fundamentals of Anatomy & Physiology in Sports', details: 'Structure and functions of skeletal system (axial vs appendicular); types of bones and joints.' }
            ]
          },
          {
            monthName: 'November',
            weeks: [
              { weekNumber: 29, status: 'Instructional', dates: '01 Nov - 07 Nov', topic: 'Unit 7: Muscular System & Respiratory System Mechanics', details: 'Properties of muscles; muscle contraction mechanisms; vital capacity and tidal volume.' },
              { weekNumber: 30, status: 'Instructional', dates: '08 Nov - 14 Nov', topic: 'Unit 7: Circulatory System & Second Wind Concept', details: 'Heart structure, cardiac output, blood pressure response during exercise; oxygen debt and second wind.' },
              { weekNumber: 31, status: 'Event', dates: '15 Nov - 21 Nov', topic: 'Annual Sports Day Heats & Track Trials', details: 'Qualifying rounds for sprints, relays, jumps, and throws; field preparation.' },
              { weekNumber: 32, status: 'Event', dates: '22 Nov - 30 Nov', topic: 'Annual Sports Day & Athletic Meet Championship', details: 'Final athletic events, prize distribution, and house championship honors.' }
            ]
          },
          {
            monthName: 'December',
            weeks: [
              { weekNumber: 33, status: 'Instructional', dates: '01 Dec - 07 Dec', topic: 'Unit 8: Fundamentals of Kinesiology & Biomechanics in Sports', details: 'Introduction to kinesiology; planes (Sagittal, Frontal, Transverse) and axes of movement.' },
              { weekNumber: 34, status: 'Instructional', dates: '08 Dec - 14 Dec', topic: 'Unit 8: Anatomical Movements (Flexion, Extension, Abduction)', details: 'Analyzing athletic body movements in sprinting, throwing, and jumping.' },
              { weekNumber: 35, status: 'Instructional', dates: '15 Dec - 21 Dec', topic: 'Unit 9: Psychology and Sports — Growth & Development', details: 'Developmental characteristics across adolescent stages; psychological issues and motor learning.' },
              { weekNumber: 36, status: 'Holiday', dates: '22 Dec - 31 Dec', topic: 'Winter & Christmas Holidays', details: 'Winter vacation. Students compile Class 11 Practical Assessment Record Files.' }
            ]
          },
          {
            monthName: 'January',
            weeks: [
              { weekNumber: 37, status: 'Instructional', dates: '01 Jan - 07 Jan', topic: 'Unit 9: Team Cohesion & Psychological Preparation', details: 'School reopens; team dynamics, goal setting, and mental focus techniques for sports.' },
              { weekNumber: 38, status: 'Instructional', dates: '08 Jan - 14 Jan', topic: 'Unit 10: Training & Doping in Sports — Principles of Sports Training', details: 'Concept of sports training; warming up and cooling down physiological rationale.' },
              { weekNumber: 39, status: 'Instructional', dates: '15 Jan - 21 Jan', topic: 'Unit 10: Training Methods & Anti-Doping Regulations', details: 'Continuous, interval, Fartlek methods; WADA & NADA anti-doping awareness and banned substances.' },
              { weekNumber: 40, status: 'Exam', dates: '22 Jan - 31 Jan', topic: 'Class 11 Annual Practical Assessment Examination (30 Marks)', details: 'Official practical trials: Physical fitness battery, game proficiency, and viva voce.' }
            ]
          },
          {
            monthName: 'February',
            weeks: [
              { weekNumber: 41, status: 'Instructional', dates: '01 Feb - 07 Feb', topic: 'Full Syllabus Revision (Units 1 to 10 Comprehensive Blueprint)', details: 'Solving 5-mark and case-study questions across all 10 chapters.' },
              { weekNumber: 42, status: 'Exam', dates: '08 Feb - 14 Feb', topic: 'Class 11 Annual Pre-Final Theory Examination', details: 'Comprehensive written paper simulating CBSE final examination structure.' },
              { weekNumber: 43, status: 'Exam', dates: '15 Feb - 21 Feb', topic: 'Paper Discussion, Weak Area Diagnosis & Remedials', details: 'Individual feedback, error correction in biomechanics and anatomy diagrams.' },
              { weekNumber: 44, status: 'Instructional', dates: '22 Feb - 28 Feb', topic: 'Final Preparation & Senior Secondary Transition Guidance', details: 'Transition roadmap from Class 11 to Class 12 board curriculum.' }
            ]
          },
          {
            monthName: 'March',
            weeks: [
              { weekNumber: 45, status: 'Exam', dates: '01 Mar - 07 Mar', topic: 'Class 11 Annual Final Examination Session', details: 'Final academic examinations.' },
              { weekNumber: 46, status: 'Exam', dates: '08 Mar - 15 Mar', topic: 'Class 11 Annual Final Examination Session', details: 'Final academic examinations.' },
              { weekNumber: 47, status: 'Exam', dates: '16 Mar - 23 Mar', topic: 'Result Compilation & Evaluation', details: 'Compilation of marks and performance report generation.' },
              { weekNumber: 48, status: 'Event', dates: '24 Mar - 31 Mar', topic: 'Annual Review, Sports Stock Audit & New Session Orientation', details: 'Physical Education department audit and equipment maintenance.' }
            ]
          }
        ]
      }
    ];
  } else {
    // Classes 1 to 10: Integrated HPE & Physical Literacy
    terms = [
      {
        termName: 'Term 1 (April to September)',
        months: [
          {
            monthName: 'April',
            weeks: [
              { weekNumber: 1, status: 'Instructional', dates: '01 Apr - 07 Apr', topic: 'Physical Literacy Foundations & Locomotor Skills', details: 'Running mechanics, bounding, hopping, spatial balance, and fundamental movement patterns.' },
              { weekNumber: 2, status: 'Instructional', dates: '08 Apr - 14 Apr', topic: 'Agility & Coordination Drills', details: 'Cone ladders, shuttle runs, lateral reaction drills + Basketball ball handling.' },
              { weekNumber: 3, status: 'Instructional', dates: '15 Apr - 21 Apr', topic: 'Team Sports Fundamentals — Basketball & Hand-Eye Coordination', details: 'Chest passes, bounce passes, pivoting, and protective dribbling.' },
              { weekNumber: 4, status: 'Instructional', dates: '22 Apr - 30 Apr', topic: 'Health & Hygiene — Balanced Nutrition & Posture Awareness', details: 'Understanding daily water intake, balanced diet portions, and proper sitting/standing posture.' }
            ]
          },
          {
            monthName: 'May',
            weeks: [
              { weekNumber: 5, status: 'Instructional', dates: '01 May - 07 May', topic: 'Yoga & Flexibility Basics (Surya Namaskar & Asanas)', details: 'Gentle joint mobilizations, basic standing asanas (Tadasana, Vrikshasana), breathing control.' },
              { weekNumber: 6, status: 'Holiday', dates: '08 May - 15 May', topic: 'Summer Vacation — Active Play & Fitness Journal', details: 'Students log 45 minutes of daily outdoor recreational play.' },
              { weekNumber: 7, status: 'Holiday', dates: '16 May - 23 May', topic: 'Summer Vacation — Aerobic Games & Skipping Routine', details: 'Home physical conditioning: skipping rope challenges and core stability.' },
              { weekNumber: 8, status: 'Holiday', dates: '24 May - 31 May', topic: 'Summer Vacation — Traditional Indian Games Exploration', details: 'Learning rules of traditional outdoor games (Kho-Kho, Kabaddi, Gilli-Danda).' }
            ]
          },
          {
            monthName: 'June',
            weeks: [
              { weekNumber: 9, status: 'Instructional', dates: '01 Jun - 07 Jun', topic: 'School Reopening & Fitness Readiness Evaluation', details: 'Pulse check, light jog, dynamic stretching, hydration guidelines review.' },
              { weekNumber: 10, status: 'Instructional', dates: '08 Jun - 14 Jun', topic: 'Football Fundamentals — Passing & Ball Control', details: 'Inside-foot push passing, trapping rolling balls, short sprint accelerations.' },
              { weekNumber: 11, status: 'Instructional', dates: '15 Jun - 21 Jun', topic: 'International Day of Yoga (21st June) Celebrations', details: 'Practicing common yoga protocol: Tadasana, Vrikshasana, Bhujangasana, Pranayama.' },
              { weekNumber: 12, status: 'Instructional', dates: '22 Jun - 30 Jun', topic: 'Football Match Play & Team Sportsmanship', details: 'Small-sided 4v4 games focusing on fair play, communication, and positional balance.' }
            ]
          },
          {
            monthName: 'July',
            weeks: [
              { weekNumber: 13, status: 'Instructional', dates: '01 Jul - 07 Jul', topic: 'Athletics Track Foundations — Sprinting Technique', details: 'Arm swing mechanics, high knee drive, starting block posture (On your mark, set, go).' },
              { weekNumber: 14, status: 'Instructional', dates: '08 Jul - 14 Jul', topic: 'Athletics Field Foundations — Standing Broad Jump & Agility', details: 'Two-foot take-off, explosive hip extension, controlled landing mechanics.' },
              { weekNumber: 15, status: 'Instructional', dates: '15 Jul - 21 Jul', topic: 'Volleyball Basics — Underhand Pass & Service', details: 'Ready stance, forearm platform formation, contact point, low-to-high arm drive.' },
              { weekNumber: 16, status: 'Instructional', dates: '22 Jul - 31 Jul', topic: 'First Aid & Safety Awareness in Physical Education', details: 'Treating minor scrapes, muscle sprains (PRICE concept), playground safety guidelines.' }
            ]
          },
          {
            monthName: 'August',
            weeks: [
              { weekNumber: 17, status: 'Instructional', dates: '01 Aug - 07 Aug', topic: 'SAI Khelo India National Fitness Battery Administration (Term 1)', details: 'Administering standard tests: BMI, 50m dash, 600m run/walk, sit & reach, partial curl-ups.' },
              { weekNumber: 18, status: 'Event', dates: '08 Aug - 15 Aug', topic: 'Independence Day Sports Drills & March Past', details: 'Patriotic parade march-past rehearsals, ceremonial sports demonstrations.' },
              { weekNumber: 19, status: 'Instructional', dates: '16 Aug - 23 Aug', topic: 'Badminton Basics — Grip, Footwork & Underarm Clears', details: 'Forehand vs backhand grip, scissor-step lateral footwork, shuttlecock eye-tracking.' },
              { weekNumber: 20, status: 'Instructional', dates: '24 Aug - 31 Aug', topic: 'Term 1 Physical Education Revision & Skill Consolidation', details: 'Review of team game rules, fitness score verification, and self-assessment checklists.' }
            ]
          },
          {
            monthName: 'September',
            weeks: [
              { weekNumber: 21, status: 'Exam', dates: '01 Sep - 07 Sep', topic: 'Term 1 Mid-Term Assessments (PE Theory & Health Concepts)', details: 'Evaluating knowledge of rules, nutrition, yoga asanas, and hygiene.' },
              { weekNumber: 22, status: 'Exam', dates: '08 Sep - 15 Sep', topic: 'Mid-Term Assessment Evaluation & Individual Feedback', details: 'Sharing evaluated feedback and encouragement for physical motor development.' },
              { weekNumber: 23, status: 'Instructional', dates: '16 Sep - 22 Sep', topic: 'Inter-House Sports Competitions (Football / Basketball)', details: 'Organized intramural matches focusing on leadership, teamwork, and tactical awareness.' },
              { weekNumber: 24, status: 'Instructional', dates: '23 Sep - 30 Sep', topic: 'Term 1 Student Health & Fitness Card Updates', details: 'Recording scores on CBSE / State Health and Activity Cards.' }
            ]
          }
        ]
      },
      {
        termName: 'Term 2 (October to March)',
        months: [
          {
            monthName: 'October',
            weeks: [
              { weekNumber: 25, status: 'Holiday', dates: '01 Oct - 07 Oct', topic: 'Gandhi Jayanti & Autumn Holidays', details: 'School recess; promoting outdoor community fitness.' },
              { weekNumber: 26, status: 'Instructional', dates: '08 Oct - 14 Oct', topic: 'Cricket & Batting-Bowling Coordination', details: 'Grip, stance, backlift, straight drive mechanics + basic bowling grip and run-up.' },
              { weekNumber: 27, status: 'Instructional', dates: '15 Oct - 21 Oct', topic: 'Cricket Fielding & Catching Drills', details: 'Underhand and overhand throws, long barrier fielding technique, high catches.' },
              { weekNumber: 28, status: 'Instructional', dates: '22 Oct - 31 Oct', topic: 'Kho-Kho & Traditional Tag Games', details: 'Dodging, zigzag running, sudden direction changes, tapping, and team cooperation.' }
            ]
          },
          {
            monthName: 'November',
            weeks: [
              { weekNumber: 29, status: 'Instructional', dates: '01 Nov - 07 Nov', topic: 'Annual Athletic Meet Trials — Track Races (100m, 200m, Relays)', details: 'Baton exchange practice (visual vs non-visual pass), acceleration lanes.' },
              { weekNumber: 30, status: 'Instructional', dates: '08 Nov - 14 Nov', topic: 'Annual Athletic Meet Trials — Jumps & Throws', details: 'Long jump approach and landing, ball throw / shot put coordination.' },
              { weekNumber: 31, status: 'Event', dates: '15 Nov - 21 Nov', topic: 'Sports Day Rehearsals & House Marching Drills', details: 'Inter-house synchronized march past, sports pledge, opening ceremony layout.' },
              { weekNumber: 32, status: 'Event', dates: '22 Nov - 30 Nov', topic: 'Annual School Sports Day & Championship Celebrations', details: 'Track and field finals, medal presentations, celebrating sporting excellence.' }
            ]
          },
          {
            monthName: 'December',
            weeks: [
              { weekNumber: 33, status: 'Instructional', dates: '01 Dec - 07 Dec', topic: 'Table Tennis & Reflex Training', details: 'Pen-hold vs shake-hand grip, forehand counter-hit, table positioning.' },
              { weekNumber: 34, status: 'Instructional', dates: '08 Dec - 14 Dec', topic: 'Aerobic Circuit Training & Fun Fitness Challenges', details: '6-station circuit: skipping, jumping jacks, squat holds, medicine ball passes.' },
              { weekNumber: 35, status: 'Instructional', dates: '15 Dec - 21 Dec', topic: 'Sports Psychology Basics — Confidence, Motivation & Team Spirit', details: 'Positive self-talk, overcoming fear of failure in sports, leadership roles.' },
              { weekNumber: 36, status: 'Holiday', dates: '22 Dec - 31 Dec', topic: 'Winter & Christmas Holidays', details: 'School winter break; encourage active family outdoor walks.' }
            ]
          },
          {
            monthName: 'January',
            weeks: [
              { weekNumber: 37, status: 'Instructional', dates: '01 Jan - 07 Jan', topic: 'Winter Health & Warming Up Physiology', details: 'School reopens; importance of extended warm-ups in cold weather to prevent muscle strain.' },
              { weekNumber: 38, status: 'Instructional', dates: '08 Jan - 14 Jan', topic: 'Basketball — Fast Break & Defensive Strategies', details: 'Man-to-man defense, boxing out for rebounds, fast-break outlet passing.' },
              { weekNumber: 39, status: 'Instructional', dates: '15 Jan - 21 Jan', topic: 'Gymnastics & Core Body Control', details: 'Forward roll, backward roll, cartwheel basics, balance beam walking.' },
              { weekNumber: 40, status: 'Instructional', dates: '22 Jan - 31 Jan', topic: 'End-of-Year SAI Khelo India Fitness Re-Assessment (Term 2)', details: 'Administering second battery tests to measure longitudinal improvement from baseline.' }
            ]
          },
          {
            monthName: 'February',
            weeks: [
              { weekNumber: 41, status: 'Instructional', dates: '01 Feb - 07 Feb', topic: 'Full Year PE Concepts Review & Written Quiz', details: 'Reviewing sports rules, health components, nutrition, and Olympic history.' },
              { weekNumber: 42, status: 'Exam', dates: '08 Feb - 14 Feb', topic: 'Annual PE Assessment & Physical Practical Evaluation', details: 'Evaluating motor fitness, skills proficiency in preferred game.' },
              { weekNumber: 43, status: 'Instructional', dates: '15 Feb - 21 Feb', topic: 'Fun Games & Inclusive Cooperative Play', details: 'Tug of war, cooperative relays, student-led physical games.' },
              { weekNumber: 44, status: 'Instructional', dates: '22 Feb - 28 Feb', topic: 'Final Physical Fitness Report Card Generation', details: 'Compiling annual growth charts, BMI changes, and fitness awards.' }
            ]
          },
          {
            monthName: 'March',
            weeks: [
              { weekNumber: 45, status: 'Exam', dates: '01 Mar - 07 Mar', topic: 'Annual School Examinations Period', details: 'Academic exam schedule.' },
              { weekNumber: 46, status: 'Exam', dates: '08 Mar - 15 Mar', topic: 'Annual School Examinations Period', details: 'Academic exam schedule.' },
              { weekNumber: 47, status: 'Exam', dates: '16 Mar - 23 Mar', topic: 'Annual Academic Wrap-up & Results Compilation', details: 'Compiling annual report cards.' },
              { weekNumber: 48, status: 'Event', dates: '24 Mar - 31 Mar', topic: 'Curriculum Audit, Equipment Maintenance & Next Session Planning', details: 'PE department annual audit and upcoming session calendar prep.' }
            ]
          }
        ]
      }
    ];
  }

  // Ensure every week across all terms and months has both theoryTopic and gameSkill populated
  terms.forEach((term, tIdx) => {
    const defaultSport = tIdx === 0 ? (term1Game || 'Football & Athletics') : (term2Game || 'Basketball & Volleyball');
    term.months?.forEach(month => {
      month.weeks?.forEach(week => {
        if (!week.theoryTopic) {
          if (week.topic && week.topic.includes('+')) {
            week.theoryTopic = week.topic.split('+')[0].trim();
          } else {
            week.theoryTopic = week.topic;
          }
        }
        if (!week.gameSkill) {
          if (week.topic && week.topic.includes('+')) {
            week.gameSkill = `${defaultSport} — ${week.topic.split('+')[1].trim()}`;
          } else {
            week.gameSkill = `${defaultSport} — ${week.topic}`;
          }
        }
      });
    });
  });

  return {
    // Honest labelling: template plan, never AI-generated.
    source: 'template',
    grade: cleanGrade,
    board: String(board),
    academicYear: '2025-2026',
    duration: duration || '40 min',
    generatedDate: new Date().toLocaleDateString(),
    terms
  };
};

export const generateYearlyPlan = async (
  grade: string,
  board: BoardType,
  frequency: string,
  calendarText: string,
  term1Focus: string,
  term2Focus: string,
  startDate: string,
  duration: string,
  language: Language,
  planTrack: 'integrated' | 'theory' | 'practical' = 'integrated',
  term1Game: string = 'Football & Athletics',
  term2Game: string = 'Basketball & Volleyball'
): Promise<YearlyPlan & ContentSourceInfo> => {
  let fallbackReason: ContentFallbackReason | undefined;
  try {
    const safeCalendarText = redactFreeTextPII(calendarText ? calendarText.substring(0, 1500) : "No calendar.");
    const safeTerm1Focus = redactFreeTextPII(term1Focus);
    const safeTerm2Focus = redactFreeTextPII(term2Focus);
    const safeTerm1Game = redactFreeTextPII(term1Game || 'Football & Athletics') || 'Football & Athletics';
    const safeTerm2Game = redactFreeTextPII(term2Game || 'Basketball & Volleyball') || 'Basketball & Volleyball';
    
    const schema = {
      type: "OBJECT",
      properties: {
        grade: { type: "STRING" },
        board: { type: "STRING" },
        academicYear: { type: "STRING" },
        terms: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              termName: { type: "STRING" },
              months: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    monthName: { type: "STRING" },
                    weeks: {
                      type: "ARRAY",
                      items: {
                        type: "OBJECT",
                        properties: {
                          weekNumber: { type: "NUMBER" },
                          status: { type: "STRING", enum: ['Instructional', 'Holiday', 'Exam', 'Event'] },
                          dates: { type: "STRING" },
                          topic: { type: "STRING" },
                          details: { type: "STRING" }
                        },
                        required: ["weekNumber", "status", "topic", "details"]
                      }
                    }
                  },
                  required: ["monthName", "weeks"]
                }
              }
            },
            required: ["termName", "months"]
          }
        }
      },
      required: ["terms", "academicYear"]
    };

    const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `Yearly Physical Education Curriculum Plan (Full Year 48-Week Master Plan). 
      Grade: ${grade}, Board: ${board}, Language: ${language}. 
      Cycle: Indian Academic Session (April to March - 12 Months).
      Plan Track: ${planTrack}.
      Term 1 Chosen Practical Game/Sport: "${safeTerm1Game}".
      Term 1 Theory Syllabus / Units: "${safeTerm1Focus}".
      Term 2 Chosen Practical Game/Sport: "${safeTerm2Game}".
      Term 2 Theory Syllabus / Units: "${safeTerm2Focus}".
      Additional Holidays/Calendar: ${safeCalendarText}`,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `You are a Senior Physical Education Director in a premier Indian school adhering strictly to the CBSE / NCERT / National Curriculum Framework (NCF).
        Generate a strictly valid JSON containing the COMPLETE FULL YEAR (Term 1 & Term 2, all 12 months, 48 weeks from April to March).
        
        STRUCTURE:
        - Term 1: April to September (April, May, June, July, August, September).
        - Term 2: October to March (October, November, December, January, February, March).
        
        CRITICAL REQUIREMENT - INTEGRATE THEORY WITH PRACTICAL GAMES:
        Every instructional week MUST integrate BOTH:
        1. The CBSE Theory Unit / Health Syllabus concept (e.g., Unit 1 Planning/Fixtures, Unit 2 Postural Deformities/Female Athlete Triad, Unit 3 Yoga, Unit 4 CWSN, Unit 5 Nutrition, Unit 6 Tests, Unit 7 Physiology/Injuries, Unit 8 Biomechanics/Levers, Unit 9 Psychology, Unit 10 Training/Doping).
        2. The chosen Term Sport / Game practical drills (Term 1: ${term1Game || 'Football & Athletics'}, Term 2: ${term2Game || 'Basketball & Volleyball'}).
        
        Format each instructional week's 'topic' like:
        "[Theory Unit/Concept] + [Practical Sport/Game Skill]"
        e.g., "Unit 1: Management of Sporting Events (Fixtures) + Football Push Passing & Trapping"
        or "Unit 7: Physiology & Injuries (PRICE Protocol) + Basketball Fast Break & Defense"
        
        CURRICULUM TRACK GUIDANCE:
        1. If Grade is 11 or 12 or if Track is "theory" or "integrated":
           - For Class 12 CBSE (Code 048):
             * Term 1 (April to September): Units 1 to 5: Unit 1 (Management of Sporting Events - Planning, Committees, Tournaments Fixtures Knockout/League), Unit 2 (Children & Women in Sports - Postural deformities, Female athlete triad), Unit 3 (Yoga as Preventive measure for Lifestyle Disease - Asanas for Obesity, Diabetes, Asthma, Hypertension), Unit 4 (PE & Sports for CWSN - Special Olympics, Paralympics, Deaflympics, Inclusion), Unit 5 (Sports & Nutrition - Macronutrients, Micronutrients, BMI) + Term 1 Physical Fitness Tests (SAI Khelo India Battery) & Mid-Term Exam Revision.
             * Term 2 (October to March): Units 6 to 10: Unit 6 (Test & Measurement in Sports - SAI Khelo India, Barrow Motor Ability, Harvard Step Test), Unit 7 (Physiology & Injuries in Sports - Fitness physiology, PRICE protocol, Injuries), Unit 8 (Biomechanics & Sports - Newton's Laws, Levers, Equilibrium, Friction, Projectiles), Unit 9 (Psychology & Sports - Personality, Motivation, Aggression), Unit 10 (Training in Sports - Periodization, Strength/Speed/Endurance methods, Circuit Training) + CBSE Board Practical File preparation, Viva Voce practice, Pre-Board exams & Final revision.
           - For Class 11 CBSE (Code 048):
             * Term 1 (April to September): Units 1 to 5: Unit 1 (Changing Trends & Career in PE), Unit 2 (Olympic Value Education), Unit 3 (Yoga), Unit 4 (PE for CWSN), Unit 5 (Physical Fitness, Wellness & Lifestyle) + Khelo India Fitness Test battery.
             * Term 2 (October to March): Units 6 to 10: Unit 6 (Test, Measurement & Evaluation), Unit 7 (Fundamentals of Anatomy & Physiology), Unit 8 (Fundamentals of Kinesiology & Biomechanics), Unit 9 (Psychology & Sports), Unit 10 (Training & Doping in Sports) + Practical Assessment & Final Revision.
        2. If Track is "practical" or for Classes 1 to 10:
           - Term 1 focuses on "${term1Game}" and core physical fitness motor skills.
           - Term 2 focuses on "${term2Game}" and tactical gameplay/assessments.
        
        CALENDAR CONSTRAINTS:
        - May: Mark as 'Holiday' for at least 3-4 weeks (Summer Break).
        - December: Mark as 'Holiday' for at least 1-2 weeks (Winter Break).
        - March: Focus on revision and 'Exam'.
        
        WEEKLY CONTENT:
        - Each month MUST have exactly 4 weeks.
        - 'topic': Clean, descriptive academic topic integrating theory + practical sport skill.
        - 'details': Include specific learning objectives, coaching cues, chalk-talk/lab points, or physical technical details. Make it highly professional and syllabus-aligned.
        
        TRANSFERS: Translate all Topic and Details to ${language}.`,
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);

    const parsed = safeParseJson(response.text || response);
    if (parsed && Array.isArray(parsed.terms) && parsed.terms.length > 0) {
      const hasValidWeeks = parsed.terms.some((t: any) => 
        Array.isArray(t.months) && t.months.some((m: any) => Array.isArray(m.weeks) && m.weeks.length > 0)
      );
      if (hasValidWeeks) {
        parsed.terms.forEach((term: any, tIdx: number) => {
          const defaultSport = tIdx === 0 ? (term1Game || 'Football & Athletics') : (term2Game || 'Basketball & Volleyball');
          term.months?.forEach((month: any) => {
            month.weeks?.forEach((week: any) => {
              if (!week.theoryTopic) {
                if (week.topic && week.topic.includes('+')) {
                  week.theoryTopic = week.topic.split('+')[0].trim();
                } else {
                  week.theoryTopic = week.topic;
                }
              }
              if (!week.gameSkill) {
                if (week.topic && week.topic.includes('+')) {
                  week.gameSkill = `${defaultSport} — ${week.topic.split('+')[1].trim()}`;
                } else {
                  week.gameSkill = `${defaultSport} — ${week.topic}`;
                }
              }
            });
          });
        });
        return {
          ...parsed,
          source: 'ai' as const,
          grade: parsed.grade || grade, 
          board: parsed.board || board,
          duration: duration,
          terms: parsed.terms,
          generatedDate: new Date().toLocaleDateString(),
          academicYear: parsed.academicYear || "2025-2026"
        };
      }
    }
  } catch (err) {
    fallbackReason = classifyContentError(err);
    console.warn("AI generation for yearly plan failed, activating comprehensive syllabus fallback:", err);
  }

  // Guaranteed fallback ensures no teacher ever receives an empty plan.
  // Labelled template with the true reason (guest/auth, quota, malformed…).
  return {
    ...buildComprehensiveYearlyPlanFallback(grade, board, duration, term1Focus, term2Focus, planTrack, term1Game, term2Game),
    source: 'template' as const,
    fallbackReason: fallbackReason ?? 'malformed',
  };
};

export const generateMindMap = async (grade: string, chapter: string, board: BoardType): Promise<{
  center: string;
  branches: {
    title: string;
    description: string;
    subTopics?: string[];
  }[];
} & ContentSourceInfo> => {
  const schema = {
    type: "OBJECT",
    properties: {
      center: { type: "STRING" },
      branches: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            title: { type: "STRING" },
            description: { type: "STRING" },
            subTopics: { type: "ARRAY", items: { type: "STRING" } }
          },
          required: ["title", "description"]
        }
      }
    },
    required: ["center", "branches"]
  };

  const safeChapter = redactFreeTextPII(chapter);
  let fallbackReason: ContentFallbackReason | undefined;
  try {
    const response = await callAIBase({
      model: 'gemini-3.1-flash-lite',
      contents: `Generate a comprehensive mind map structure for CBSE Physical Education Grade ${grade} Chapter/Unit: "${safeChapter}". 
      Include ALL major topics and sub-topics from the latest 2025-2026 CBSE curriculum and NCERT textbook.
      Provide exactly 6 to 8 main branches with clear, academic titles and brief descriptions.
      Each branch should have 3-5 sub-topics.`,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `You are a CBSE Physical Education Subject Matter Expert and Chief Examiner for Subject Code 048. 
        Generate a structured, hierarchical mind map in JSON format strictly grounded in the CBSE NCERT Physical Education syllabus.
        CRITICAL: Content MUST strictly be Physical Education & Sports Science. Under NO circumstance should you output business management, accounting, or non-PE concepts.
        Ensure 'center' is a string and 'branches' is an array of objects.
        Each branch object MUST have 'title', 'description', and 'subTopics' (array of strings).
        Ensure full coverage of the specified chapter according to the 2025-2026 syllabus.`,
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);
    
    const parsed = safeParseJson(response.text || response);
    if (parsed && Array.isArray(parsed.branches) && parsed.branches.length > 0) {
      return { ...parsed, source: 'ai' as const };
    }
  } catch (err) {
    fallbackReason = classifyContentError(err);
    console.warn("AI generation for mind map failed, activating official CBSE syllabus fallback:", err);
  }

  // Guaranteed fallback ensures no teacher ever receives a blank screen or
  // generation failure — labelled template with the true reason.
  return {
    ...getComprehensiveMindMapFallback(grade, chapter),
    source: 'template' as const,
    fallbackReason: fallbackReason ?? 'malformed',
  };
};

export const generateTheoryContent = async (grade: string, topic: string, board: BoardType, contentType: string, language: Language): Promise<TheoryContent & ContentSourceInfo> => {
  const schema = {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      contentType: { type: "STRING" },
      content: { type: "STRING" },
      questions: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            question: { type: "STRING" },
            answer: { type: "STRING" },
            type: { type: "STRING" }
          },
          required: ["question", "answer"]
        }
      }
    },
    required: ["title", "content", "questions"]
  };

  const safeTopic = redactFreeTextPII(topic);
  let fallbackReason: ContentFallbackReason | undefined;
  try {
    const response = await callAIBase({
      model: 'gemini-3.1-flash-lite',
      contents: `CBSE Physical Education Theory Content. Grade: ${grade}, Board: ${board}. Topic/Unit: "${safeTopic}". Content Type: ${contentType}. Language: ${language}.`,
      config: { 
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `You are an expert CBSE Physical Education Senior Faculty Member and Chief Examiner for Subject Code 048 and CBSE Health & Physical Education.
Output valid JSON. Content Language: ${language}.

CRITICAL SYLLABUS INTEGRITY (MANDATORY):
1. You are strictly generating content for CBSE Physical Education (Subject Code 048 / CBSE HPE).
2. Under NO circumstance should you output business management, corporate accounting, financial ethics, environmental law, or non-PE domains.
3. Every definition, concept, question, case study, and answer MUST be 100% grounded in the CBSE Physical Education curriculum and NCERT textbooks:
   - Class 12 Syllabus (Code 048):
     * Unit 1: Management of Sporting Events (Planning, Organizing, Staffing, Directing, Controlling; Committees & responsibilities; Tournament Fixtures - Knockout, League/Round Robin with bye calculations, Combination; Intramural/Extramural; Community Sports programs).
     * Unit 2: Children and Women in Sports (WHO Exercise Guidelines; Common Postural Deformities - Flat foot, Knock knees, Bow legs, Lordosis, Kyphosis, Scoliosis, Round shoulders & corrective exercises; Menarche, Menstrual dysfunction; Female Athlete Triad - Osteoporosis, Amenorrhea, Eating disorders).
     * Unit 3: Yoga as Preventive Measure for Lifestyle Disease (Obesity, Diabetes, Asthma, Hypertension, Back Pain: Asanas, procedure, benefits, contraindications for each condition).
     * Unit 4: Physical Education & Sports for CWSN (Special Olympics, Paralympics, Deaflympics; Concept of Classification and Divisioning; Inclusion in Sports; Assistive technology).
     * Unit 5: Sports and Nutrition (Balanced diet, Macro & Micro nutrients; Nutritive & Non-nutritive components; Eating for weight control, Healthy BMI, Pitfalls of dieting, Food myths).
     * Unit 6: Test and Measurement in Sports (SAI Khelo India Fitness Test in schools; Barrow Three-Item General Motor Ability; Harvard Step Test / Rockport Test; Rikli & Jones Senior Citizen Test).
     * Unit 7: Physiology & Injuries in Sports (Physiological factors determining Speed, Strength, Endurance, Flexibility; Effects of exercise on muscular/cardiorespiratory systems; Sports Injuries classification - Soft tissue abrasion, contusion, laceration, incision, sprain, strain; Bone fractures, joint dislocations; First aid: PRICE protocol).
     * Unit 8: Biomechanics and Sports (Newton's Laws of Motion in sports; Types of Levers Class 1, 2, 3 in body movements; Equilibrium - Static/Dynamic & Centre of Gravity; Friction in sports; Projectile motion factors).
     * Unit 9: Psychology and Sports (Personality definition & Carl Jung / Big Five traits; Motivation types & techniques; Exercise adherence; Aggression in sports - Hostile, Instrumental, Assertive; Mental imagery & psychological attributes).
     * Unit 10: Training in Sports (Concept of Sports Training; Periodization Micro/Meso/Macro cycles; Strength development methods - Isometric, Isotonic, Isokinetic; Endurance methods - Continuous, Interval, Fartlek; Speed & Flexibility methods; Circuit training).
   - Class 11 Syllabus (Code 048):
     * Unit 1: Changing Trends & Career in PE; Unit 2: Olympic Value Education; Unit 3: Yoga & Ashtanga; Unit 4: Adaptive PE for CWSN; Unit 5: Physical Fitness, Wellness & Lifestyle; Unit 6: Test, Measurements & Evaluation (BMI, Somatotypes Endomorph/Mesomorph/Ectomorph); Unit 7: Fundamentals of Anatomy & Physiology; Unit 8: Fundamentals of Kinesiology & Biomechanics; Unit 9: Psychology & Sports; Unit 10: Training & Doping (WADA, NADA, Prohibited substances).
   - Classes 9 & 10 (CBSE HPE):
     * Strand 1: Games & Sports (Athletics, Team games, Individual games); Strand 2: Health & Fitness (Fitness tests, posture, nutrition, first aid); Strand 3: SEWA; Strand 4: Health and Activity Card.

FORMATTING GUIDELINES BY CONTENT TYPE:
- For 'Notes': Highly structured, clear headings, concise bullet points, definitions, classifications, and exam-focused mnemonic summaries. Avoid filler.
- For 'MCQ': 5 to 8 challenging CBSE board-standard MCQs with 4 options (A, B, C, D), correct answer, and clear rationale.
- For 'CaseStudy': 2 realistic sports scenarios (e.g., student undergoing Khelo India fitness test, athlete recovering from ligament sprain, coach planning tournament fixtures, sprinter applying Newton's third law) followed by analytical questions and model answers.`,
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);
    const parsed = safeParseJson(response.text || response);
    if (parsed && parsed.content && parsed.title) {
      return { ...parsed, source: 'ai' as const };
    }
  } catch (err) {
    fallbackReason = classifyContentError(err);
    console.warn("AI generation for theory content failed, activating official CBSE syllabus fallback:", err);
  }

  // Guaranteed fallback ensures instant high-yield notes, MCQs, or case
  // studies — labelled template with the true reason.
  return {
    ...getComprehensiveTheoryFallback(grade, topic, contentType as any, language),
    source: 'template' as const,
    fallbackReason: fallbackReason ?? 'malformed',
  };
};

export const generateGamesRubric = async (
  sport: string,
  totalMarks: number,
  numSkills: number,
  components: string[]
) => {
  const schema = {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      overallSummary: { type: "STRING" },
      skills: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING" },
            maxMarks: { type: "NUMBER" },
            criteria: {
              type: "ARRAY",
              items: { type: "STRING" }
            }
          }
        }
      },
      additionalComponents: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            name: { type: "STRING" },
            marks: { type: "NUMBER" },
            description: { type: "STRING" }
          }
        }
      }
    }
  };

  const safeSport = redactFreeTextPII(sport);
  const safeComponents = (Array.isArray(components) ? components : []).map(c => redactFreeTextPII(c));
  const marksPerSkill = numSkills > 0 ? (totalMarks / numSkills) : 0;
  const prompt = `Create a CBSE-aligned Physical Education Practical Assessment Rubric for proficiency in ${safeSport}.
The total marks allocated for the Game/Sport proficiency section is ${totalMarks}.
We need to assess exactly ${numSkills} specific skills for ${safeSport}. 
Therefore, each skill should be graded out of exactly ${marksPerSkill} marks.

Include the following additional assessment components with standard nominal marks: ${safeComponents.join(', ')}.

Provide a structured output matching the schema:`;

  try {
    const response = await callAIBase({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);

    const parsed = safeParseJson(response.text || response);
    if (parsed && Array.isArray(parsed.skills) && parsed.skills.length > 0) {
      return parsed;
    }
  } catch (err) {
    console.warn("AI rubric generation failed, deploying official CBSE sports rubric fallback:", err);
  }

  return buildGamesRubricFallback(sport, totalMarks, numSkills, components);
};

export const generateUnitPlan = async (
  topic: string,
  grade: string,
  numberOfLessons: number,
  duration: string,
  curriculum: string,
  learningObjectives?: string,
  assessmentStrategies?: string,
  availableEquipment?: string
) => {
  const schema = {
    type: "OBJECT",
    properties: {
      unitTitle: { type: "STRING" },
      grade: { type: "STRING" },
      curriculum: { type: "STRING" },
      duration: { type: "STRING" },
      numberOfLessons: { type: "NUMBER" },
      overview: { type: "STRING" },
      learningObjectives: { type: "ARRAY", items: { type: "STRING" } },
      assessmentStrategies: { type: "ARRAY", items: { type: "STRING" } },
      equipmentNeeded: { type: "ARRAY", items: { type: "STRING" } },
      weeklyBreakdown: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            week: { type: "NUMBER" },
            focus: { type: "STRING" },
            keyLearning: { type: "STRING" },
            starter: { type: "STRING" },
            mainActivity: { type: "STRING" },
            plenary: { type: "STRING" },
            suggestedDrills: { type: "ARRAY", items: { type: "STRING" } },
            coachingCues: { type: "ARRAY", items: { type: "STRING" } }
          },
          required: ["week", "focus", "keyLearning", "suggestedDrills"]
        }
      },
      differentiation: {
        type: "OBJECT",
        properties: {
          support: { type: "STRING" },
          extension: { type: "STRING" }
        }
      },
      safetyGuidelines: { type: "ARRAY", items: { type: "STRING" } }
    },
    required: ["unitTitle", "overview", "learningObjectives", "weeklyBreakdown"]
  };

  const safeTopic = redactFreeTextPII(topic);
  const safeCurriculum = redactFreeTextPII(curriculum);
  const safeObjectives = redactFreeTextPII(learningObjectives || 'Standard grade-appropriate physical competence and cognitive understanding');
  const safeAssessments = redactFreeTextPII(assessmentStrategies || 'Formative observation, skill checks, and peer evaluations');
  const safeEquipment = redactFreeTextPII(availableEquipment || 'Standard school sports facilities and equipment');

  try {
    const response = await callAIBase({
      model: 'gemini-3.1-flash-lite',
      contents: `Generate a comprehensive Physical Education Unit Plan.
Topic/Unit: "${safeTopic}".
Grade/Level: "${grade}".
Number of Lessons: ${numberOfLessons}.
Lesson Duration: ${duration} minutes.
Curriculum Standards: "${safeCurriculum}".
User Objectives: "${safeObjectives}".
User Assessments: "${safeAssessments}".
Available Equipment: "${safeEquipment}".`,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `You are an expert Physical Education Curriculum Director specializing in Indian and international PE curricula (${safeCurriculum}, CBSE, ICSE, National Framework).
Generate a complete, highly practical, and syllabus-aligned Unit Plan.
Break the unit down into exactly ${numberOfLessons} progressive lessons, with clear skill progressions, coaching cues, starter warm-ups, core drills, cool-downs, differentiation, safety, and assessment checkpoints.
Output strictly valid JSON matching the schema.`,
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);

    const parsed = safeParseJson(response.text || response);
    if (parsed && parsed.unitTitle && Array.isArray(parsed.weeklyBreakdown) && parsed.weeklyBreakdown.length > 0) {
      return parsed;
    }
  } catch (err) {
    console.warn("AI unit plan failed, deploying comprehensive fallback:", err);
  }

  return buildUnitPlanFallback(topic, grade, numberOfLessons, duration, curriculum);
};

export const generateAIToolContent = async (toolId: string, params: any) => {
  const schema = {
    type: "OBJECT",
    properties: {
      title: { type: "STRING", description: "Title of the generated resource" },
      content: { type: "STRING", description: "Main content, explanation or description" },
      items: { 
        type: "ARRAY", 
        items: { type: "STRING" },
        description: "List of key points, drill steps, or specific items"
      },
      summary: { type: "STRING", description: "Brief summary or conclusion" }
    },
    required: ["title", "content"]
  };

  const toolPrompts: Record<string, string> = {
    'rubric-maker': 'You are a sports assessment specialist. Create an objective, 4-tier rubric (Beginning, Developing, Proficient, Mastery) with concrete criteria for technique, game sense, safety, and sportsmanship.',
    'worksheet-maker': 'You are an educational designer. Create an interactive student PE theory & practical reflection worksheet with concept summaries, fill-in-blanks, true/false, and practical questions.',
    'report-writer': 'You are a physical education department head. Write personalized, constructive, strengths-based PE report card comments covering psychomotor execution, fitness engagement, team cooperation, and targets for improvement.',
    'game-generator': 'You are a master PE game designer. Generate 5 engaging, high-activity, skill-focused physical education games with clear rules, setup diagrams descriptions, equipment, and modifications for all abilities.',
    'adapted-pe': 'You are an inclusive sports and adaptive PE specialist. Provide concrete adaptations using the TREE framework (Teaching, Rules, Equipment, Environment) for students with diverse abilities.',
    'differentiator': 'You are a pedagogical differentiator. Provide 3 tiers of differentiated sports activities (Must Do, Should Do, Could Do) to challenge all skill levels simultaneously.',
    'sports-science': 'You are a sports scientist. Connect the physical sport to scientific principles (biomechanics, heart rate dynamics, energy systems, or physiology) through an experiential student activity.',
    'ask-advisor': 'You are the SmartPE India Senior Educational Advisor. Provide authoritative, practical guidance tailored to Indian school environments, CBSE/ICSE mandates, and physical education best practices.',
    'lesson-observer': 'You are an instructional coach. Generate a structured PE lesson observation checklist with indicators for active learning time, safety, clear coaching cues, and positive climate.',
    'policy-writer': 'You are a school athletic administrator. Draft an official, comprehensive physical education departmental policy with safety protocols, weather/heat guidelines, attire, and emergency procedures.'
  };

  const selectedInstruction = toolPrompts[toolId] || "You are a PE Expert. Be decisive and do not ask for clarification. Generate high-quality, actionable content. Do not return empty fields.";

  const knownPerson = typeof params?.name === 'string' ? params.name : undefined;
  const sanitizedParams = sanitizePromptParams(params, knownPerson);

  try {
    const response = await callAIBase({
      model: 'gemini-3.1-flash-lite',
      contents: `PE Tool: ${toolId}. User Input Parameters: ${JSON.stringify(sanitizedParams)}. Generate an exhaustive, professional, and syllabus-aligned resource.`,
      config: { 
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `${selectedInstruction} Ensure the content is relevant to school physical education, actionable, and formatted cleanly into title, content, items array, and summary.`,
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);
    const parsed = safeParseJson(response.text || response);
    if (parsed && parsed.title && parsed.content) {
      return parsed;
    }
  } catch (err) {
    console.warn(`AI tool generation failed for ${toolId}, deploying dedicated fallback:`, err);
  }

  return buildAIToolContentFallback(toolId, params);
};

export const generateLessonDiagram = async (prompt: string, context: string = 'general', sport: string = '', topic: string = '', activity: string = '') => {
  try {
    return lessonDiagramDataUrl({
      prompt: redactFreeTextPII(prompt || ''),
      context,
      sport: redactFreeTextPII(sport || ''),
      topic: redactFreeTextPII(topic || ''),
      activity: redactFreeTextPII(activity || ''),
    });
  } catch (err) {
    console.error("Diagram generation error:", err);
  }
  return undefined;
};

export const generateSkillProgression = async (sport: string, skill: string) => {
  const schema = {
    type: "OBJECT",
    properties: {
      skillName: { type: "STRING" },
      level: { type: "STRING" },
      phases: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            phaseName: { type: "STRING" },
            drills: { type: "ARRAY", items: { type: "STRING" } },
            technicalFocus: { type: "STRING" },
            diagramPrompt: { type: "STRING" }
          },
          required: ["phaseName", "drills", "technicalFocus", "diagramPrompt"]
        }
      }
    },
    required: ["skillName", "phases"]
  };

  let fallbackReason: ContentFallbackReason | undefined;
  try {
    const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `Skill progression: ${redactFreeTextPII(sport)} - ${redactFreeTextPII(skill)}`,
      config: { 
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: "Be decisive and do not ask for clarification. Generate a detailed 3-4 phase skill progression. Ensure diagrams prompts are descriptive. Drills must be actionable.",
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);
    const parsed = safeParseJson(response.text || response);
    if (isUsableSkillProgression(parsed)) {
      return { ...parsed, source: 'ai' as const };
    }
    // Malformed/empty AI output: fall through to the labelled template
    // instead of returning an empty progression with no explanation.
    fallbackReason = 'malformed';
  } catch (err: any) {
    fallbackReason = classifyContentError(err);
    console.warn("Live AI skill progression unavailable, serving tailored fallback:", err?.message || err);
  }
  return {
    ...buildSkillProgressionFallback(sport, skill),
    source: 'template' as const,
    fallbackReason: fallbackReason ?? 'malformed',
  };
};

export type ComplianceInsightsResult = { text: string; source: 'ai' | 'template' };

export const getStateRegulationInsights = async (
  state: string,
  board: BoardType
): Promise<ComplianceInsightsResult> => {
  try {
    const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `PE regulation guidance for ${redactFreeTextPII(state)} ${board}: marks weightage, suggested PE hours, curriculum frameworks. HONESTY RULES: this is guidance only, not official advice. Do not invent circular numbers, dates, or notification references. Do not state daily periods or hours as mandatory/compulsory unless you are certain of the source; prefer wording like "the CBSE HPE framework recommends" or "many schools schedule". Tell the reader to verify with the latest board circular and school policy.`,
      config: { thinkingConfig: { thinkingLevel: "LOW" } }
    });
    if (response?.text && String(response.text).trim()) {
      return { text: String(response.text), source: 'ai' };
    }
  } catch (err: any) {
    console.warn("AI compliance lookup unavailable, serving template compliance guide:", err?.message || err);
  }
  return { text: buildStateComplianceFallback(state, board), source: 'template' };
};

/**
 * Fitness scoring is DETERMINISTIC (norm tables in utils/kheloScoring.ts).
 * AI never generates scores/percentiles and missing tests are never
 * estimated — they are reported as "Not tested". Same result online/offline.
 */
export const evaluateFitnessTests = async (
  age: string,
  gender: string,
  _category: string,
  testName: string,
  value: string
): Promise<FitnessAssessment> => scoreKheloBattery(age, gender, [{ name: testName, value }]);

export const evaluateKheloIndiaScores = async (
  age: string,
  gender: string,
  tests: { name: string; value: string }[]
): Promise<FitnessAssessment> => scoreKheloBattery(age, gender, tests);

export const generateTestPaper = async (
  grade: string,
  topic: string,
  testType: string,
  timeAllowed: string,
  maxMarks: number,
  language: Language
): Promise<TestPaper & ContentSourceInfo> => {
  const schema = {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      grade: { type: "STRING" },
      displayGrade: { type: "STRING" },
      subjectCode: { type: "STRING" },
      sessionLabel: { type: "STRING" },
      testType: { type: "STRING" },
      timeAllowed: { type: "STRING" },
      maxMarks: { type: "NUMBER" },
      generalInstructions: { type: "ARRAY", items: { type: "STRING" } },
      sections: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            sectionId: { type: "STRING" },
            heading: { type: "STRING" },
            questionRange: { type: "STRING" },
            instructions: { type: "STRING" },
            questions: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  questionNumber: { type: "NUMBER" },
                  question: { type: "STRING" },
                  marks: { type: "NUMBER" },
                  options: { type: "ARRAY", items: { type: "STRING" } },
                  answer: { type: "STRING" },
                  caseStudyText: { type: "STRING" },
                  internalChoice: { type: "STRING" },
                  figureLabel: { type: "STRING" },
                  visuallyImpairedAlternative: { type: "STRING" },
                  subQuestions: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        question: { type: "STRING" },
                        options: { type: "ARRAY", items: { type: "STRING" } },
                        answer: { type: "STRING" }
                      }
                    }
                  }
                },
                required: ["question", "marks"]
              }
            }
          },
          required: ["sectionId", "instructions", "questions"]
        }
      },
      markingScheme: {
        type: "OBJECT",
        properties: {
          header: { type: "STRING" },
          sections: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                sectionId: { type: "STRING" },
                items: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      qNo: { type: "STRING" },
                      answer: { type: "STRING" },
                      marks: { type: "STRING" }
                    },
                    required: ["qNo", "answer", "marks"]
                  }
                }
              },
              required: ["sectionId", "items"]
            }
          }
        },
        required: ["header", "sections"]
      }
    },
    required: ["title", "grade", "maxMarks", "sections", "generalInstructions", "markingScheme"]
  };

  const cleanGrade = String(grade || '12').replace(/\D/g, '') || '12';
  let fallbackReason: ContentFallbackReason | undefined;
  const isBoardPattern70 = Number(maxMarks) >= 50;
  const fallbackPaper = buildTestPaperFallback(grade, topic, testType, timeAllowed, maxMarks, language);

  // Count questions/answers silently filled from the template bank where
  // the AI output had gaps, so the label can disclose the mix honestly.
  let templateFillCount = 0;
  const normalizeGeneratedPaper = (candidate: any): TestPaper & ContentSourceInfo => {
    const rawSections: any[] = Array.isArray(candidate?.sections) ? candidate.sections : [];
    const expectedSectionDefs = isBoardPattern70
      ? [
          { key: 'A', minCount: 18, startQ: 1, marks: 1 },
          { key: 'B', minCount: 6, startQ: 19, marks: 2 },
          { key: 'C', minCount: 6, startQ: 25, marks: 3 },
          { key: 'D', minCount: 3, startQ: 31, marks: 4 },
          { key: 'E', minCount: 4, startQ: 34, marks: 5 }
        ]
      : [
          { key: 'A', minCount: 6, startQ: 1, marks: 1 },
          { key: 'B', minCount: 3, startQ: 7, marks: 2 },
          { key: 'C', minCount: 3, startQ: 10, marks: 3 },
          { key: 'D', minCount: 1, startQ: 13, marks: 4 },
          { key: 'E', minCount: 2, startQ: 14, marks: 5 }
        ];

    const mergedSections = fallbackPaper.sections.map((fbSec, idx) => {
      const def = expectedSectionDefs[idx];
      const matched =
        rawSections.find((rs) => {
          const sid = String(rs?.sectionId || '').toUpperCase();
          return sid === def.key || sid.includes(`SECTION ${def.key}`) || sid.endsWith(` ${def.key}`);
        }) || rawSections[idx];

      const rawQs: any[] = Array.isArray(matched?.questions) ? matched.questions : [];
      const filledQs = fbSec.questions.map((fbQ, qIdx) => {
        const aiQ = rawQs[qIdx];
        if (!aiQ || typeof aiQ.question !== 'string' || !aiQ.question.trim()) {
          templateFillCount += 1;
          return fbQ;
        }
        const normalizedSubQs =
          Array.isArray(aiQ.subQuestions) && aiQ.subQuestions.length > 0
            ? aiQ.subQuestions
            : fbQ.subQuestions;
        return {
          ...fbQ,
          ...aiQ,
          questionNumber: def.startQ + qIdx,
          marks: def.marks,
          ...(def.key === 'D' ? { subQuestions: normalizedSubQs } : {})
        };
      });

      return {
        sectionId: fbSec.sectionId,
        heading: fbSec.heading,
        questionRange: fbSec.questionRange,
        instructions: matched?.instructions && rawQs.length >= def.minCount ? matched.instructions : fbSec.instructions,
        questions: filledQs
      };
    });

    const aiMsSections: any[] = Array.isArray(candidate?.markingScheme?.sections)
      ? candidate.markingScheme.sections
      : [];
    const mergedMsSections = (fallbackPaper.markingScheme?.sections || []).map((fbMs, idx) => {
      const matchedMs = aiMsSections[idx];
      const rawItems: any[] = Array.isArray(matchedMs?.items) ? matchedMs.items : [];
      const items = fbMs.items.map((fbItem, itemIdx) => {
        const aiItem = rawItems.find((it) => String(it?.qNo || '').replace(/\D/g, '') === String(fbItem.qNo).replace(/\D/g, '')) || rawItems[itemIdx];
        if (!aiItem || !aiItem.answer || !String(aiItem.answer).trim()) {
          templateFillCount += 1;
          return fbItem;
        }
        return {
          qNo: fbItem.qNo,
          answer: String(aiItem.answer),
          marks: fbItem.marks
        };
      });
      return {
        sectionId: fbMs.sectionId,
        items
      };
    });

    return {
      source: 'ai',
      ...(templateFillCount > 0 ? { templateFillCount } : {}),
      title: candidate?.title || fallbackPaper.title,
      grade: `Class ${cleanGrade}`,
      displayGrade: `Class ${cleanGrade}`,
      subjectCode: '048',
      sessionLabel: 'Session 2026-27',
      testType: testType || fallbackPaper.testType,
      timeAllowed: isBoardPattern70 ? (timeAllowed || '3 Hours') : (timeAllowed || '1.5 Hours'),
      maxMarks: isBoardPattern70 ? 70 : 35,
      generalInstructions: fallbackPaper.generalInstructions,
      sections: mergedSections,
      markingScheme: {
        header: candidate?.markingScheme?.header || fallbackPaper.markingScheme?.header || 'CBSE Physical Education (048) Marking Scheme (2026-27)',
        sections: mergedMsSections
      }
    };
  };

  try {
    const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `Generate a CBSE Physical Education (Subject Code 048) Question Paper strictly aligned to CBSE Sample Question Paper 2026-27.
Grade: Class ${cleanGrade}, Selected Units & Context: ${topic},
Exam Type: ${testType}, Time Allowed: ${timeAllowed}, Maximum Marks: ${isBoardPattern70 ? 70 : 35},
Language: ${language}.`,
      config: {
        maxOutputTokens: isBoardPattern70 ? 16384 : 8192,
        systemInstruction: `You are an expert CBSE Physical Education (Subject Code 048) Board Examiner for Session 2026-27.
Be decisive and output strictly valid JSON matching the schema.
Follow the CBSE Class ${cleanGrade} Physical Education (048) Sample Question Paper 2026-27 blueprint EXACTLY.

CRITICAL SYLLABUS & DOMAIN RULES:
- Every question, MCQ, Assertion-Reason item, Match-the-Following table, Case Study, and Marking Scheme value point MUST come strictly from CBSE Class ${cleanGrade} Physical Education (Code 048) chapters: ${topic}.
- Distribute questions proportionally across ALL selected chapters.
- Case studies MUST depict authentic school/sports scenarios (knockout/league fixtures, Khelo India fitness assessment, sports injury PRICE management, biomechanics/levers/Newton's laws, posture deformities, yoga asanas, female athlete triad, sports nutrition, CWSN Paralympic/Deaflympic events).
- Set subjectCode="048" and sessionLabel="Session 2026-27".

${isBoardPattern70 ? `
STRICT CBSE SAMPLE QUESTION PAPER 2026-27 PATTERN (70 MARKS | 3 HOURS | 37 QUESTIONS | 5 SECTIONS):
generalInstructions MUST match these 6 CBSE rules:
1. The question paper consists of 5 sections and 37 questions.
2. Section A consists of questions 1–18 carrying 1 mark each and is multiple choice questions. All questions are compulsory.
3. Section B consists of questions 19–24 carrying 2 marks each and are very short answer types and should not exceed 60–90 words. Attempt any 5.
4. Section C consists of questions 25–30 carrying 3 marks each and are short answer types and should not exceed 100–150 words. Attempt any 5.
5. Section D consists of questions 31–33 carrying 4 marks each and are case studies. There is internal choice available.
6. Section E consists of questions 34–37 carrying 5 marks each and are long answer types and should not exceed 200–300 words. Attempt any 3.

EXACT SECTION BREAKDOWN (DO NOT TRUNCATE ANY QUESTION):
- Section A (sectionId: "Section A", Q1 to Q18 — EXACTLY 18 MCQs, 1 mark each, all compulsory):
  Include CBSE 2026-27 variety:
  * Conceptual & application MCQs with 4 options (A, B, C, D)
  * At least 2 Assertion (A) and Reason (R) questions using CBSE options:
    (A) Both (A) and (R) are true and (R) is the correct explanation of (A).
    (B) Both (A) and (R) are true, but (R) is not the correct explanation of (A).
    (C) (A) is true, but (R) is false.
    (D) (A) is false, but (R) is true.
  * At least 2 Match List-I with List-II questions
  * At least 1 Asana/Posture/Test identification question with 'visuallyImpairedAlternative' text for Visually Impaired Candidates
- Section B (sectionId: "Section B", Q19 to Q24 — EXACTLY 6 Very Short Answer questions, 2 marks each, "Attempt any 5 questions (60–90 words each)")
- Section C (sectionId: "Section C", Q25 to Q30 — EXACTLY 6 Short Answer questions, 3 marks each, "Attempt any 5 questions (100–150 words each)")
- Section D (sectionId: "Section D", Q31 to Q33 — EXACTLY 3 Case Study questions, 4 marks each):
  Each Case Study MUST provide 'caseStudyText' (rich sports scenario / data table / fixture), 'subQuestions' (EXACTLY 4 sub-questions of 1 mark each with 4 MCQ/short options, where sub-question 4 or the question includes an internal OR choice in 'internalChoice'), and 'visuallyImpairedAlternative' where visual/diagram/fixture reasoning appears.
- Section E (sectionId: "Section E", Q34 to Q37 — EXACTLY 4 Long Answer questions, 5 marks each, "Attempt any 3 questions (200–300 words each)").
` : `
STRICT MINI-CBSE PATTERN FOR 35 MARKS UNIT TEST (1.5 HOURS | 15 QUESTIONS | 5 SECTIONS):
- Section A (Q1 to Q6): 6 MCQs × 1 Mark = 6 Marks (All Compulsory; include 1 Assertion-Reason and 1 Match-the-Following).
- Section B (Q7 to Q9): 3 Very Short Answer × 2 Marks = 6 Marks (60–90 words each).
- Section C (Q10 to Q12): 3 Short Answer × 3 Marks = 9 Marks (100–150 words each).
- Section D (Q13): 1 Case Study × 4 Marks = 4 Marks (caseStudyText + 4 subQuestions of 1 mark each with OR internal choice).
- Section E (Q14 to Q15): 2 Long Answer × 5 Marks = 10 Marks (200–300 words each).
`}

MARKING SCHEME:
- Generate a complete 'markingScheme' covering ALL 37 questions (or ALL 15 questions for 35 marks) in order with concise CBSE value points and mark split (e.g., 1+1, 1+1+1, 2+3).
`,
        responseMimeType: "application/json",
        responseSchema: schema
              }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);
    const parsed = safeParseJson(response.text || response);
    if (parsed && Array.isArray(parsed.sections) && parsed.sections.length > 0) {
      return normalizeGeneratedPaper(parsed);
    }
    fallbackReason = 'malformed';
  } catch (err) {
    fallbackReason = classifyContentError(err);
    console.warn("AI test paper generation unavailable, serving CBSE 2026-27 pattern paper:", err);
  }

  // Template-bank paper — labelled template with the true reason.
  return { ...fallbackPaper, source: 'template', fallbackReason: fallbackReason ?? 'malformed' };
};

export const explainBiomechanics = async (
  sport: string,
  concept: string,
  language: Language
): Promise<BiomechanicsConcept> => {
  const schema = {
    type: "OBJECT",
    properties: {
      concept: { type: "STRING" },
      sportApplication: { type: "STRING" },
      explanation: { type: "STRING" },
      analogy: { type: "STRING" },
      diagramPrompt: { type: "STRING" }
    },
    required: ["concept", "explanation", "analogy", "diagramPrompt"]
  };

  const safeSport = redactFreeTextPII(sport);
  const safeConcept = redactFreeTextPII(concept);

  try {
    const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `Explain biomechanics concept '${safeConcept}' in '${safeSport}'. Language: ${language}.`,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `Output JSON. Be decisive and do not ask for clarification. Explanation must be simple for school students. Include a visual analogy description. Language: ${language}.`,
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);
    const parsed = safeParseJson(response.text || response);
    if (parsed && parsed.concept && parsed.explanation) {
      return parsed;
    }
  } catch (err: any) {
    console.warn("Live AI biomechanics explanation unavailable, serving structured fallback:", err?.message || err);
  }
  return buildBiomechanicsFallback(sport, concept, language);
};

export const getSportsRule = async (sport: string, query: string, language: Language) => {
  try {
    const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `Rule Check: ${redactFreeTextPII(sport)}. Question: ${redactFreeTextPII(query)}. Language: ${language}`,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `You are an expert official for global and Indian Sports (Kabaddi, Kho-Kho, Cricket, Football, Basketball, Tennis, Badminton, Athletics, Hockey, etc.). Be decisive and do not ask for clarification. Provide specific rule numbers if possible. Keep it concise. Language: ${language}.`,
      }
    });
    if (response?.text && String(response.text).trim()) {
      return String(response.text);
    }
  } catch (err: any) {
    console.warn("Live AI sports rule lookup unavailable, serving standard reference guide:", err?.message || err);
  }
  return buildSportsRuleFallback(sport, query);
};

export type ParentLetterResult = { text: string } & ContentSourceInfo;

export const generateParentLetterWithSource = async (
  studentName: string,
  teacherName: string,
  purpose: string,
  details: string,
  language: Language
): Promise<ParentLetterResult> => {
  // Redact personal identifiers from free-text purpose/details before AI draft generation;
  // placeholders are populated locally on the device (regex redaction reduces PII exposure
  // but does not guarantee formal anonymisation).
  let fallbackReason: ContentFallbackReason | undefined;
  const safePurpose = redactFreeTextPII(purpose, studentName) || 'Physical Education Progress Update';
  const safeDetails = redactFreeTextPII(details, studentName) || 'Regular semester PE and fitness evaluation';

  try {
    const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `Generate a professional parent letter template. 
      Purpose: ${safePurpose}, 
      Context: ${safeDetails}, 
      Language: ${language}.`,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `You are a professional Physical Education Teacher and School Administrator. 
        Write a formal, polite, and professional letter to a parent. 
        The letter should follow a standard school communication format:
        - Date
        - Salutation (Dear Parent/Guardian of {{STUDENT_NAME}})
        - Clear subject line
        - Body text clearly explaining the purpose: ${safePurpose}
        - Include specific details if provided: ${safeDetails}
        - Professional closing (Sincerely, {{TEACHER_NAME}})
        Language: ${language}. 
        Ensure the tone is supportive and professional.
        Use exactly {{STUDENT_NAME}} for the student name placeholder and {{TEACHER_NAME}} for the teacher name placeholder.`,
      }
    });

    const rawText = (response?.text || '').trim();
    if (rawText) {
      // Fill in the actual names locally on the device without sending student identifiers in template fields
      return {
        source: 'ai',
        text: rawText
          .replace(/\{\{STUDENT_NAME\}\}/g, studentName || 'Student')
          .replace(/\{\{TEACHER_NAME\}\}/g, teacherName || 'Physical Education Teacher')
          .replace(/\[Student Name\]/gi, studentName || 'Student')
          .replace(/\[Teacher Name\]/gi, teacherName || 'Physical Education Teacher'),
      };
    }
    fallbackReason = 'malformed';
  } catch (err: any) {
    fallbackReason = classifyContentError(err);
    console.warn("Live AI parent letter draft unavailable, using formatted school letter template:", err?.message || err);
  }
  // Template letter — labelled template with the true reason.
  return {
    source: 'template',
    fallbackReason: fallbackReason ?? 'malformed',
    text: buildParentLetterFallback(studentName, teacherName, safePurpose, safeDetails),
  };
};

/** Back-compat string-only wrapper; prefer generateParentLetterWithSource
 *  so the letter can be labelled AI vs template honestly. */
export const generateParentLetter = async (
  studentName: string,
  teacherName: string,
  purpose: string,
  details: string,
  language: Language
): Promise<string> => {
  const result = await generateParentLetterWithSource(studentName, teacherName, purpose, details, language);
  return result.text;
};

export interface WeeklyAcademicPlanRow {
  subject: string;
  concept: string;
  learningObjective: string;
  studentPrep: string;
  homework: string;
  deadline: string;
  test: string;
  additionalRemarks: string;
}

export interface WeeklyAcademicPlan {
  classLabel: string;
  section: string;
  weekNo: string;
  weekOf: string;
  rows: WeeklyAcademicPlanRow[];
}

export const generateWeeklyAcademicPlan = async (
  classLabel: string,
  section: string,
  weekNo: string,
  weekOf: string,
  topic: string,
  language: Language = 'English'
): Promise<WeeklyAcademicPlan> => {
  const schema = {
    type: "OBJECT",
    properties: {
      classLabel: { type: "STRING" },
      section: { type: "STRING" },
      weekNo: { type: "STRING" },
      weekOf: { type: "STRING" },
      rows: {
        type: "ARRAY",
        items: {
          type: "OBJECT",
          properties: {
            subject: { type: "STRING", description: "Subject name (e.g. Physical Education)" },
            concept: { type: "STRING", description: "Split of concept, skill or topic being covered (e.g., Basketball Dribbling: Fingertip posturing, Lower-body stance)" },
            learningObjective: { type: "STRING", description: "Learning target / objective" },
            studentPrep: { type: "STRING", description: "Student preparation / participation before the class (if any)" },
            homework: { type: "STRING", description: "Homework assignment for practice" },
            deadline: { type: "STRING", description: "Deadline for homework/submission" },
            test: { type: "STRING", description: "Weekly test or assessment criteria for this skill" },
            additionalRemarks: { type: "STRING", description: "Safety checklist, equipment rules or remarks" }
          },
          required: ["subject", "concept", "learningObjective", "studentPrep", "homework", "deadline", "test", "additionalRemarks"]
        }
      }
    },
    required: ["classLabel", "section", "weekNo", "weekOf", "rows"]
  };

  const safeTopic = redactFreeTextPII(topic);
  const safeClassLabel = redactFreeTextPII(classLabel);
  const safeWeekNo = redactFreeTextPII(weekNo);
  const safeWeekOf = redactFreeTextPII(weekOf);

  try {
    const response = await callAIBase({
      model: 'gemini-4-hydrogen',
      contents: `Generate a Weekly Academic Planner for class ${safeClassLabel}, week number ${safeWeekNo}, week range ${safeWeekOf} on the topic of "${safeTopic}". Split the physical education or sport skill of "${safeTopic}" into 3 to 4 sequential weekly sessions or sub-concepts. Language: ${language}.`,
      config: {
        thinkingConfig: { thinkingLevel: "LOW" },
        systemInstruction: `You are a curriculum director and Physical Education expert in an elite school. Your task is to generate a comprehensive, highly specific, and beautifully structured Weekly Academic Planner that splits the requested sport skill/topic into 3 to 4 sequential, actionable sessions (lessons/classes) during that week.
Columns required for each session:
- subject: e.g. "Physical Education"
- concept: E.g., for basketball, split it into specific aspects like "Dribbling Stance & Fingertip Control", "Low and High Dribbles", or "In-motion Dribble Sprints"
- learningObjective: Concise learning target
- studentPrep: Preparation before the class (e.g., watch a video, perform light dynamic stretches, read basic rules)
- homework: Practice exercises at home
- deadline: homework submission date or next class
- test: micro assessment (e.g., complete 30 dribbles without look, timed 20-meter ball-control sprint)
- additionalRemarks: e.g., proper attire mandatory, stay hydrated, use standard court safety spaces
Make sure descriptions are realistic, detailed, and professional. Language: ${language}.`,
        responseMimeType: "application/json",
        responseSchema: schema,
        maxOutputTokens: 8192
      }
      // No client retries: server already bounds model fallback
      // inside a 50s deadline; retrying repeats the whole sweep and
      // guarantees a template fallback on slow generations.
    }, 0, 65000);

    const parsed = safeParseJson(response.text || response);
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
      return {
        ...parsed,
        section: section || parsed.section || ''
      };
    }
  } catch (err: any) {
    console.warn("Live AI weekly plan unavailable, serving tailored weekly template:", err?.message || err);
  }
  return buildWeeklyAcademicPlanFallback(classLabel, section, weekNo, weekOf, topic);
};

