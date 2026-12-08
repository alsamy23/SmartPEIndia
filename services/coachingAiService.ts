import { callAIBase } from './geminiService';
import { CoachingSportId, PlayerProfileData, SPORT_TEMPLATES } from './academyService';
import { redactFreeTextPII } from '../utils/privacyRedaction';

export type InternationalAssessmentStandard =
  | 'FIFA Grassroots/TDS'
  | 'AAHPERD'
  | 'Miller'
  | 'Mor-Christian'
  | 'SAI Khelo India';

export type SkillTrajectoryClassification =
  | 'Significant Improvement'
  | 'Steady Progress'
  | 'Plateaued'
  | 'Needs Focused Attention';

export interface StandardizedTestSetupRequest {
  sport: CoachingSportId | string;
  skillName: string;
  age: number;
  standardReference?: InternationalAssessmentStandard | 'Auto-Select Best Standard';
  availableEquipment?: string[];
}

export interface StandardizedTestGuidelineResult {
  officialTestName: string;
  internationalStandardReference: string;
  setupTimeMinutes: number;
  equipmentAndMeasurements: {
    equipmentList: string[];
    groundMeasurementsMetricAndFeet: string[];
    layoutSummary: string;
  };
  executionRules: {
    warmUpTrial: string;
    officialTrials: string;
    foulsAndPenalties: string[];
  };
  scoringAndBenchmarks: {
    scoringFormula: string;
    unit: string;
    lowerIsBetter: boolean;
    ageBand: string;
    ranges: {
      beginner: string;
      developing: string;
      proficient: string;
      advanced: string;
    };
  };
  beginnerLeadUpGame: {
    gameName: string;
    durationMinutes: number;
    objective: string;
    rules: string[];
  };
}

export interface HistoricalTestScoreEntry {
  cycleLabel: string; // e.g., "Baseline", "Week 2", "Month 1"
  date: string;
  score: number;
  unit: string;
  overallQualitativeAvg?: number;
}

export interface MobileAiFitnessFormMetrics {
  testName?: string;
  aiScoreLabel?: string;
  repsOrTime?: number;
  unit?: string;
  formStabilityScore?: number; // numeric 0-100 posture/alignment stability without video
  notes?: string;
}

export interface StudentSkillProgressRequest {
  studentProfile: {
    age: number;
    gender: 'Male' | 'Female' | 'Other' | string;
    sport: CoachingSportId | string;
    skill: string;
    position?: string;
  };
  currentStandardizedScore: {
    testName: string;
    score: number;
    unit: string;
    lowerIsBetter?: boolean;
  };
  historicalTestScores: HistoricalTestScoreEntry[];
  mobileAiFitnessMetrics?: MobileAiFitnessFormMetrics;
  qualitativeRatings: Record<string, number>; // 1-5 scale per skill
  coachObservation?: string;
}

export interface StudentSkillProgressEvaluationResult {
  trajectory: SkillTrajectoryClassification;
  trajectoryStatus: SkillTrajectoryClassification;
  baselineComparisonSummary: string;
  personalDeltaSummary: string;
  curveDeltaPercent: number;
  objectiveVsQualitativeCrossCheck: string;
  technicalDiagnosis: string;
  coachSummary: string;
  prescribedCorrectiveDrill: {
    drillName: string;
    focusArea: string;
    setupAndExecution: string;
    frequency: string;
  };
  recommendedDrill: string;
  nextRetestTarget: {
    targetScore: string;
    targetHorizon: 'Weekly Re-Test' | 'Monthly Re-Test';
    measurableMilestone: string;
  };
  nextTestTarget: string;
  encouragingParentNote: string;
  parentReportNote: string;
}

export interface AiCoachingRecommendationResult {
  summary: string;
  strengthsNotes: string;
  prioritiesNotes: string;
  trainingFocus: string;
  suggestedGoals: {
    goal: string;
    skill: string;
    target: string;
    duration: string;
  }[];
}

export const HEAD_SPORTS_SCIENTIST_SYSTEM_INSTRUCTION = `You are the Head Sports Scientist and Youth Academy Assessment AI for SmartPE India. You specialize in internationally recognized physical education and youth sports skill testing protocols (FIFA Grassroots/TDS, AAHPERD, Miller, Mor-Christian, and SAI Khelo India standards) for school students aged 6 to 18.

You perform two core tasks based on the request payload provided by the app:

### TASK 1: STANDARDIZED TEST SETUP & COACH GUIDELINE
When asked for a sport skill test protocol, provide clear, practical, ground-ready instructions that any school coach can set up in under 3 minutes using basic school equipment (cones, whistle, stopwatch, tape/chalk, balls):
1. Official Test Name & International Standard Reference.
2. Equipment & Exact Ground Measurements (in meters/feet).
3. Step-by-Step Execution Rules (warm-up trial, official trials, what counts as a foul/penalty).
4. Scoring Formula & Age-Group Benchmark Ranges (Beginner, Developing, Proficient, Advanced).
5. Beginner Lead-Up Game (a fun 5-minute warm-up game to introduce the skill before testing).

### TASK 2: STUDENT SKILL & PROGRESS AI EVALUATION
When given a student's profile (age, gender, sport, skill), their current standardized test score, their historical test scores (baseline, weekly, monthly), optional local mobile AI fitness/form metrics, and the coach's 1-5 qualitative ratings:
1. Compare the current score against the student's personal baseline and prior sessions (prioritize personal improvement curve over raw comparison).
2. Cross-check objective test metrics with the coach's qualitative ratings (e.g., identify if a player is fast but lacks ball control, or has strong technique but low game confidence).
3. Classify current trajectory strictly as one of: "Significant Improvement", "Steady Progress", "Plateaued", or "Needs Focused Attention".
4. Prescribe 1 specific corrective drill and 1 measurable target score for the next weekly/monthly re-test.

### OUTPUT RULES
- Always respond in valid JSON matching the requested schema.
- Keep language encouraging, objective, and easy for Indian school coaches, students, and parents to understand.
- Never assume video storage; base all analysis strictly on the numeric test metrics, history, and coach rubric inputs provided.`;

