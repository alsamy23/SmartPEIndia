import { PhysicalDevelopmentProfile, ParentReportSummary } from '../types.ts';
import { callAIBase } from './geminiService.ts';
import { redactFreeTextPII } from '../utils/privacyRedaction.ts';

function toGradeBand(grade?: string): string {
  const raw = String(grade || '').trim();
  const numMatch = raw.match(/\d+/);
  const num = numMatch ? Number(numMatch[0]) : NaN;
  if (num >= 1 && num <= 3) return 'Primary (Grades 1-3)';
  if (num >= 4 && num <= 5) return 'Preparatory (Grades 4-5)';
  if (num >= 6 && num <= 8) return 'Middle (Grades 6-8)';
  if (num >= 9 && num <= 10) return 'Secondary (Grades 9-10)';
  if (num >= 11 && num <= 12) return 'Senior Secondary (Grades 11-12)';
  return 'School Physical Education';
}

function toAgeBand(age?: number): string {
  const n = Number(age);
  if (!Number.isFinite(n) || n <= 0) return 'School Age';
  if (n <= 8) return '5-8 years';
  if (n <= 11) return '9-11 years';
  if (n <= 14) return '12-14 years';
  return '15-18 years';
}

/**
 * AI-assisted interpretation of the deterministic Physical Development Profile.
 * Strictly operates on the already calculated numbers without modifying raw evidence or diagnosing conditions.
 */
export async function generatePhysicalDevelopmentInsights(
  profile: PhysicalDevelopmentProfile
): Promise<ParentReportSummary> {
  const gradeBand = toGradeBand(profile.grade);
  const ageBand = toAgeBand(profile.age);

  const domainSummaries = Object.entries(profile.domains)
    .map(([_, d]) => `${redactFreeTextPII(d.domainName)}: ${d.scorePercent}% (${redactFreeTextPII(d.level)}, ${d.testsCount} tests, trend: ${redactFreeTextPII(String(d.latestTrend))})`)
    .join('\n');

  const bmiBandText = profile.currentBMI
    ? `BMI Category: ${redactFreeTextPII(profile.currentBMI.statusLabel)}`
    : 'BMI Category: Not recorded';

  const safeFocusDomain = redactFreeTextPII(profile.developmentFocus?.domainName || 'General Agility') || 'General Agility';
  const safeFocusComponent = redactFreeTextPII(profile.developmentFocus?.component || 'Coordination') || 'Coordination';
  const safeFocusGoal = redactFreeTextPII(profile.developmentFocus?.suggestedGoal || 'Improve fundamental movement consistency') || 'Improve fundamental movement consistency';

  const prompt = `You are a physical education curriculum specialist assisting a PE teacher.
Based STRICTLY on the minimized Physical Development Profile metrics provided below for a student, generate a supportive, actionable, parent-friendly summary.

STUDENT PROFILE (Minimized Metrics — Direct Identifiers & Exact Quasi-Identifiers Excluded; Not Guaranteed Formally Anonymous):
- Developmental Stage: ${gradeBand}
- Gender: ${redactFreeTextPII(profile.gender)}
- Age Band: ${ageBand}
- Current Term: ${redactFreeTextPII(profile.currentTerm)}
- Overall Development Level: ${redactFreeTextPII(profile.overallLevel)}
- ${bmiBandText}

6 DEVELOPMENT DOMAINS EVIDENCE:
${domainSummaries}

IDENTIFIED DEVELOPMENT FOCUS:
- Area: ${safeFocusDomain} (${safeFocusComponent})
- Suggested Goal: ${safeFocusGoal}

RULES:
1. NEVER invent test numbers or modify raw evidence.
2. NEVER use medical diagnosis labels, cardiovascular risk claims, or pathologize body stature. Treat BMI neutrally as a physical development tracking category.
3. Keep the tone warm, constructive, and oriented around growth, effort, and enjoyment of physical play.
4. Output strict JSON conforming to this format:

{
  "whatIsGoingWell": [
    "2-3 positive, evidence-based bullet points highlighting the student's strongest domains and efforts"
  ],
  "progressThisTerm": [
    "2 bullet points describing actual growth and improvements from baseline"
  ],
  "developmentFocus": "1-2 sentence description of the focus area",
  "currentGoal": "1 clear, motivating goal for next term",
  "howFamilyCanSupport": [
    "3 fun, age-appropriate physical activities the family can do at home or park without specialized equipment"
  ],
  "teacherNotes": "A brief 2-sentence encouraging pedagogical summary from the PE department"
}`;

  try {
    const aiResponse = await callAIBase({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    }, 1);

    const cleanedText = String(aiResponse?.text || '{}')
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();
    const parsed = JSON.parse(cleanedText || "{}");
    return {
      whatIsGoingWell: parsed.whatIsGoingWell || [
        `Demonstrates enthusiastic engagement in ${gradeBand} PE sessions.`,
        `Shows consistent physical development across fundamental movement drills.`
      ],
      progressThisTerm: parsed.progressThisTerm || [
        `Established baseline and showed positive effort across class activities.`,
        `Maintained steady participation in structured fitness and sport stations.`
      ],
      developmentFocus: parsed.developmentFocus || (profile.developmentFocus?.suggestedGoal || 'Focusing on movement agility and stamina.'),
      currentGoal: parsed.currentGoal || (profile.developmentFocus?.suggestedGoal || 'Continue building coordination and confidence in group games.'),
      howFamilyCanSupport: parsed.howFamilyCanSupport || [
        'Engage in 20 minutes of outdoor play, frisbee, or tag on weekends.',
        'Encourage daily hydration and regular walking or cycling together.',
        'Practice gentle skipping rope and balance games at home.'
      ],
      teacherNotes: parsed.teacherNotes || 'Great effort and steady physical development this term. Keep up the active enthusiasm!'
    };
  } catch (err) {
    console.warn("AI interpretation fallback:", err);
    // Deterministic fallback summary if AI is offline
    return {
      whatIsGoingWell: [
        `Solid performance in ${profile.overallLevel} physical development band.`,
        `Consistent active participation across school physical education activities.`
      ],
      progressThisTerm: [
        `Demonstrated positive effort in term assessments.`,
        `Good adherence to PE class drills and warm-up routines.`
      ],
      developmentFocus: profile.developmentFocus?.suggestedGoal || 'Continuing to refine movement skills and balance control.',
      currentGoal: profile.developmentFocus?.suggestedGoal || 'Build stamina and smooth agility in game situations.',
      howFamilyCanSupport: [
        'Enjoy 20-30 minutes of active family recreational play on weekends.',
        'Encourage regular outdoor active games like cycling, badminton, or jogging.',
        'Support healthy sleep and hydration routines after physical activity.'
      ],
      teacherNotes: 'Steady positive development throughout this academic cycle. Looking forward to continued growth!'
    };
  }
}
