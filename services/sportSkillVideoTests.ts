import type { CoachingSportId } from './academyService.ts';
import type { InternationalAssessmentStandard, StandardizedTestGuidelineResult } from './coachingAiService.ts';
import type { SportRepSubMode } from '../utils/sportSkillTrackers.ts';

export type VideoAssessmentScoringMode = 'virtual_gate' | 'rep_posture';

export type MultiSportVideoTestId =
  | 'fb_12m_slalom'
  | 'fb_30s_ball_mastery'
  | 'bb_aahperd_control_dribble'
  | 'bb_30s_stationary_dribble'
  | 'bm_miller_30s_wall_volley'
  | 'vb_30s_wall_volley'
  | 'ath_4x10m_shuttle'
  | 'ath_30s_high_knee_cadence'
  | 'ck_30s_shadow_drive'
  | 'ck_20m_crease_shuttle';

export interface SportSkillVideoTestDefinition {
  id: MultiSportVideoTestId;
  sport: CoachingSportId;
  sportLabel: string;
  testName: string;
  shortName: string;
  skillName: string;
  scoringMode: VideoAssessmentScoringMode;
  repSubMode?: SportRepSubMode;
  durationSec: number;
  requiredGateLegs?: number;
  unit: string;
  lowerIsBetter: boolean;
  standardReference: InternationalAssessmentStandard;
  cameraPlacementDistance: string;
  cameraAngleLabel: string;
  qualitativeSkillIds: string[];
  guideline: StandardizedTestGuidelineResult;
}