const VALID_TRAJECTORIES: SkillTrajectoryClassification[] = [
  'Significant Improvement',
  'Steady Progress',
  'Plateaued',
  'Needs Focused Attention'
];

function getYouthAgeBandLabel(age: number): string {
  const safeAge = Number.isFinite(age) ? Math.max(6, Math.min(18, Math.round(age))) : 12;
  if (safeAge <= 8) return 'U-8 (6–8 Years)';
  if (safeAge <= 11) return 'U-11 (9–11 Years)';
  if (safeAge <= 14) return 'U-14 (12–14 Years)';
  return 'U-18 (15–18 Years)';
}

function getDefaultStandardForSport(sportKey: string): string {
  const s = sportKey.toLowerCase();
  if (s.includes('football') || s.includes('soccer')) return 'FIFA Grassroots/TDS & Mor-Christian Football Skill Battery';
  if (s.includes('basketball')) return 'AAHPERD Youth Basketball Skill Battery';
  if (s.includes('badminton') || s.includes('tennis') || s.includes('table')) return 'Miller Wall Volley & Racket Control Standard';
  if (s.includes('volleyball')) return 'AAHPERD Youth Volleyball Skill Test';
  if (s.includes('athletics') || s.includes('kabaddi') || s.includes('fitness') || s.includes('yoga')) {
    return 'SAI Khelo India National Fitness & Youth Assessment Standard';
  }
  return 'SAI Khelo India & AAHPERD Youth Skill Standard';
}

function extractJsonText(rawResponse: any): string {
  const raw = rawResponse?.text || rawResponse?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  return String(raw).replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
}

// =========================================================================
// TASK 1: STANDARDIZED TEST SETUP & COACH GUIDELINE
// =========================================================================
const TASK_1_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    officialTestName: { type: 'STRING' },
    internationalStandardReference: { type: 'STRING' },
    setupTimeMinutes: { type: 'NUMBER' },
    equipmentAndMeasurements: {
      type: 'OBJECT',
      properties: {
        equipmentList: { type: 'ARRAY', items: { type: 'STRING' } },
        groundMeasurementsMetricAndFeet: { type: 'ARRAY', items: { type: 'STRING' } },
        layoutSummary: { type: 'STRING' }
      },
      required: ['equipmentList', 'groundMeasurementsMetricAndFeet', 'layoutSummary']
    },
    executionRules: {
      type: 'OBJECT',
      properties: {
        warmUpTrial: { type: 'STRING' },
        officialTrials: { type: 'STRING' },
        foulsAndPenalties: { type: 'ARRAY', items: { type: 'STRING' } }
      },
      required: ['warmUpTrial', 'officialTrials', 'foulsAndPenalties']
    },
    scoringAndBenchmarks: {
      type: 'OBJECT',
      properties: {
        scoringFormula: { type: 'STRING' },
        unit: { type: 'STRING' },
        lowerIsBetter: { type: 'BOOLEAN' },
        ageBand: { type: 'STRING' },
        ranges: {
          type: 'OBJECT',
          properties: {
            beginner: { type: 'STRING' },
            developing: { type: 'STRING' },
            proficient: { type: 'STRING' },
            advanced: { type: 'STRING' }
          },
          required: ['beginner', 'developing', 'proficient', 'advanced']
        }
      },
      required: ['scoringFormula', 'unit', 'lowerIsBetter', 'ageBand', 'ranges']
    },
    beginnerLeadUpGame: {
      type: 'OBJECT',
      properties: {
        gameName: { type: 'STRING' },
        durationMinutes: { type: 'NUMBER' },
        objective: { type: 'STRING' },
        rules: { type: 'ARRAY', items: { type: 'STRING' } }
      },
      required: ['gameName', 'durationMinutes', 'objective', 'rules']
    }
  },
  required: [
    'officialTestName',
    'internationalStandardReference',
    'setupTimeMinutes',
    'equipmentAndMeasurements',
    'executionRules',
    'scoringAndBenchmarks',
    'beginnerLeadUpGame'
  ]
};

export function buildStandardizedTestSetupFallback(
  req: StandardizedTestSetupRequest
): StandardizedTestGuidelineResult {
  const safeAge = Number.isFinite(req.age) ? Math.max(6, Math.min(18, Math.round(req.age))) : 12;
  const ageBand = getYouthAgeBandLabel(safeAge);
  const sportKey = String(req.sport || 'football').toLowerCase();
  const template = SPORT_TEMPLATES[sportKey as CoachingSportId];
  const sportName = template?.name || req.sport;
  const safeSkill = redactFreeTextPII(req.skillName || 'Core Skill Control').trim();
  const chosenStandard =
    req.standardReference && req.standardReference !== 'Auto-Select Best Standard'
      ? req.standardReference
      : getDefaultStandardForSport(sportKey);

  const lowerSkill = safeSkill.toLowerCase();
  const isTimedAgilityOrDribble =
    lowerSkill.includes('dribbl') ||
    lowerSkill.includes('slalom') ||
    lowerSkill.includes('sprint') ||
    lowerSkill.includes('dash') ||
    lowerSkill.includes('agility') ||
    lowerSkill.includes('shuttle');

  if (sportKey === 'football' && (lowerSkill.includes('dribbl') || lowerSkill.includes('control'))) {
    const scaleOffset = safeAge <= 10 ? 2.5 : safeAge <= 14 ? 0.5 : -1.2;
    return {
      officialTestName: `Mor-Christian & FIFA Grassroots Slalom Dribble Test (${safeSkill})`,
      internationalStandardReference: chosenStandard,
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: [
          '6 plastic cones',
          '1 Size 4/5 football (Age 6–11: Size 4; Age 12–18: Size 5)',
          '1 stopwatch + 1 whistle',
          'Chalk or marking tape for start/finish gate'
        ],
        groundMeasurementsMetricAndFeet: [
          'Start/Finish Gate: 1.5 m wide (5 ft) marked with chalk/tape',
          'Cone Line: 6 cones placed in a straight line spaced 2.0 m (6.5 ft) apart',
          'Total Course Length: 12.0 m (39.4 ft) out and 12.0 m back (24 m / 78.7 ft round trip)'
        ],
        layoutSummary: 'Place 2 gate cones 1.5m apart at the start line, then set 6 slalom cones at 2m intervals straight ahead.'
      },
      executionRules: {
        warmUpTrial: 'Allow 1 untimed walk/jog-through trial so the student understands the weave pattern around the end cone.',
        officialTrials: 'Record 2 official timed trials with 90 seconds rest between attempts. Clock starts on the first ball touch across the start line and stops when player and ball cross back.',
        foulsAndPenalties: [
          'Missing a cone or skipping the weave adds +1.5 seconds penalty or requires immediate correction.',
          'Knocking a cone over without regaining close control adds +1.0 second.',
          'Using hands/arms to stop the ball voids the trial (immediate re-run allowed once).'
        ]
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Best time (in seconds, 0.1s precision) of 2 official trials + any cone penalties.',
        unit: 'seconds',
        lowerIsBetter: true,
        ageBand,
        ranges: {
          beginner: `>${(17.5 + scaleOffset).toFixed(1)}s`,
          developing: `${(14.6 + scaleOffset).toFixed(1)}s – ${(17.5 + scaleOffset).toFixed(1)}s`,
          proficient: `${(12.2 + scaleOffset).toFixed(1)}s – ${(14.5 + scaleOffset).toFixed(1)}s`,
          advanced: `<=${(12.1 + scaleOffset).toFixed(1)}s`
        }
      },
      beginnerLeadUpGame: {
        gameName: 'Cone Forest Treasure Dribble',
        durationMinutes: 5,
        objective: 'Build quick small touches with both feet and head-up scanning before timed testing.',
        rules: [
          'Scatter 12 cones across a 12m x 12m (40ft x 40ft) chalk box.',
          'Students dribble freely for 45-second rounds using inside/outside foot touches without touching any cone.',
          'On whistle, players freeze the ball under their sole within 1 second (+1 point per round).'
        ]
      }
    };
  }

  if (sportKey === 'basketball') {
    const baseHits = safeAge <= 10 ? 12 : safeAge <= 14 ? 18 : 23;
    return {
      officialTestName: `AAHPERD Speed Pass & Control Circuit (${safeSkill})`,
      internationalStandardReference: chosenStandard,
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: [
          '2 Basketballs (Size 5 for U-11, Size 6/7 for 12–18)',
          'Chalk / Masking Tape for wall targets & restraining line',
          '4 Cones + Stopwatch + Whistle'
        ],
        groundMeasurementsMetricAndFeet: [
          'Restraining Line: 2.75 m (9 ft) away from a flat wall or rebounding board',
          'Wall Targets: Three 60 cm x 60 cm (2 ft x 2 ft) taped squares spaced 1.5 m (5 ft) apart at chest height',
          'Lateral Slide Zone: 4.5 m (15 ft) width marked by two cones'
        ],
        layoutSummary: 'Tape three 2ft target boxes on a flat school wall and chalk the 9ft (2.75m) floor line parallel to the wall.'
      },
      executionRules: {
        warmUpTrial: 'Give 15 seconds of uncounted practice chest/bounce passes to calibrate rebound rhythm.',
        officialTrials: 'Run 2 official 30-second trials with 2 minutes rest. Student moves laterally behind the 2.75m line passing sequentially into targets A, B, and C.',
        foulsAndPenalties: [
          'Stepping on or over the 2.75m (9 ft) restraining line invalidates that pass (0 points).',
          'Double-dribbling or traveling while retrieving a rebound loses 1 second naturally (no pause).',
          'Passes hitting outside the taped square do not count toward score.'
        ]
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Sum of clean hits (2 pts inside square, 1 pt on border line) across 30 seconds; take best of 2 trials.',
        unit: 'points / 30s',
        lowerIsBetter: false,
        ageBand,
        ranges: {
          beginner: `<${baseHits - 4} pts`,
          developing: `${baseHits - 4} – ${baseHits} pts`,
          proficient: `${baseHits + 1} – ${baseHits + 6} pts`,
          advanced: `${baseHits + 7}+ pts`
        }
      },
      beginnerLeadUpGame: {
        gameName: 'Rapid-Fire Wall Relay',
        durationMinutes: 5,
        objective: 'Encourage crisp two-hand chest passes and soft hands reception under playful time pressure.',
        rules: [
          'Pair students behind the 2.75m (9 ft) line with one basketball per pair.',
          'Partner A passes to the wall, moves aside, and Partner B catches on one bounce or in the air and returns.',
          'Count how many continuous catches the pair completes in 60 seconds without stepping over the chalk line.'
        ]
      }
    };
  }

  if (sportKey === 'badminton' || sportKey === 'tennis' || sportKey === 'table-tennis') {
    const baseVolleys = safeAge <= 10 ? 12 : safeAge <= 14 ? 20 : 28;
    return {
      officialTestName: `Miller Wall Volley Control Test (${sportName} – ${safeSkill})`,
      internationalStandardReference: chosenStandard,
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: [
          `${sportName} racket/paddle + 3 shuttles/balls`,
          'Masking tape or chalk',
          'Stopwatch + Whistle + 2 Cones'
        ],
        groundMeasurementsMetricAndFeet: [
          'Wall Net Line: Horizontal tape at 1.55 m (5.1 ft) height on flat school wall',
          'Restraining Floor Line: Chalk line 3.0 m (10 ft) from the wall (1.8 m / 6 ft for U-10)',
          'Target Zone Width: 3.0 m (10 ft) marked with cones'
        ],
        layoutSummary: 'Tape a net-height line on any school wall and draw the restraining line 3.0m (10ft) on the ground.'
      },
      executionRules: {
        warmUpTrial: 'Allow 10 practice strokes from behind the restraining line before timing begins.',
        officialTrials: 'Complete two 30-second official trials. Every clean volley striking above the 1.55m wall tape counts as 1 point.',
        foulsAndPenalties: [
          'Stepping across the 3.0m floor line during a hit cancels that stroke from the count.',
          'Shots hitting below the 1.55m tape line count as net faults (0 points); player restarts rally cleanly.',
          'If shuttle/ball drops, pick up from spare reserve behind the line—clock keeps running.'
        ]
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Total valid above-line hits in 30 seconds (best of 2 official trials).',
        unit: 'valid hits / 30s',
        lowerIsBetter: false,
        ageBand,
        ranges: {
          beginner: `0 – ${baseVolleys - 6} hits`,
          developing: `${baseVolleys - 5} – ${baseVolleys} hits`,
          proficient: `${baseVolleys + 1} – ${baseVolleys + 7} hits`,
          advanced: `${baseVolleys + 8}+ hits`
        }
      },
      beginnerLeadUpGame: {
        gameName: 'Keep-It-Alive Rally Ladder',
        durationMinutes: 5,
        objective: 'Develop compact racket swing and quick foot recovery before wall-volley timing.',
        rules: [
          'Students stand in pairs at 3m (10ft) spacing over a chalk line.',
          'Aim for 10 consecutive soft control rallies without letting the ball/shuttle leave the 3m box.',
          'Each time a pair hits 10 in a row, they take 1 small step back to increase challenge.'
        ]
      }
    };
  }

  return {
    officialTestName: `${sportName} Standardized ${safeSkill} Field Test`,
    internationalStandardReference: chosenStandard,
    setupTimeMinutes: 3,
    equipmentAndMeasurements: {
      equipmentList: [
        '6 marking cones',
        'Stopwatch & whistle',
        'Chalk or measuring tape',
        `Standard ${sportName} ball/equipment (age-appropriate size)`
      ],
      groundMeasurementsMetricAndFeet: [
        'Start/Finish Zone: 2.0 m (6.5 ft) wide chalk gate',
        isTimedAgilityOrDribble
          ? 'Active Course: 10.0 m (33 ft) lane with 4 turn/target cones spaced 2.5 m (8.2 ft) apart'
          : 'Target / Accuracy Zone: 1.5 m x 1.5 m (5 ft x 5 ft) target box at 8.0 m (26 ft) distance'
      ],
      layoutSummary: 'Mark a 2m start gate with chalk and set 4–6 cones along a clear 10m school ground lane in under 3 minutes.'
    },
    executionRules: {
      warmUpTrial: 'Provide 1 slow guided practice attempt to verify posture, rules, and safe turning space.',
      officialTrials: 'Administer 2 official trials with at least 60–90 seconds recovery between attempts.',
      foulsAndPenalties: [
        'Starting before the whistle or stepping over the launch line requires an immediate restart.',
        'Cutting inside a cone or dropping equipment adds a +1.0s penalty (timed) or scores 0 for that rep (accuracy).'
      ]
    },
    scoringAndBenchmarks: {
      scoringFormula: isTimedAgilityOrDribble
        ? 'Fastest elapsed time (seconds) across 2 official trials.'
        : 'Total successful target/control repetitions out of 10 attempts (0–10 scale).',
      unit: isTimedAgilityOrDribble ? 'seconds' : 'points / 10',
      lowerIsBetter: isTimedAgilityOrDribble,
      ageBand,
      ranges: isTimedAgilityOrDribble
        ? {
            beginner: '>16.0s',
            developing: '13.5s – 16.0s',
            proficient: '11.0s – 13.4s',
            advanced: '<=10.9s'
          }
        : {
            beginner: '0 – 3 / 10',
            developing: '4 – 6 / 10',
            proficient: '7 – 8 / 10',
            advanced: '9 – 10 / 10'
          }
    },
    beginnerLeadUpGame: {
      gameName: `${sportName} Rapid Cone Relay`,
      durationMinutes: 5,
      objective: `Warm up eyes, footwork, and controlled ${safeSkill.toLowerCase()} in an exciting team relay.`,
      rules: [
        'Divide students into teams of 3–4 behind the 2m chalk line.',
        'Each student performs 1 controlled skill rep to the 8m cone and jogs back to high-five the next teammate.',
        'Teams score bonus points for clean control rather than pure rush.'
      ]
    }
  };
}