export const MULTI_SPORT_VIDEO_TESTS: SportSkillVideoTestDefinition[] = [
  // =========================================================================
  // 1. FOOTBALL
  // =========================================================================
  {
    id: 'fb_12m_slalom',
    sport: 'football',
    sportLabel: 'Football',
    testName: 'Football 12m Slalom Dribble',
    shortName: '12m Slalom Dribble',
    skillName: 'Close Control Dribbling',
    scoringMode: 'virtual_gate',
    durationSec: 45,
    requiredGateLegs: 1,
    unit: 's',
    lowerIsBetter: true,
    standardReference: 'Mor-Christian',
    cameraPlacementDistance: 'Sideline tripod 4.5 m (15 ft) back, chest height (1.2 m)',
    cameraAngleLabel: 'Full 12m Lane Side View (Start & Finish Gates)',
    qualitativeSkillIds: ['fb_dribbling_close', 'fb_ball_control', 'fb_turning_cod', 'fb_scanning_preorientation'],
    guideline: {
      officialTestName: 'Football 12m Slalom Dribble (Mor-Christian / FIFA Grassroots)',
      internationalStandardReference: 'FIFA Grassroots/TDS & Mor-Christian',
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: ['6 plastic cones', '1 Size 4/5 football', 'Chalk/tape for Start & Finish gates', 'Phone tripod'],
        groundMeasurementsMetricAndFeet: [
          'Start & Finish Gates: 1.5 m (5 ft) wide',
          'Course Length: 12.0 m (39.4 ft) total weave',
          'Cone Spacing: 6 cones at 2.0 m (6.5 ft) intervals',
          'Camera Placement: 4.5 m (15 ft) perpendicular sideline distance',
        ],
        layoutSummary: 'Align 6 cones 2.0 m (6.5 ft) apart between Start and Finish gates; mount camera 4.5 m (15 ft) to the side.',
      },
      executionRules: {
        warmUpTrial: '1 untimed walk/jog weave trial so the student sees both gates.',
        officialTrials: 'Timer auto-starts on hip/foot crossing Start Gate and freezes (0.01s) on Finish Gate cross.',
        foulsAndPenalties: [
          'Missing a cone adds +1.5s penalty.',
          'Knocking a cone without regaining close ball control adds +1.0s.',
        ],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Best elapsed time (0.01s precision) across 2 official trials + penalties.',
        unit: 's',
        lowerIsBetter: true,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '>16.5s', developing: '13.5s – 16.5s', proficient: '11.0s – 13.4s', advanced: '<=10.9s' },
      },
      beginnerLeadUpGame: {
        gameName: 'Cone Forest Treasure Dribble',
        durationMinutes: 5,
        objective: 'Build soft alternating touches and head-up scanning before timed runs.',
        rules: [
          'Scatter 10 cones inside a 10 m x 10 m (33 ft x 33 ft) chalk box.',
          'Dribble for 45s using both feet without touching any cone.',
          'Freeze ball under sole on whistle (+1 pt per clean round).',
        ],
      },
    },
  },
  {
    id: 'fb_30s_ball_mastery',
    sport: 'football',
    sportLabel: 'Football',
    testName: 'Football 30s Ball Mastery Touches',
    shortName: '30s Ball Mastery',
    skillName: 'Ball Control & Footwork Cadence',
    scoringMode: 'rep_posture',
    repSubMode: 'ball_mastery_foot',
    durationSec: 30,
    unit: 'touches / 30s',
    lowerIsBetter: false,
    standardReference: 'FIFA Grassroots/TDS',
    cameraPlacementDistance: 'Front angle 2.5 m (8 ft) away, knees-to-head full view',
    cameraAngleLabel: 'Front Full-Body inside 2m Box (2.5m)',
    qualitativeSkillIds: ['fb_ball_control', 'fb_first_touch_directional', 'fb_dribbling_close', 'fb_scanning_preorientation'],
    guideline: {
      officialTestName: 'FIFA Grassroots 30s Ball Mastery Touches',
      internationalStandardReference: 'FIFA Grassroots/TDS',
      setupTimeMinutes: 2,
      equipmentAndMeasurements: {
        equipmentList: ['1 football', '4 boundary cones / chalk', 'Phone tripod'],
        groundMeasurementsMetricAndFeet: [
          'Control Box: 2.0 m x 2.0 m (6.5 ft x 6.5 ft) square',
          'Camera Placement: 2.5 m (8.2 ft) straight in front of box',
        ],
        layoutSummary: 'Chalk a 2 m x 2 m (6.5 ft x 6.5 ft) box and set camera 2.5 m in front capturing head to ankles.',
      },
      executionRules: {
        warmUpTrial: '10 seconds of alternating toe-taps / inside ticks to find rhythm.',
        officialTrials: 'AI counts valid alternating foot touches for 30s and scores head-up posture (0–100).',
        foulsAndPenalties: [
          'Ball rolling completely outside the 2 m box pauses rhythm until recovered.',
          'Hands touching the ball invalidate that repetition.',
        ],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Total valid alternating touches in 30 seconds + AI Head-Up Form Score (0–100).',
        unit: 'touches / 30s',
        lowerIsBetter: false,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '0 – 18 touches', developing: '19 – 28 touches', proficient: '29 – 38 touches', advanced: '39+ touches' },
      },
      beginnerLeadUpGame: {
        gameName: 'Mirror Toe-Tap Rhythm Relay',
        durationMinutes: 5,
        objective: 'Encourage quick light ankle touches while keeping chin up to read coach signals.',
        rules: [
          'Coach holds up 1, 2, or 3 fingers while students perform slow toe-taps.',
          'Students shout out the finger number without stopping touches.',
        ],
      },
    },
  },

  // =========================================================================
  // 2. BASKETBALL
  // =========================================================================
  {
    id: 'bb_aahperd_control_dribble',
    sport: 'basketball',
    sportLabel: 'Basketball',
    testName: 'Basketball AAHPERD Control Dribble',
    shortName: 'AAHPERD Control Dribble',
    skillName: 'Change-of-Direction Dribble',
    scoringMode: 'virtual_gate',
    durationSec: 45,
    requiredGateLegs: 1,
    unit: 's',
    lowerIsBetter: true,
    standardReference: 'AAHPERD',
    cameraPlacementDistance: 'Court sideline 4.5 m (15 ft) back covering start & finish gates',
    cameraAngleLabel: 'Sideline Full-Lane View (4.5m)',
    qualitativeSkillIds: ['bb_dribbling_both_hands', 'bb_crossover_moves', 'bb_onball_defense_stance'],
    guideline: {
      officialTestName: 'AAHPERD Basketball Control Dribble Circuit',
      internationalStandardReference: 'AAHPERD Youth Basketball Battery',
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: ['1 Basketball (Size 5/6/7)', '6 Cones', 'Chalk/Tape gates'],
        groundMeasurementsMetricAndFeet: [
          'Gate Width: 1.5 m (5 ft) at start and finish',
          'Course Span: 12.0 m (39.4 ft) zigzag cone course (cones 2.4 m / 8 ft apart)',
          'Camera Placement: 4.5 m (15 ft) off sideline',
        ],
        layoutSummary: 'Set 6 cones in a staggered 12 m (39.4 ft) lane; mount camera 4.5 m to the sideline covering both gates.',
      },
      executionRules: {
        warmUpTrial: '1 practice dribble run switching hands at the middle cone.',
        officialTrials: 'Timer starts as player crosses Start Gate and stops automatically at Finish Gate cross (0.01s).',
        foulsAndPenalties: ['Double dribble or palming carry adds +1.5s penalty.', 'Skipping a cone requires circling back.'],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Best timed trial (0.01s precision) of 2 attempts.',
        unit: 's',
        lowerIsBetter: true,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '>14.0s', developing: '11.5s – 14.0s', proficient: '9.2s – 11.4s', advanced: '<=9.1s' },
      },
      beginnerLeadUpGame: {
        gameName: 'Traffic Light Dribble Freeze',
        durationMinutes: 5,
        objective: 'Develop eyes-up athletic stance and instant deceleration while dribbling.',
        rules: [
          'Dribble through cone lanes on "Green", low stationary pound dribble on "Yellow", jump-stop on "Red".',
          'Any player looking down misses the visual cue and loses 1 point.',
        ],
      },
    },
  },
  {
    id: 'bb_30s_stationary_dribble',
    sport: 'basketball',
    sportLabel: 'Basketball',
    testName: 'Basketball 30s Stationary Dribble',
    shortName: '30s Stationary Dribble',
    skillName: 'Low Athletic Dribble & Head-Up Vision',
    scoringMode: 'rep_posture',
    repSubMode: 'stationary_dribble',
    durationSec: 30,
    unit: 'dribbles / 30s',
    lowerIsBetter: false,
    standardReference: 'AAHPERD',
    cameraPlacementDistance: 'Front angle 2.5 m (8 ft) away showing head to ankles',
    cameraAngleLabel: 'Front Stance View (2.5m)',
    qualitativeSkillIds: ['bb_dribbling_both_hands', 'bb_crossover_moves', 'bb_pnr_ballhandler'],
    guideline: {
      officialTestName: 'AAHPERD 30s Stationary Rhythm Dribble',
      internationalStandardReference: 'AAHPERD',
      setupTimeMinutes: 2,
      equipmentAndMeasurements: {
        equipmentList: ['1 Basketball', '4 chalk/cone corners', 'Phone tripod'],
        groundMeasurementsMetricAndFeet: [
          'Dribble Box: 1.5 m x 1.5 m (5 ft x 5 ft)',
          'Camera Placement: 2.5 m (8 ft) directly facing player',
        ],
        layoutSummary: 'Draw a 1.5 m (5 ft) box; camera sits 2.5 m ahead to score wrist bounce reps & head-up posture.',
      },
      executionRules: {
        warmUpTrial: '10 seconds practice pound dribbles at waist/knee height.',
        officialTrials: '30-second countdown auto-counts hand dribble strokes while grading athletic posture.',
        foulsAndPenalties: ['Bouncing above shoulder height reduces Form Score.', 'Stepping out of box voids current streak.'],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Valid dribbles in 30s paired with AI Head-Up & Stance Score (0–100).',
        unit: 'dribbles / 30s',
        lowerIsBetter: false,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '0 – 20 dribbles', developing: '21 – 32 dribbles', proficient: '33 – 45 dribbles', advanced: '46+ dribbles' },
      },
      beginnerLeadUpGame: {
        gameName: 'Number Flash Pound Dribble',
        durationMinutes: 5,
        objective: 'Keep eyes forward while pounding the basketball with fingertips.',
        rules: [
          'Players pound dribble continuously for 30s rounds.',
          'Call out colors/numbers held up by coach to earn bonus points.',
        ],
      },
    },
  },

  // =========================================================================
  // 3. BADMINTON
  // =========================================================================
  {
    id: 'bm_miller_30s_wall_volley',
    sport: 'badminton',
    sportLabel: 'Badminton',
    testName: 'Badminton Miller 30s Wall Volley',
    shortName: 'Miller 30s Wall Volley',
    skillName: 'Racket Drive & Recovery Posture',
    scoringMode: 'rep_posture',
    repSubMode: 'wall_volley_racket',
    durationSec: 30,
    unit: 'volleys / 30s',
    lowerIsBetter: false,
    standardReference: 'Miller',
    cameraPlacementDistance: '45° front-side angle 3.0 m (10 ft) away from wall line',
    cameraAngleLabel: '45° Side-Front Court View (3m)',
    qualitativeSkillIds: ['bm_flat_drive_exchange', 'bm_six_corner_footwork', 'bm_smash_defense_block'],
    guideline: {
      officialTestName: 'Miller 30s Badminton Wall Volley Test',
      internationalStandardReference: 'Miller Wall Volley Standard',
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: ['Badminton racket + 3 shuttles/foam balls', 'Masking tape (wall line)', 'Chalk/cones (floor line)'],
        groundMeasurementsMetricAndFeet: [
          'Wall Net Line: Tape at 1.55 m (5.1 ft) height',
          'Restraining Line: 3.0 m (10 ft) from wall (1.8 m / 6 ft for U-10)',
          'Camera Placement: 3.0 m (10 ft) at 45° angle showing wall & player swing',
        ],
        layoutSummary: 'Tape wall line at 1.55 m (5.1 ft), mark floor line at 3.0 m (10 ft), place camera at 45° side-front.',
      },
      executionRules: {
        warmUpTrial: '10 practice wall hits from behind the restraining line.',
        officialTrials: '30-second timed volley counts each valid swing & tracks balanced ready posture.',
        foulsAndPenalties: ['Stepping past floor line cancels stroke.', 'Shots below 1.55 m tape do not score.'],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Valid wall volleys in 30 seconds + AI Balance/Posture Score (0–100).',
        unit: 'volleys / 30s',
        lowerIsBetter: false,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '0 – 12 volleys', developing: '13 – 20 volleys', proficient: '21 – 29 volleys', advanced: '30+ volleys' },
      },
      beginnerLeadUpGame: {
        gameName: 'Keep-It-Alive Rally Ladder',
        durationMinutes: 5,
        objective: 'Develop compact wrist snap and quick split-step reset between hits.',
        rules: ['Pair up across a 3 m (10 ft) box and tally 10 continuous cooperative drives before stepping back.'],
      },
    },
  },

  // =========================================================================
  // 4. VOLLEYBALL
  // =========================================================================
  {
    id: 'vb_30s_wall_volley',
    sport: 'volleyball',
    sportLabel: 'Volleyball',
    testName: 'Volleyball 30s Wall Volley',
    shortName: '30s Wall Volley',
    skillName: 'Overhead Set & Forearm Platform Control',
    scoringMode: 'rep_posture',
    repSubMode: 'wall_volley_overhead',
    durationSec: 30,
    unit: 'volleys / 30s',
    lowerIsBetter: false,
    standardReference: 'AAHPERD',
    cameraPlacementDistance: '45° side-front angle 3.0 m (10 ft) away showing full arm extension',
    cameraAngleLabel: '45° Side-Front Wall View (3m)',
    qualitativeSkillIds: ['vb_overhead_set_fingerwork', 'vb_forearm_pass_platform', 'vb_freeball_pass_target'],
    guideline: {
      officialTestName: 'AAHPERD 30s Volleyball Wall Volley Test',
      internationalStandardReference: 'AAHPERD Youth Volleyball Skill Standard',
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: ['1 Volleyball (Light youth ball for U-11)', 'Masking tape', 'Chalk/2 cones'],
        groundMeasurementsMetricAndFeet: [
          'Wall Target Line: Tape at 2.4 m (7.9 ft) height',
          'Restraining Line: 2.0 m (6.5 ft) from flat wall',
          'Camera Placement: 3.0 m (10 ft) at 45° side angle',
        ],
        layoutSummary: 'Tape a 2.4 m (7.9 ft) line on flat wall and chalk the 2.0 m (6.5 ft) floor line; angle camera 45°.',
      },
      executionRules: {
        warmUpTrial: '5 continuous practice sets/passes above the tape line.',
        officialTrials: '30-second countdown counts vertical pass/set extension cycles and tracks athletic knee posture.',
        foulsAndPenalties: ['Holding/catching the ball resets rhythm without stopping clock.', 'Hits below 2.4 m line do not count.'],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Valid wall volleys in 30 seconds + AI Posture/Extension Score (0–100).',
        unit: 'volleys / 30s',
        lowerIsBetter: false,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '0 – 11 volleys', developing: '12 – 19 volleys', proficient: '20 – 27 volleys', advanced: '28+ volleys' },
      },
      beginnerLeadUpGame: {
        gameName: 'Triangle Pop-Set Circle',
        durationMinutes: 5,
        objective: 'Encourage early feet-to-ball movement and clean hand window above forehead.',
        rules: ['Groups of 3 keep the volleyball airborne with controlled overhead sets in a 3 m (10 ft) circle.'],
      },
    },
  },

  // =========================================================================
  // 5. ATHLETICS
  // =========================================================================
  {
    id: 'ath_4x10m_shuttle',
    sport: 'athletics',
    sportLabel: 'Athletics',
    testName: 'Athletics 4x10m Shuttle Run',
    shortName: '4x10m Shuttle Run',
    skillName: 'Acceleration, Deceleration & Turn Agility',
    scoringMode: 'virtual_gate',
    durationSec: 40,
    requiredGateLegs: 2,
    unit: 's',
    lowerIsBetter: true,
    standardReference: 'SAI Khelo India',
    cameraPlacementDistance: 'Sideline tripod 5.0 m (16 ft) back covering both 10 m end lines',
    cameraAngleLabel: '10m Track Side View (Both Gates)',
    qualitativeSkillIds: ['ath_acceleration_drive_phase', 'ath_sprint_posture', 'ath_plyometric_bounding_power'],
    guideline: {
      officialTestName: 'SAI Khelo India 4x10m Agility Shuttle Run',
      internationalStandardReference: 'SAI Khelo India National Battery',
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: ['4 marking cones', '2 wooden blocks (5x5x10 cm)', 'Chalk/tape lines'],
        groundMeasurementsMetricAndFeet: [
          'Shuttle Runway: 10.0 m (32.8 ft) between Line A and Line B',
          'Gate Width: 2.0 m (6.5 ft) chalk boxes at both ends',
          'Camera Placement: 5.0 m (16.4 ft) sideline midpoint seeing both gates',
        ],
        layoutSummary: 'Measure 10.0 m (32.8 ft) between two parallel chalk gates; place camera 5.0 m to the side.',
      },
      executionRules: {
        warmUpTrial: '1 sub-maximal jog shuttle to check surface grip and turning plant foot.',
        officialTrials: 'Timer starts on Start Gate crossing and stops automatically at Finish Gate crossing (0.01s).',
        foulsAndPenalties: ['Dropping block before crossing line requires immediate placement.', 'Turning short of line adds +1.0s.'],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Best shuttle time (0.01s precision) of 2 trials.',
        unit: 's',
        lowerIsBetter: true,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '>14.2s', developing: '12.2s – 14.2s', proficient: '10.6s – 12.1s', advanced: '<=10.5s' },
      },
      beginnerLeadUpGame: {
        gameName: 'Cone Swap Sprint Challenge',
        durationMinutes: 5,
        objective: 'Teach low hip drop when braking into turns and explosive drive out.',
        rules: ['Teams of 3 race 10 m shuttles swapping colored cones inside hoops without sliding.'],
      },
    },
  },
  {
    id: 'ath_30s_high_knee_cadence',
    sport: 'athletics',
    sportLabel: 'Athletics',
    testName: 'Athletics 30s High-Knee Sprint Cadence',
    shortName: '30s Sprint Cadence',
    skillName: 'Sprint Posture & Knee Drive',
    scoringMode: 'rep_posture',
    repSubMode: 'high_knee_skip',
    durationSec: 30,
    unit: 'drives / 30s',
    lowerIsBetter: false,
    standardReference: 'SAI Khelo India',
    cameraPlacementDistance: 'Side-front 45° angle 2.5 m (8 ft) away full body visible',
    cameraAngleLabel: 'Side-Front Full Body (2.5m)',
    qualitativeSkillIds: ['ath_sprint_posture', 'ath_top_speed_mechanics', 'ath_ankle_stiffness_elasticity'],
    guideline: {
      officialTestName: 'SAI Youth 30s High-Knee A-Skip Mechanics Check',
      internationalStandardReference: 'SAI Khelo India',
      setupTimeMinutes: 2,
      equipmentAndMeasurements: {
        equipmentList: ['2 marker cones', 'Phone tripod'],
        groundMeasurementsMetricAndFeet: [
          'Action Spot: 1.5 m x 1.5 m (5 ft x 5 ft) flat surface',
          'Camera Placement: 2.5 m (8.2 ft) at 45° side angle',
        ],
        layoutSummary: 'Mark a 1.5 m spot on level ground with camera 2.5 m at a 45° angle.',
      },
      executionRules: {
        warmUpTrial: '8 relaxed practice A-skips to find tall torso posture.',
        officialTrials: '30-second countdown counts hip-height knee drives while grading tall sprint posture (0–100).',
        foulsAndPenalties: ['Leaning backwards excessively lowers AI Form Score.'],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Valid high-knee drives in 30s + AI Upright Posture Score (0–100).',
        unit: 'drives / 30s',
        lowerIsBetter: false,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '0 – 22 drives', developing: '23 – 34 drives', proficient: '35 – 46 drives', advanced: '47+ drives' },
      },
      beginnerLeadUpGame: {
        gameName: 'Metronome A-Skip Freeze',
        durationMinutes: 5,
        objective: 'Coordinate opposing arm-leg drive and ankle stiffness.',
        rules: ['High-knee skip for 10s, freeze on one leg on whistle for 3s keeping ear-shoulder-hip stacked.'],
      },
    },
  },

  // =========================================================================
  // 6. CRICKET
  // =========================================================================
  {
    id: 'ck_30s_shadow_drive',
    sport: 'cricket',
    sportLabel: 'Cricket',
    testName: 'Cricket 30s Shadow Drive & Balance',
    shortName: '30s Shadow Drive',
    skillName: 'Front-Foot Straight Drive & Head Stillness',
    scoringMode: 'rep_posture',
    repSubMode: 'cricket_drive',
    durationSec: 30,
    unit: 'drives / 30s',
    lowerIsBetter: false,
    standardReference: 'SAI Khelo India',
    cameraPlacementDistance: '45° off-side front angle 3.0 m (10 ft) away',
    cameraAngleLabel: '45° Batting Stance View (3m)',
    qualitativeSkillIds: ['ck_bat_stance_grip', 'ck_bat_cover_straight_drive', 'ck_bat_front_foot_def'],
    guideline: {
      officialTestName: 'Cricket 30s Shadow Straight Drive & Balance Test',
      internationalStandardReference: 'SAI Khelo India & Youth Batting Battery',
      setupTimeMinutes: 2,
      equipmentAndMeasurements: {
        equipmentList: ['Age-appropriate cricket bat (or tennis bat)', '2 cones / chalk crease', 'Phone tripod'],
        groundMeasurementsMetricAndFeet: [
          'Popping Crease Line: 1.8 m (6 ft) chalk line',
          'Stride Target Cone: 1.0 m (3.3 ft) ahead of batting crease',
          'Camera Placement: 3.0 m (10 ft) at 45° forward angle',
        ],
        layoutSummary: 'Chalk a 1.8 m (6 ft) crease with a front-foot cone 1.0 m ahead; set camera 3.0 m at 45°.',
      },
      executionRules: {
        warmUpTrial: '5 slow shadow straight drives checking head-over-front-knee alignment.',
        officialTrials: '30s countdown auto-counts full batting drives while scoring head stillness & balance (0–100).',
        foulsAndPenalties: ['Falling over onto off-side lowers balance score.', 'Incomplete follow-through does not count.'],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Valid rhythmic shadow drives in 30s + AI Head-Stillness/Balance Score (0–100).',
        unit: 'drives / 30s',
        lowerIsBetter: false,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '0 – 9 drives', developing: '10 – 14 drives', proficient: '15 – 19 drives', advanced: '20+ drives' },
      },
      beginnerLeadUpGame: {
        gameName: 'Statue Check Straight Drive',
        durationMinutes: 5,
        objective: 'Lock head and front shoulder toward target before swinging through the line.',
        rules: ['Hold finish pose for 2 full seconds after every shadow drive so partner checks head stability.'],
      },
    },
  },
  {
    id: 'ck_20m_crease_shuttle',
    sport: 'cricket',
    sportLabel: 'Cricket',
    testName: 'Cricket 20m Crease Turn Shuttle',
    shortName: '20m Crease Shuttle',
    skillName: 'Running Between Wickets & Turn Speed',
    scoringMode: 'virtual_gate',
    durationSec: 40,
    requiredGateLegs: 1,
    unit: 's',
    lowerIsBetter: true,
    standardReference: 'SAI Khelo India',
    cameraPlacementDistance: 'Square-leg sideline 5.5 m (18 ft) back seeing both creases',
    cameraAngleLabel: 'Pitch Side View (Both Creases)',
    qualitativeSkillIds: ['ck_strike_rotation', 'ck_bat_stance_grip', 'ck_fielding_direct_hit'],
    guideline: {
      officialTestName: 'Cricket 20m Crease Sprint & Turn (Running Between Wickets)',
      internationalStandardReference: 'SAI Khelo India Youth Cricket Agility',
      setupTimeMinutes: 3,
      equipmentAndMeasurements: {
        equipmentList: ['2 sets of cones / chalk crease lines', '1 cricket bat (optional)'],
        groundMeasurementsMetricAndFeet: [
          'Crease Span: 17.68 m (58 ft) popping-to-popping crease (12 m / 39 ft scaled for U-10)',
          'Gate Width: 2.0 m (6.5 ft) at both ends',
          'Camera Placement: 5.5 m (18 ft) square-leg side view',
        ],
        layoutSummary: 'Mark both batting creases 12–17.68 m apart and place camera 5.5 m back perpendicular to pitch.',
      },
      executionRules: {
        warmUpTrial: '1 practice jog touching bat/foot behind the opposite crease.',
        officialTrials: 'Timer auto-starts across Start Crease Gate and stops on Finish Crease Gate cross (0.01s).',
        foulsAndPenalties: ['Short run (failing to cross crease line) voids trial.'],
      },
      scoringAndBenchmarks: {
        scoringFormula: 'Best sprint/turn time (0.01s precision) of 2 trials.',
        unit: 's',
        lowerIsBetter: true,
        ageBand: 'Ages 6–18',
        ranges: { beginner: '>4.6s', developing: '3.9s – 4.6s', proficient: '3.3s – 3.8s', advanced: '<=3.2s' },
      },
      beginnerLeadUpGame: {
        gameName: 'Call-Yes/No Partner Crease Dash',
        durationMinutes: 5,
        objective: 'Build loud clear calling and low-center-of-gravity crease turns.',
        rules: ['Runners call "YES!" or "WAIT!" on coach hand signal before accelerating between cones.'],
      },
    },
  },
];

export function getVideoTestsForSport(sport: CoachingSportId | string): SportSkillVideoTestDefinition[] {
  const key = String(sport || 'football').toLowerCase();
  return MULTI_SPORT_VIDEO_TESTS.filter((t) => t.sport === key);
}

export function getVideoTestById(testId: string): SportSkillVideoTestDefinition | undefined {
  return MULTI_SPORT_VIDEO_TESTS.find((t) => t.id === testId);
}

export const SUPPORTED_VIDEO_SPORTS: CoachingSportId[] = [
  'football',
  'basketball',
  'badminton',
  'volleyball',
  'athletics',
  'cricket',
];