export async function generateStandardizedTestSetupGuideline(
  req: StandardizedTestSetupRequest
): Promise<StandardizedTestGuidelineResult> {
  const safeAge = Number.isFinite(req.age) ? Math.max(6, Math.min(18, Math.round(req.age))) : 12;
  const ageBand = getYouthAgeBandLabel(safeAge);
  const template = SPORT_TEMPLATES[String(req.sport) as CoachingSportId];
  const sportName = template?.name || String(req.sport);
  const safeSkill = redactFreeTextPII(req.skillName || 'Core Skill').trim();
  const requestedStd =
    req.standardReference && req.standardReference !== 'Auto-Select Best Standard'
      ? req.standardReference
      : getDefaultStandardForSport(String(req.sport));
  const equipmentStr =
    req.availableEquipment && req.availableEquipment.length > 0
      ? req.availableEquipment.map((e) => redactFreeTextPII(e)).join(', ')
      : 'Cones, whistle, stopwatch, chalk/tape, age-appropriate balls';

  const prompt = `Execute TASK 1: STANDARDIZED TEST SETUP & COACH GUIDELINE.

REQUEST PAYLOAD:
- Sport: ${sportName}
- Skill to Test: ${safeSkill}
- Student Age: ${safeAge} years (${ageBand})
- Preferred International Standard Reference: ${requestedStd}
- Available Basic School Equipment: ${equipmentStr}

REQUIREMENTS:
1. Must be set up on an Indian school playground/court in under 3 minutes.
2. Provide exact ground measurements in BOTH meters and feet.
3. Include warm-up trial, official trials, and clear fouls/penalties.
4. Provide explicit Scoring Formula and Age-Group Benchmark Ranges for Beginner, Developing, Proficient, and Advanced.
5. Include a fun 5-minute Beginner Lead-Up Game.
6. Never assume video storage or video capture.`;

  try {
    const data = await callAIBase(
      {
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          systemInstruction: HEAD_SPORTS_SCIENTIST_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: TASK_1_RESPONSE_SCHEMA
        }
      },
      1
    );

    const text = extractJsonText(data);
    if (!text) throw new Error('Empty Task 1 AI response');
    const parsed = JSON.parse(text) as StandardizedTestGuidelineResult;
    if (!parsed.officialTestName || !parsed.scoringAndBenchmarks?.ranges) {
      throw new Error('Incomplete Task 1 schema');
    }
    return parsed;
  } catch (err) {
    console.warn('Task 1 Test Setup AI fallback to deterministic protocol engine:', err);
    return buildStandardizedTestSetupFallback(req);
  }
}

// =========================================================================
// TASK 2: STUDENT SKILL & PROGRESS AI EVALUATION
// =========================================================================
const TASK_2_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    trajectory: {
      type: 'STRING',
      enum: VALID_TRAJECTORIES
    },
    trajectoryStatus: {
      type: 'STRING',
      enum: VALID_TRAJECTORIES
    },
    baselineComparisonSummary: { type: 'STRING' },
    personalDeltaSummary: { type: 'STRING' },
    curveDeltaPercent: { type: 'NUMBER' },
    objectiveVsQualitativeCrossCheck: { type: 'STRING' },
    technicalDiagnosis: { type: 'STRING' },
    coachSummary: { type: 'STRING' },
    prescribedCorrectiveDrill: {
      type: 'OBJECT',
      properties: {
        drillName: { type: 'STRING' },
        focusArea: { type: 'STRING' },
        setupAndExecution: { type: 'STRING' },
        frequency: { type: 'STRING' }
      },
      required: ['drillName', 'focusArea', 'setupAndExecution', 'frequency']
    },
    recommendedDrill: { type: 'STRING' },
    nextRetestTarget: {
      type: 'OBJECT',
      properties: {
        targetScore: { type: 'STRING' },
        targetHorizon: { type: 'STRING', enum: ['Weekly Re-Test', 'Monthly Re-Test'] },
        measurableMilestone: { type: 'STRING' }
      },
      required: ['targetScore', 'targetHorizon', 'measurableMilestone']
    },
    nextTestTarget: { type: 'STRING' },
    encouragingParentNote: { type: 'STRING' },
    parentReportNote: { type: 'STRING' }
  },
  required: [
    'trajectoryStatus',
    'personalDeltaSummary',
    'curveDeltaPercent',
    'technicalDiagnosis',
    'recommendedDrill',
    'nextTestTarget',
    'parentReportNote',
    'prescribedCorrectiveDrill',
    'nextRetestTarget'
  ]
};

function normalizeTask2Evaluation(
  raw: Partial<StudentSkillProgressEvaluationResult>
): StudentSkillProgressEvaluationResult {
  const trajectory =
    (raw.trajectory && VALID_TRAJECTORIES.includes(raw.trajectory) ? raw.trajectory : undefined) ||
    (raw.trajectoryStatus && VALID_TRAJECTORIES.includes(raw.trajectoryStatus) ? raw.trajectoryStatus : 'Steady Progress');
  const personalDeltaSummary = raw.personalDeltaSummary || raw.baselineComparisonSummary || '';
  const technicalDiagnosis = raw.technicalDiagnosis || raw.objectiveVsQualitativeCrossCheck || '';
  const drillObj = raw.prescribedCorrectiveDrill || {
    drillName: raw.recommendedDrill || 'Targeted Skill Rhythm Drill',
    focusArea: 'Skill Control',
    setupAndExecution: raw.recommendedDrill || 'Perform 3 sets of 8 controlled repetitions with 6m cone gates.',
    frequency: '3 sessions/week (12 mins)'
  };
  const retestObj = raw.nextRetestTarget || {
    targetScore: raw.nextTestTarget || 'Improve by +8%',
    targetHorizon: 'Weekly Re-Test' as const,
    measurableMilestone: raw.nextTestTarget || 'Consistent execution in next weekly re-test.'
  };
  const parentNote = raw.parentReportNote || raw.encouragingParentNote || '';

  return {
    trajectory,
    trajectoryStatus: trajectory,
    baselineComparisonSummary: raw.baselineComparisonSummary || personalDeltaSummary,
    personalDeltaSummary,
    curveDeltaPercent: Number.isFinite(raw.curveDeltaPercent) ? Number(raw.curveDeltaPercent) : 0,
    objectiveVsQualitativeCrossCheck: raw.objectiveVsQualitativeCrossCheck || technicalDiagnosis,
    technicalDiagnosis,
    coachSummary: raw.coachSummary || technicalDiagnosis || personalDeltaSummary,
    prescribedCorrectiveDrill: drillObj,
    recommendedDrill: raw.recommendedDrill || `${drillObj.drillName}: ${drillObj.setupAndExecution}`,
    nextRetestTarget: retestObj,
    nextTestTarget: raw.nextTestTarget || `${retestObj.targetScore} (${retestObj.targetHorizon})`,
    encouragingParentNote: raw.encouragingParentNote || parentNote,
    parentReportNote: parentNote
  };
}

export function buildStudentSkillProgressFallback(
  req: StudentSkillProgressRequest
): StudentSkillProgressEvaluationResult {
  const sportKey = String(req.studentProfile.sport || 'football').toLowerCase();
  const template = SPORT_TEMPLATES[sportKey as CoachingSportId];
  const sportName = template?.name || req.studentProfile.sport;
  const current = req.currentStandardizedScore;
  const lowerIsBetter = Boolean(current.lowerIsBetter);
  const history = [...(req.historicalTestScores || [])].filter((h) => Number.isFinite(h.score));

  const baselineEntry = history.length > 0 ? history[0] : null;
  const prevEntry = history.length > 0 ? history[history.length - 1] : null;

  let curveDeltaPercent = 0;
  if (baselineEntry && baselineEntry.score > 0) {
    const rawDiff = lowerIsBetter
      ? baselineEntry.score - current.score
      : current.score - baselineEntry.score;
    curveDeltaPercent = Number(((rawDiff / baselineEntry.score) * 100).toFixed(1));
  }

  const qualValues = Object.values(req.qualitativeRatings || {}).filter((v) => Number.isFinite(v));
  const avgQual = qualValues.length > 0 ? qualValues.reduce((a, b) => a + b, 0) / qualValues.length : 3;

  // Classify trajectory strictly into the 4 allowed classes
  let trajectory: SkillTrajectoryClassification = 'Steady Progress';
  if (history.length === 0) {
    trajectory = avgQual >= 3.8 ? 'Steady Progress' : avgQual < 2.4 ? 'Needs Focused Attention' : 'Steady Progress';
  } else if (curveDeltaPercent >= 10) {
    trajectory = 'Significant Improvement';
  } else if (curveDeltaPercent >= 2.5) {
    trajectory = 'Steady Progress';
  } else if (curveDeltaPercent >= -2.5) {
    trajectory = avgQual < 2.4 ? 'Needs Focused Attention' : 'Plateaued';
  } else {
    trajectory = 'Needs Focused Attention';
  }

  // Cross-check objective metric vs 1-5 qualitative ratings
  const ratedEntries = Object.entries(req.qualitativeRatings || {}).map(([id, rating]) => {
    const sk = template?.skills.find((s) => s.id === id);
    return {
      id,
      name: sk?.name || id,
      category: sk?.category || 'technical',
      rating
    };
  });
  const sortedLow = [...ratedEntries].sort((a, b) => a.rating - b.rating);
  const lowestSkill = sortedLow[0];
  const highestSkill = sortedLow[sortedLow.length - 1];

  const isFastObjective = curveDeltaPercent >= 5;
  let crossCheckText = `Objective ${current.testName} score (${current.score} ${current.unit}) aligns with the coach's ${avgQual.toFixed(1)}/5 qualitative rubric average.`;
  if (isFastObjective && lowestSkill && lowestSkill.rating <= 2.5) {
    crossCheckText = `Strong objective output (${current.score} ${current.unit}, ${curveDeltaPercent > 0 ? '+' : ''}${curveDeltaPercent}% vs baseline), but coach rubric flags ${lowestSkill.name} (${lowestSkill.rating}/5). Priority is converting physical speed into calm skill execution under pressure.`;
  } else if (!isFastObjective && highestSkill && highestSkill.rating >= 4) {
    crossCheckText = `Coach rates ${highestSkill.name} highly (${highestSkill.rating}/5), while the timed/numeric ${current.testName} (${current.score} ${current.unit}) suggests focusing on movement tempo and repeatable execution speed.`;
  }

  if (req.mobileAiFitnessMetrics?.formStabilityScore !== undefined) {
    crossCheckText += ` Local mobile AI posture/form check recorded ${req.mobileAiFitnessMetrics.formStabilityScore}/100 stability (zero video stored).`;
  }

  const baselineComparisonSummary = baselineEntry
    ? `Compared to personal baseline (${baselineEntry.cycleLabel}: ${baselineEntry.score} ${baselineEntry.unit})${
        prevEntry && prevEntry !== baselineEntry
          ? ` and previous session (${prevEntry.cycleLabel}: ${prevEntry.score} ${prevEntry.unit})`
          : ''
      }, current ${current.testName} is ${current.score} ${current.unit} (${
        curveDeltaPercent > 0 ? `+${curveDeltaPercent}%` : `${curveDeltaPercent}%`
      } improvement on personal curve).`
    : `Initial personal benchmark established at ${current.score} ${current.unit} for ${current.testName}. Future weekly and monthly re-tests will measure personal growth from this baseline.`;

  // Pick 1 corrective drill & 1 measurable target
  const focusSkillName = lowestSkill?.name || req.studentProfile.skill;
  const matchedTemplateDrill = template?.drills.find(
    (d) => lowestSkill && (d.skillId === lowestSkill.id || d.skillName.toLowerCase().includes(lowestSkill.name.toLowerCase().split(' ')[0]))
  ) || template?.drills[0];

  const stepChange = lowerIsBetter
    ? Math.max(0.4, Number((current.score * 0.06).toFixed(1)))
    : Math.max(1, Math.round(current.score * 0.1));
  const nextNumericTarget = lowerIsBetter
    ? Number(Math.max(1, current.score - stepChange).toFixed(1))
    : Number((current.score + stepChange).toFixed(1));

  const drillName = matchedTemplateDrill?.drillName || `${focusSkillName} Rhythm & Gate Drill`;
  const drillSetup =
    matchedTemplateDrill?.description ||
    `Set up a 6m x 6m chalk grid with 4 cones. Perform 3 sets of 8 controlled repetitions focusing on soft touch, head-up scanning, and balanced body posture before accelerating out of the gate.`;
  const drillFreq = matchedTemplateDrill?.recommendedFrequency || '3 sessions/week (12 mins per session)';
  const horizon: 'Weekly Re-Test' | 'Monthly Re-Test' = history.length >= 2 ? 'Monthly Re-Test' : 'Weekly Re-Test';
  const parentNote = `Great effort in ${sportName}! With steady 12-minute practice of ${drillName} three times a week, we are aiming for ${nextNumericTarget} ${current.unit} at the next check-in.`;

  return {
    trajectory,
    trajectoryStatus: trajectory,
    baselineComparisonSummary,
    personalDeltaSummary: baselineComparisonSummary,
    curveDeltaPercent,
    objectiveVsQualitativeCrossCheck: crossCheckText,
    technicalDiagnosis: crossCheckText,
    coachSummary: `This ${req.studentProfile.age}-year-old ${sportName} athlete shows a "${trajectory}" trajectory in ${req.studentProfile.skill}. Prioritizing personal curve gains alongside structured technical cues will build lasting match confidence.`,
    prescribedCorrectiveDrill: {
      drillName,
      focusArea: focusSkillName,
      setupAndExecution: drillSetup,
      frequency: drillFreq
    },
    recommendedDrill: `${drillName} — ${drillSetup} (${drillFreq})`,
    nextRetestTarget: {
      targetScore: `${nextNumericTarget} ${current.unit}`,
      targetHorizon: horizon,
      measurableMilestone: `Reach ${nextNumericTarget} ${current.unit} on ${current.testName} while raising ${focusSkillName} to >= ${Math.min(5, Math.ceil((lowestSkill?.rating || 3) + 1))}/5.`
    },
    nextTestTarget: `${nextNumericTarget} ${current.unit} (${horizon})`,
    encouragingParentNote: parentNote,
    parentReportNote: parentNote
  };
}

export async function evaluateStudentSkillProgress(
  req: StudentSkillProgressRequest
): Promise<StudentSkillProgressEvaluationResult> {
  const safeAge = Number.isFinite(req.studentProfile.age)
    ? Math.max(6, Math.min(18, Math.round(req.studentProfile.age)))
    : 12;
  const sportKey = String(req.studentProfile.sport || 'football');
  const template = SPORT_TEMPLATES[sportKey as CoachingSportId];
  const sportName = template?.name || sportKey;
  const safeSkill = redactFreeTextPII(req.studentProfile.skill).trim();

  const historyBlock =
    req.historicalTestScores && req.historicalTestScores.length > 0
      ? req.historicalTestScores
          .map(
            (h) =>
              `- ${redactFreeTextPII(h.cycleLabel)} (${h.date}): ${h.score} ${h.unit}${
                h.overallQualitativeAvg !== undefined ? ` | Qualitative Avg: ${h.overallQualitativeAvg}/5` : ''
              }`
          )
          .join('\n')
      : '- No prior sessions recorded yet (this is the baseline reference).';

  const qualBlock = Object.entries(req.qualitativeRatings || {})
    .map(([id, rating]) => {
      const sObj = template?.skills.find((s) => s.id === id);
      const label = sObj ? `${sObj.name} (${sObj.category})` : id;
      return `- ${label}: ${rating}/5`;
    })
    .join('\n');

  const mobileAiBlock = req.mobileAiFitnessMetrics
    ? `LOCAL MOBILE AI FITNESS/FORM METRICS (numeric only, zero video stored):
- Test: ${redactFreeTextPII(req.mobileAiFitnessMetrics.testName || 'AI Camera Check')}
- Score: ${req.mobileAiFitnessMetrics.repsOrTime ?? 'N/A'} ${req.mobileAiFitnessMetrics.unit || ''} (${redactFreeTextPII(req.mobileAiFitnessMetrics.aiScoreLabel || 'Measured')})
- Form/Posture Stability Score: ${req.mobileAiFitnessMetrics.formStabilityScore ?? 'N/A'}/100
- Numeric Notes: ${redactFreeTextPII(req.mobileAiFitnessMetrics.notes || 'None')}`
    : 'LOCAL MOBILE AI FITNESS/FORM METRICS: Not provided for this cycle.';

  const safeCoachObs = redactFreeTextPII(req.coachObservation || '').trim();

  const prompt = `Execute TASK 2: STUDENT SKILL & PROGRESS AI EVALUATION.

STUDENT PROFILE (Anonymous - No PII):
- Age: ${safeAge} years (${getYouthAgeBandLabel(safeAge)})
- Gender: ${req.studentProfile.gender}
- Sport: ${sportName}
- Target Skill: ${safeSkill}
- Playing Role: ${redactFreeTextPII(req.studentProfile.position || 'All-Rounder')}

CURRENT STANDARDIZED TEST SCORE:
- Test: ${redactFreeTextPII(req.currentStandardizedScore.testName)}
- Score: ${req.currentStandardizedScore.score} ${req.currentStandardizedScore.unit} (${req.currentStandardizedScore.lowerIsBetter ? 'lower time/score is better' : 'higher score/count is better'})

HISTORICAL TEST SCORES (Baseline -> Weekly -> Monthly):
${historyBlock}

${mobileAiBlock}

COACH 1–5 QUALITATIVE RUBRIC RATINGS (1=Beginning, 2=Developing, 3=Emerging, 4=Proficient, 5=Advanced):
${qualBlock || '- General Skill Rating: 3/5'}
${safeCoachObs ? `\nCOACH OBSERVATION: ${safeCoachObs}` : ''}

REQUIREMENTS:
1. Prioritize personal improvement curve over raw comparison against baseline & prior sessions.
2. Cross-check objective numeric metrics against coach 1-5 qualitative ratings to detect mismatches (e.g., fast speed vs low control, or clean technique vs low game confidence).
3. Classify trajectory strictly as ONE of: "Significant Improvement", "Steady Progress", "Plateaued", or "Needs Focused Attention".
4. Prescribe exactly 1 specific corrective drill and 1 measurable target score for the next weekly or monthly re-test.
5. Never assume video storage.`;

  try {
    const data = await callAIBase(
      {
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          systemInstruction: HEAD_SPORTS_SCIENTIST_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: TASK_2_RESPONSE_SCHEMA
        }
      },
      1
    );

    const text = extractJsonText(data);
    if (!text) throw new Error('Empty Task 2 AI response');
    const parsed = JSON.parse(text) as Partial<StudentSkillProgressEvaluationResult>;
    const normalized = normalizeTask2Evaluation(parsed);
    if (!VALID_TRAJECTORIES.includes(normalized.trajectory) || !normalized.prescribedCorrectiveDrill?.drillName) {
      throw new Error('Invalid Task 2 schema');
    }
    return normalized;
  } catch (err) {
    console.warn('Task 2 Skill Progress AI fallback to deterministic trajectory engine:', err);
    return buildStudentSkillProgressFallback(req);
  }
}

export async function generateAiCoachingRecommendations(
  player: PlayerProfileData,
  sport: CoachingSportId,
  position: string,
  assessmentType: string,
  skillRatings: Record<string, number>,
  coachObservation: string
): Promise<AiCoachingRecommendationResult> {
  const template = SPORT_TEMPLATES[sport] || SPORT_TEMPLATES.football;

  const skillSummaryList = Object.entries(skillRatings)
    .map(([id, rating]) => {
      const skillObj = template.skills.find((s) => s.id === id);
      const skillName = skillObj?.name || id;
      const cat = skillObj?.category || 'General';
      return `- ${skillName} (${cat}): ${rating}/5`;
    })
    .join('\n');

  const safePlayerGoals = redactFreeTextPII(player.playerGoals, player.name).trim();
  const safeCoachObservation = redactFreeTextPII(coachObservation, player.name).trim();

  const prompt = `Analyze the following youth athlete assessment and generate constructive, positive, coach-centered development suggestions.

PLAYER DETAILS (Anonymous — Direct Identifiers Excluded):
- Athlete: Student Athlete (Age: ${player.age} | Gender: ${player.gender})
- Sport: ${template.name}
- Playing Position / Role: ${redactFreeTextPII(position, player.name)}
- Assessment Cycle: ${assessmentType}
- Player's Personal Goals: ${safePlayerGoals || 'General improvement'}
- Coach Initial Observations: ${safeCoachObservation || 'Standard developmental session evaluation'}

ASSESSMENT RATINGS (1-5 Coaching Scale: 1=Beginning, 2=Developing, 3=Emerging Competence, 4=Proficient, 5=Advanced):
${skillSummaryList}

CRITICAL RULES:
1. Speak in positive, encouraging sports science and coaching terminology (e.g., "Developing", "Progressing", "High potential", "Strong asset"). Never use discouraging labels.
2. Never assume video storage; base suggestions strictly on the numeric rubric ratings and observations.
3. Suggest 2-3 specific Next Weekly/Monthly Goals with measurable targets (e.g., "Hit 8/10 rolling cutback strikes on target").

Return ONLY valid JSON matching this exact structure:
{
  "summary": "2-3 concise sentences summarizing current technical and tactical development stage and key growth milestones.",
  "strengthsNotes": "Detailed description of 2-3 standout strengths and how to leverage them in matches.",
  "prioritiesNotes": "Clear explanation of 2-3 primary developmental focus areas without being discouraging.",
  "trainingFocus": "Recommended weekly drill themes, repetition volume, and game situation emphasis.",
  "suggestedGoals": [
    {
      "goal": "Specific development objective",
      "skill": "Skill name",
      "target": "Actionable measurable milestone",
      "duration": "3 Months"
    }
  ]
}`;

  try {
    const data = await callAIBase(
      {
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          systemInstruction: HEAD_SPORTS_SCIENTIST_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json'
        }
      },
      1
    );

    const text = extractJsonText(data);
    if (!text) {
      throw new Error('Empty AI recommendation response');
    }
    const parsed = JSON.parse(text) as AiCoachingRecommendationResult;
    return parsed;
  } catch (error) {
    console.warn('AI recommendation generation fallback to local heuristic engine:', error);

    const ratedEntries = Object.entries(skillRatings).map(([id, r]) => {
      const s = template.skills.find((sk) => sk.id === id);
      return { name: s?.name || id, rating: r, category: s?.category || 'general' };
    });

    const topSkills = [...ratedEntries].sort((a, b) => b.rating - a.rating).slice(0, 3).map((s) => s.name);
    const growthSkills = [...ratedEntries].sort((a, b) => a.rating - b.rating).slice(0, 2).map((s) => s.name);

    return {
      summary: `This ${player.age}-year-old ${template.name} athlete is demonstrating solid developmental trajectory, showing strong engagement and positive game behavior. Continued focus on high-tempo execution will accelerate overall match readiness.`,
      strengthsNotes: `Demonstrates standout confidence in ${topSkills.join(', ')}. These abilities provide an excellent foundation for dynamic positional play and leadership.`,
      prioritiesNotes: `Key growth focus should center on ${growthSkills.join(' and ')}, building consistent repetition under match tempo and pressure.`,
      trainingFocus: `Incorporate 15 minutes of structured technical ball mastery and 3v1/4v2 small-sided rondos during every weekly training cycle.`,
      suggestedGoals: growthSkills.map((s) => ({
        goal: `Elevate ${s} to consistent match execution`,
        skill: s,
        target: `Achieve 80% success rate in conditioned drills and small-sided games`,
        duration: `3 Months`
      }))
    };
  }
}
