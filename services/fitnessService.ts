
import { 
  collection, 
  doc, 
  setDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  deleteDoc,
  onSnapshot,
  getDoc
} from 'firebase/firestore';
import { db, auth } from './firebase';
import { logError } from './logService';
import { offlineCacheService } from './offlineCacheService';
import { 
  Student, 
  Team, 
  FitnessResult, 
  School, 
  SchoolMember, 
  KIFTBattery,
  KIFTGradeCategory,
  PracticalAssessment,
  isBrandSuperAdmin
} from '../types';
import { reconcileRegisteredUsers } from '../utils/userReconciliation';
import { normalizePracticalAssessment, hasSavablePracticalMarks } from '../utils/practicalMarks';
import { mergeRecordsById, ownRegisterScopeIds } from '../utils/registerScope';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
      })) || []
    },
    operationType,
    path
  };
  
  const errorString = JSON.stringify(errInfo);
  console.error('Firestore Error: ', errorString);
  logError(error, 'error', errInfo);
  throw new Error(errorString);
}

export type { 
  Student, 
  Team, 
  FitnessResult, 
  School, 
  SchoolMember, 
  KIFTBattery,
  KIFTGradeCategory
};

export const KIFT_BATTERIES: KIFTBattery[] = [
  {
    category: 'Primary',
    grades: ['1', '2', '3'],
    objective: 'Basic motor skills, coordination & body composition',
    tests: [
      { 
        id: 'bmi', 
        name: 'BMI (Height & Weight)', 
        unit: 'kg/m²', 
        description: 'Body Mass Index calculation evaluating stature & weight.',
        duration: 'Untimed (Single Measurement)',
        equipment: ['Stadiometer / Measuring Tape', 'Digital Weighing Scale'],
        scoringGuide: 'Enter weight in kg and height in cm separated by slash (e.g., 28/140). BMI is auto-calculated.',
        protocol: 'Student stands bare-foot on weighing scale for mass in kg. Height measured using stadiometer against a flat wall with heels and shoulders aligned.'
      },
      { 
        id: 'flamingo', 
        name: 'Flamingo Balance Test', 
        unit: 'count', 
        description: 'Single leg balance evaluating static core stability and leg strength.',
        duration: '60 Seconds (1 Minute)',
        equipment: ['Flamingo Balance Beam (50cm x 3cm x 4cm)', 'Stopwatch'],
        scoringGuide: 'Record the total number of falls or balance breaks during the 60-second trial.',
        protocol: 'Student balances on preferred leg on beam, bends free leg back holding foot at instep. Start 60s timer once stable. Each time student loses balance, pause timer and add 1 to count until full 60s of balance is completed.'
      },
      { 
        id: 'plate_tapping', 
        name: 'Plate Tapping Test', 
        unit: 'count', 
        description: 'Tests speed and limb coordination of upper extremities.',
        duration: '30 Seconds',
        equipment: ['Table with 2 Yellow Disc Plates (20cm dia) & 1 Rectangle Plate (30x20cm)', 'Stopwatch'],
        scoringGuide: 'Record time in seconds to complete 25 cycles (50 taps). Lower time is better.',
        protocol: 'Student places non-preferred hand on center rectangle plate. Moves preferred hand back and forth touching two yellow discs as fast as possible. 1 tap = touching disc A and disc B.'
      },
      { 
        id: 'sit_reach', 
        name: 'Sit and Reach Test', 
        unit: 'cm', 
        description: 'Evaluates lower back and hamstring flexibility.',
        duration: '2 Attempts (Best score recorded)',
        equipment: ['Sit and Reach Flexibility Box / Ruler'],
        scoringGuide: 'Record maximum distance reached in cm (to nearest 0.5cm). Best of 2 trials.',
        protocol: 'Student sits with feet bare against box, knees fully extended. Reaches smoothly forward with arms stacked without bouncing. Hold max reach position for 2 seconds.'
      },
      { 
        id: 'shuttle_run', 
        name: 'Shuttle Run (4x10m)', 
        unit: 'seconds', 
        description: 'Evaluates speed, acceleration, agility and turning coordination.',
        duration: 'Timed Run (~10-20 seconds)',
        equipment: ['2 Cones', '2 Wooden Blocks (5x5x10cm)', 'Stopwatch', '10m Runway'],
        scoringGuide: 'Record time taken in seconds (e.g., 11.45) to finish sprint picking up two blocks.',
        protocol: 'Student starts at line, sprints 10m to pick up block 1, returns and places it behind start line, sprints back for block 2, and sprints back across start line.'
      },
      { 
        id: 'sprint_25m', 
        name: '25m Race / Sprint', 
        unit: 'seconds', 
        description: 'Linear speed & acceleration test ideal for compact grounds/indoor halls without 100m tracks.',
        duration: 'Timed Sprint (~4-8 seconds)',
        equipment: ['25m Straight Runway / Hall', 'Measuring Tape', '2 Cones / Chalk Line', 'Stopwatch'],
        scoringGuide: 'Record sprint duration in seconds (e.g. 5.12s) to 0.01s accuracy from standing start.',
        protocol: 'Student takes a standing start behind the 25m start line. On "On Your Mark, GO!" or whistle, sprint 25 meters across the finish line at maximum effort. Ideal for primary grades and schools with limited track space.'
      },
      { 
        id: 'sprint_30m', 
        name: '30m Race / Sprint', 
        unit: 'seconds', 
        description: 'Standard 30m sprint measuring acceleration & speed on compact school tracks.',
        duration: 'Timed Sprint (~5-9 seconds)',
        equipment: ['30m Straight Track / Hall', 'Measuring Tape', 'Cones', 'Stopwatch'],
        scoringGuide: 'Record sprint time in seconds (e.g. 5.85s) to 0.01s accuracy from standing start.',
        protocol: 'Standing start behind the 30m line. On command, student sprints 30 meters at full velocity past the finish line. Standard CBSE metric for schools without full-size 100m tracks.'
      }
    ]
  },
  {
    category: 'Upper Primary',
    grades: ['4', '5'],
    objective: 'Foundational physical fitness components',
    tests: [
      { 
        id: 'bmi', 
        name: 'BMI (Height & Weight)', 
        unit: 'kg/m²', 
        description: 'Body Mass Index calculation.',
        duration: 'Untimed',
        equipment: ['Stadiometer', 'Weighing Scale'],
        scoringGuide: 'Format: "weight_kg / height_cm" (e.g. 32/145).',
        protocol: 'Measure stature height in cm and body mass in kg. System calculates exact BMI and CBSE percentile.'
      },
      { 
        id: 'flamingo', 
        name: 'Flamingo Balance', 
        unit: 'count', 
        description: 'Balance and posture control.',
        duration: '60 Seconds (1 Minute)',
        equipment: ['Balance Beam', 'Stopwatch'],
        scoringGuide: 'Record total balance disruptions/falls in 60s.',
        protocol: 'Balance on dominant leg for 60 seconds total. Count each stumble.'
      },
      { 
        id: 'plate_tapping', 
        name: 'Plate Tapping', 
        unit: 'count', 
        description: 'Speed and reaction coordination.',
        duration: '30 Seconds',
        equipment: ['Tapping Board', 'Stopwatch'],
        scoringGuide: 'Record time in seconds for 25 cycles (50 taps). Lower time is better.',
        protocol: 'Rapid hand tapping between two side discs for 25 cycles; record seconds.'
      },
      { 
        id: 'sit_reach', 
        name: 'Sit & Reach', 
        unit: 'cm', 
        description: 'Lower trunk flexibility.',
        duration: '2 Attempts',
        equipment: ['Sit & Reach Box'],
        scoringGuide: 'Record distance reached in cm.',
        protocol: 'Sit barefoot with knees locked, reach forward along measuring ruler.'
      },
      { 
        id: 'broad_jump', 
        name: 'Standing Broad Jump', 
        unit: 'cm', 
        description: 'Explosive leg power.',
        duration: '2 Jumps (Best score)',
        equipment: ['Non-slip Jump Mat / Sand Pit', 'Measuring Tape'],
        scoringGuide: 'Record distance in cm from take-off line to back heel nearest line.',
        protocol: 'Two-legged standing jump. Swing arms and bend knees before explosive takeoff. Measure from line to rear heel landing.'
      },
      { 
        id: 'sprint_50m', 
        name: '50m Sprint', 
        unit: 'seconds', 
        description: 'Maximum linear running speed.',
        duration: 'Timed Sprint (~7-12 seconds)',
        equipment: ['50m Straight Track', 'Cones', 'Stopwatch'],
        scoringGuide: 'Record sprint time in seconds (e.g. 8.42s).',
        protocol: 'Standing start behind line. On "GO", sprint 50m full speed across finish line.'
      },
      { 
        id: 'sprint_25m', 
        name: '25m Race / Sprint (Compact Track)', 
        unit: 'seconds', 
        description: 'Alternative linear speed test for schools without 50m/100m tracks.',
        duration: 'Timed Sprint (~4-7 seconds)',
        equipment: ['25m Straight Track / Hall', 'Cones', 'Stopwatch'],
        scoringGuide: 'Record sprint time in seconds (e.g. 4.85s).',
        protocol: 'Standing start behind 25m mark. Sprint at maximum velocity across finish line. Ideal for compact school facilities.'
      },
      { 
        id: 'sprint_30m', 
        name: '30m Race / Sprint (Compact Track)', 
        unit: 'seconds', 
        description: 'Standard 30m speed and acceleration measurement on compact grounds.',
        duration: 'Timed Sprint (~5-8 seconds)',
        equipment: ['30m Straight Track / Hall', 'Cones', 'Stopwatch'],
        scoringGuide: 'Record sprint time in seconds (e.g. 5.42s).',
        protocol: 'Standing start behind 30m line. Sprint 30 meters at full pace past finish line.'
      }
    ]
  },
  {
    category: 'Middle School',
    grades: ['6', '7', '8'],
    objective: 'Cardiovascular endurance & muscular agility tracking',
    tests: [
      { 
        id: 'bmi', 
        name: 'BMI (Height & Weight)', 
        unit: 'kg/m²', 
        description: 'Body Mass Index.',
        duration: 'Untimed',
        equipment: ['Stadiometer', 'Weighing Scale'],
        scoringGuide: 'Enter weight in kg and height in cm (e.g. 42/155).',
        protocol: 'Standard anthropometric measurement.'
      },
      { 
        id: 'sprint_50m', 
        name: '50m Sprint', 
        unit: 'seconds', 
        description: 'Max running velocity.',
        duration: 'Timed Sprint',
        equipment: ['Stopwatch', '50m Track'],
        scoringGuide: 'Record time in seconds (e.g. 7.85s).',
        protocol: 'High intensity 50m dash from standing start.'
      },
      { 
        id: 'sprint_30m', 
        name: '30m Race / Sprint (Compact Track)', 
        unit: 'seconds', 
        description: 'Speed & acceleration measurement for schools without 100m tracks.',
        duration: 'Timed Sprint',
        equipment: ['30m Track / Ground', 'Stopwatch', 'Cones'],
        scoringGuide: 'Record time in seconds (e.g. 4.95s).',
        protocol: 'High intensity 30m dash from standing start. Standard CBSE metric for compact grounds.'
      },
      { 
        id: 'sprint_25m', 
        name: '25m Race / Sprint (Compact Track)', 
        unit: 'seconds', 
        description: 'Explosive start & short sprint speed evaluation.',
        duration: 'Timed Sprint',
        equipment: ['25m Track / Hall', 'Stopwatch', 'Cones'],
        scoringGuide: 'Record time in seconds (e.g. 4.35s).',
        protocol: 'High-speed 25m sprint from standing start.'
      },
      { 
        id: 'run_600m', 
        name: '600m Run/Walk', 
        unit: 'min:sec', 
        description: 'Cardiovascular aerobic endurance.',
        duration: 'Timed Endurance Run (~2-5 minutes)',
        equipment: ['200m or 400m Oval Track', 'Stopwatch'],
        scoringGuide: 'Record time in MM:SS format (e.g. 2:45).',
        protocol: 'Run or walk 600m as quickly as possible. Time stopped as student crosses finish line.'
      },
      { 
        id: 'broad_jump', 
        name: 'Standing Broad Jump', 
        unit: 'cm', 
        description: 'Lower body explosive muscle power.',
        duration: '2 Jumps',
        equipment: ['Measuring Tape', 'Landing Mat'],
        scoringGuide: 'Record max jump distance in cm.',
        protocol: 'Standing jump with simultaneous foot takeoff.'
      },
      { 
        id: 'sit_reach', 
        name: 'Sit & Reach', 
        unit: 'cm', 
        description: 'Hamstring & lower back flexibility.',
        duration: '2 Attempts',
        equipment: ['Flexibility Box'],
        scoringGuide: 'Record best reach in cm.',
        protocol: 'Slow forward reach holding position for 2 seconds.'
      },
      { 
        id: 'shuttle_4x10', 
        name: '4×10m Shuttle Run', 
        unit: 'seconds', 
        description: 'Agility, direction change & velocity.',
        duration: 'Timed Shuttle (~10-15 seconds)',
        equipment: ['Stopwatch', 'Cones', '2 Blocks'],
        scoringGuide: 'Record time in seconds (e.g. 10.8s).',
        protocol: 'Sprint 10m 4 times, moving 2 wooden blocks across boundary lines.'
      },
      { 
        id: 'pushups', 
        name: 'Push-Ups (Boys) / Modified Push-Ups (Girls)', 
        unit: 'count', 
        description: 'Upper body muscular strength & endurance for Middle School (Class 6-8).',
        duration: '60 Seconds (1 Minute)',
        equipment: ['Exercise Mat', 'Stopwatch / Metronome'],
        scoringGuide: 'Enter total valid repetitions in 60s. Boys: Standard plank push-ups; Girls: Modified push-ups with knees resting on mat.',
        protocol: 'Boys assume standard push-up plank posture (body straight, hands shoulder-width). Girls assume modified push-up posture with knees resting on mat and torso straight. Lower chest to 90-degree elbow bend, then push up to full arm extension. Record maximum completed repetitions in 60 seconds.'
      },
      { 
        id: 'curl_ups', 
        name: 'Sit-Ups / Partial Curl-Ups', 
        unit: 'count', 
        description: 'Abdominal core muscle strength & endurance for Middle School (Class 6-8).',
        duration: '30 Seconds (KIFT Protocol)',
        equipment: ['Exercise Mat', '10cm Measuring Strip / Tape', 'Stopwatch'],
        scoringGuide: 'Enter total valid repetitions completed in 30 seconds (Khelo India Protocol).',
        protocol: 'Student lies flat on back with knees bent at 140 degrees, feet flat on floor. Arms extended at sides touching measuring strip. On whistle, curl upper body until fingers slide across 10cm measuring strip. Lower down until head touches mat. Record total valid repetitions completed in 30 seconds.'
      }
    ]
  },
  {
    category: 'Secondary',
    grades: ['9', '10'],
    objective: 'CBSE HPE Strand 1 physical fitness benchmarking',
    tests: [
      { 
        id: 'bmi', 
        name: 'BMI (Height & Weight)', 
        unit: 'kg/m²', 
        description: 'Body Mass Index classification.',
        duration: 'Untimed',
        equipment: ['Stadiometer', 'Weighing Scale'],
        scoringGuide: 'Format: "weight/height" (e.g. 52/165). Auto-categorized.',
        protocol: 'Height in cm and weight in kg entered to compute exact BMI category.'
      },
      { 
        id: 'pushups', 
        name: 'Push-Ups (Boys) / Modified Push-Ups (Girls)', 
        unit: 'count', 
        description: 'Upper body muscular strength & endurance for Secondary School (Class 9-10).',
        duration: '60 Seconds (1 Minute)',
        equipment: ['Exercise Mat', 'Stopwatch / Metronome'],
        scoringGuide: 'Enter total valid repetitions completed in 60 seconds (1 Minute). Boys: Standard plank push-ups; Girls: Modified (knee) push-ups.',
        protocol: 'Boys assume standard push-up plank posture (hands shoulder-width, body straight). Girls assume modified push-up posture with knees resting on mat. Lower chest to 90-degree elbow bend, then extend fully. Record max completed reps in 60s.'
      },
      { 
        id: 'curl_ups', 
        name: 'Sit-Ups / Partial Curl-Ups', 
        unit: 'count', 
        description: 'Abdominal core muscle strength & endurance for Secondary School (Class 9-10).',
        duration: '30s (KIFT) / 60s (CBSE)',
        equipment: ['Exercise Mat', 'Measuring Strip (10cm wide)', 'Stopwatch'],
        scoringGuide: 'Enter total valid curl-up repetitions completed in 30 seconds.',
        protocol: 'Student lies flat on back with knees bent at 140 degrees, feet flat on floor. Arms extended at sides touching measuring strip. Curl upper body until fingers slide across 10cm strip. Lower down until head touches mat. Record valid repetitions in 30 seconds.'
      },
      { 
        id: 'sit_reach', 
        name: 'Sit & Reach', 
        unit: 'cm', 
        description: 'Flexibility of lower back & hamstrings.',
        duration: '2 Attempts',
        equipment: ['Flexibility Box'],
        scoringGuide: 'Record reach in cm.',
        protocol: 'Stretch forward without bending knees.'
      },
      { 
        id: 'sprint_50m', 
        name: '50m Sprint', 
        unit: 'seconds', 
        description: 'Anaerobic explosive acceleration.',
        duration: 'Timed Sprint',
        equipment: ['Stopwatch', '50m Track'],
        scoringGuide: 'Record time in seconds (e.g. 7.20s).',
        protocol: 'Standing start sprint over 50m.'
      },
      { 
        id: 'sprint_30m', 
        name: '30m Race / Sprint (Compact Track)', 
        unit: 'seconds', 
        description: 'Linear speed & acceleration test for schools without 100m tracks.',
        duration: 'Timed Sprint',
        equipment: ['30m Track / Ground', 'Stopwatch'],
        scoringGuide: 'Record sprint time in seconds (e.g. 4.60s).',
        protocol: 'Standing start sprint over 30m. CBSE metric for compact school grounds.'
      },
      { 
        id: 'sprint_25m', 
        name: '25m Race / Sprint (Compact Track)', 
        unit: 'seconds', 
        description: 'Acceleration & speed test for compact school spaces.',
        duration: 'Timed Sprint',
        equipment: ['25m Track / Corridor', 'Stopwatch'],
        scoringGuide: 'Record sprint time in seconds (e.g. 3.95s).',
        protocol: 'Standing start sprint over 25m.'
      },
      { 
        id: 'run_600m', 
        name: '600m Run / Walk', 
        unit: 'min:sec', 
        description: 'Aerobic endurance capacity.',
        duration: 'Timed Endurance Run',
        equipment: ['Stopwatch', '400m Track'],
        scoringGuide: 'Record time in MM:SS format (e.g. 2:20).',
        protocol: 'Paced 600m continuous run/walk.'
      },
      { 
        id: 'broad_jump', 
        name: 'Standing Broad Jump', 
        unit: 'cm', 
        description: 'Muscular strength and leg power.',
        duration: '2 Attempts',
        equipment: ['Landing Mat', 'Tape'],
        scoringGuide: 'Record best distance in cm.',
        protocol: 'Explosive standing forward jump landing on both feet.'
      },
      { 
        id: 'shuttle_4x10', 
        name: '4×10m Shuttle Run', 
        unit: 'seconds', 
        description: 'Agility & rapid deceleration/acceleration.',
        duration: 'Timed Shuttle',
        equipment: ['Cones', 'Blocks', 'Stopwatch'],
        scoringGuide: 'Record shuttle time in seconds.',
        protocol: '4 lengths of 10m retrieving blocks.'
      }
    ]
  },
  {
    category: 'Senior Secondary',
    grades: ['11', '12'],
    objective: 'High-performance athletic profiling & health wellness',
    tests: [
      { 
        id: 'bmi', 
        name: 'BMI (Height & Weight)', 
        unit: 'kg/m²', 
        description: 'Body Mass Index profiling.',
        duration: 'Untimed',
        equipment: ['Stadiometer', 'Weighing Scale'],
        scoringGuide: 'Format: "weight/height" (e.g. 60/172).',
        protocol: 'Measurement of height and weight for secondary PE profiling.'
      },
      { 
        id: 'pushups', 
        name: 'Push-Ups (Boys) / Modified Push-Ups (Girls)', 
        unit: 'count', 
        description: 'Upper body push muscular strength & endurance for Senior Secondary (Class 11-12).',
        duration: '60 Seconds (1 Minute)',
        equipment: ['Exercise Mat', 'Stopwatch'],
        scoringGuide: 'Enter total valid repetitions completed in 60 seconds (1 Minute). Boys: standard plank push-ups; Girls: modified knee push-ups.',
        protocol: '60-second timed push-up test. Boys: standard plank push-ups; Girls: modified knee push-ups.'
      },
      { 
        id: 'curl_ups', 
        name: 'Sit-Ups / Partial Curl-Ups', 
        unit: 'count', 
        description: 'Abdominal core endurance & stamina for Senior Secondary (Class 11-12 Board Practical).',
        duration: '60 Seconds (1 Minute CBSE Board)',
        equipment: ['Mat', 'Measuring Strip (10cm)', 'Stopwatch'],
        scoringGuide: 'Enter total valid repetitions completed in 60 seconds (1 Minute) for CBSE Senior Secondary Board Practical.',
        protocol: 'Student lies flat on back with knees bent, feet flat on floor. Execute controlled curl-ups sliding fingers 10cm forward on mat. Record total valid completed repetitions in 30 seconds.'
      },
      { 
        id: 'sit_reach', 
        name: 'Sit & Reach', 
        unit: 'cm', 
        description: 'Spinal & hamstring elasticity.',
        duration: '2 Attempts',
        equipment: ['Flexibility Box'],
        scoringGuide: 'Record best reach in cm.',
        protocol: 'Hamstring & lower lumbar flexibility check.'
      },
      { 
        id: 'sprint_50m', 
        name: '50m Sprint', 
        unit: 'seconds', 
        description: 'Sprint acceleration & maximum speed.',
        duration: 'Timed Sprint',
        equipment: ['50m Track', 'Stopwatch'],
        scoringGuide: 'Record time in seconds (e.g. 6.95s).',
        protocol: 'Maximum effort 50m sprint.'
      },
      { 
        id: 'sprint_30m', 
        name: '30m Race / Sprint (Compact Track)', 
        unit: 'seconds', 
        description: 'Acceleration & speed metric for schools without 100m tracks.',
        duration: 'Timed Sprint',
        equipment: ['30m Track / Ground', 'Stopwatch'],
        scoringGuide: 'Record sprint time in seconds (e.g. 4.35s).',
        protocol: 'Maximum effort 30m sprint from standing start. Standard CBSE alternative for compact campus grounds.'
      },
      { 
        id: 'sprint_25m', 
        name: '25m Race / Sprint (Compact Track)', 
        unit: 'seconds', 
        description: 'Speed & acceleration metric for compact campus facilities.',
        duration: 'Timed Sprint',
        equipment: ['25m Track / Hall', 'Stopwatch'],
        scoringGuide: 'Record sprint time in seconds (e.g. 3.75s).',
        protocol: 'Maximum effort 25m sprint from standing start.'
      },
      { 
        id: 'run_600m', 
        name: '600m Run / Walk', 
        unit: 'min:sec', 
        description: 'Aerobic endurance capacity for campus tracks.',
        duration: 'Timed Endurance Run',
        equipment: ['Stopwatch', '400m Track'],
        scoringGuide: 'Record time in MM:SS format (e.g. 2:15).',
        protocol: 'Paced 600m continuous run/walk.'
      },
      { 
        id: 'run_long', 
        name: '1000m (Boys) / 800m (Girls)', 
        unit: 'min:sec', 
        description: 'Cardiorespiratory fitness & stamina.',
        duration: 'Timed Long Run (~3-6 minutes)',
        equipment: ['Running Track', 'Stopwatch'],
        scoringGuide: 'Record time in MM:SS format (e.g. 3:45 for 1000m or 3:10 for 800m).',
        protocol: 'Continuous run over 1000m for male students or 800m for female students.'
      },
      { 
        id: 'broad_jump', 
        name: 'Standing Broad Jump', 
        unit: 'cm', 
        description: 'Leg power & muscle velocity.',
        duration: '2 Attempts',
        equipment: ['Jump Mat / Tape'],
        scoringGuide: 'Record distance in cm.',
        protocol: 'Standing horizontal broad jump.'
      },
      { 
        id: 'shuttle_4x10', 
        name: '4×10m Shuttle Run', 
        unit: 'seconds', 
        description: 'Multi-directional agility & footwork.',
        duration: 'Timed Shuttle',
        equipment: ['Cones', 'Stopwatch'],
        scoringGuide: 'Record time in seconds.',
        protocol: 'High speed direction change run.'
      }
    ]
  }
];

// In-memory cache & multiplexed subscription registries to prevent redundant Firestore reads and laggy UI tab switching
const schoolMemberCache: { [uid: string]: SchoolMember | null } = {};
const schoolMemberInFlight: { [uid: string]: Promise<SchoolMember | null> | undefined } = {};
const schoolMemberRefreshedThisSession = new Set<string>();
const schoolCache: { [schoolId: string]: School | null } = {};

interface MultiplexedChannel<T> {
  callbacks: Set<(data: T[]) => void>;
  unsubFirestore: (() => void) | null;
  lastData: T[] | null;
  hasSyncedFromServer: boolean;
}

const resultsChannels: Record<string, MultiplexedChannel<FitnessResult>> = {};
const studentsChannels: Record<string, MultiplexedChannel<Student>> = {};
const syncedSchoolCountCache: Record<string, number> = {};

async function syncSchoolRegistrationCount(scopeId: string, institutionName: string, studentCount: number): Promise<void> {
  try {
    const uid = auth.currentUser?.uid;
    if (!uid || !scopeId || scopeId === 'master_registry' || scopeId.startsWith('personal_')) {
      return;
    }
    const safeCount = Math.max(0, Math.min(100000, Math.round(Number(studentCount) || 0)));
    if (syncedSchoolCountCache[scopeId] === safeCount) {
      return;
    }
    syncedSchoolCountCache[scopeId] = safeCount;

    let resolvedName = (institutionName || '').trim();
    if (!resolvedName) {
      resolvedName = schoolCache[scopeId]?.name || (typeof localStorage !== 'undefined' ? localStorage.getItem('smartpe_school_name') || '' : '');
    }
    if (!resolvedName) {
      try {
        const schoolSnap = await getDoc(doc(db, 'schools', scopeId));
        if (schoolSnap.exists()) {
          resolvedName = String(schoolSnap.data()?.name || '').trim();
        }
      } catch {
        // non-fatal
      }
    }
    const cleanName = (resolvedName || 'Partner School').slice(0, 200);

    await setDoc(
      doc(db, 'school_registration_stats', scopeId),
      {
        scopeId,
        institutionName: cleanName,
        workspaceType: 'school',
        studentCount: safeCount,
        updatedAt: new Date().toISOString(),
        updatedByUid: uid
      },
      { merge: true }
    );
  } catch {
    // Non-fatal background stats sync — never block school workflow
  }
}

export const fitnessService = {
  // School Management
  saveSchool: async (school: School) => {
    const path = `schools/${school.id}`;
    try {
      await setDoc(doc(db, 'schools', school.id), school);
      schoolCache[school.id] = school; // cache
      // Also set the admin as a member
      const member = {
        uid: school.adminId,
        schoolId: school.id,
        role: 'admin',
        schoolName: school.name,
        schoolLogo: school.logoUrl
      };
      await setDoc(doc(db, 'schoolMembers', school.adminId), member, { merge: true });
      schoolMemberCache[school.adminId] = member as any; // cache
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  updateSchool: async (schoolId: string, data: Partial<School>) => {
    const path = `schools/${schoolId}`;
    try {
      await setDoc(doc(db, 'schools', schoolId), data, { merge: true });
      if (schoolCache[schoolId]) {
        schoolCache[schoolId] = { ...schoolCache[schoolId]!, ...data };
      } else {
        delete schoolCache[schoolId];
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  getSchool: async (schoolId: string, forceFresh = false): Promise<School | null> => {
    if (!forceFresh && schoolCache[schoolId] !== undefined) {
      return schoolCache[schoolId];
    }
    if (!auth.currentUser) {
      return schoolCache[schoolId] ?? null;
    }
    try {
      const docSnap = await getDoc(doc(db, 'schools', schoolId));
      const school = docSnap.exists() ? docSnap.data() as School : null;
      schoolCache[schoolId] = school;
      return school;
    } catch (err) {
      logError(err, 'error', { context: 'getSchool failed', schoolId });
      return null;
    }
  },

  deleteSchoolMember: async (uid: string, email?: string, schoolId?: string) => {
    const path = `schoolMembers/${uid}`;
    try {
      // 1. Delete the primary schoolMembers doc
      await deleteDoc(doc(db, 'schoolMembers', uid));
      delete schoolMemberCache[uid];

      // 2. If email & schoolId provided, delete any duplicate or pending invite docs for this email
      if (email && schoolId) {
        try {
          const q = query(
            collection(db, 'schoolMembers'), 
            where('schoolId', '==', schoolId), 
            where('email', '==', email.trim().toLowerCase())
          );
          const snap = await getDocs(q);
          const deletePromises = snap.docs.map(d => deleteDoc(d.ref));
          await Promise.all(deletePromises);
        } catch (e) {
          console.warn("Notice cleaning up pending member docs:", e);
        }
      }

      // 3. If this was a registered user (not a pending_ id), unlink their user profile so they revert to an individual teacher workspace
      if (!uid.startsWith('pending_')) {
        try {
          const userDocRef = doc(db, 'users', uid);
          const userSnap = await getDoc(userDocRef);
          if (userSnap.exists()) {
            const uData = userSnap.data();
            if (!schoolId || uData.schoolId === schoolId) {
              await setDoc(userDocRef, {
                schoolId: `personal_${uid}`,
                schoolName: '',
                role: 'teacher'
              }, { merge: true });
            }
          }
        } catch (e) {
          console.warn("Notice updating unlinked user doc:", e);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  getCachedSchoolMember: (uid: string): SchoolMember | null => {
    if (schoolMemberCache[uid]) return schoolMemberCache[uid];
    const cached = offlineCacheService.getMemberFromOfflineCache(uid);
    if (cached) {
      schoolMemberCache[uid] = cached;
      return cached;
    }
    return null;
  },

  claimPendingSchoolInvite: async (
    uid: string,
    rawEmail?: string | null,
    emailVerified?: boolean,
    displayName?: string | null
  ): Promise<SchoolMember | null> => {
    const cleanEmail = (rawEmail || '').trim().toLowerCase();
    if (!uid || !emailVerified || !cleanEmail) {
      return null;
    }

    try {
      let snap = await getDocs(query(collection(db, 'schoolMembers'), where('email', '==', cleanEmail)));
      if (snap.empty && rawEmail && rawEmail.trim() !== cleanEmail) {
        snap = await getDocs(query(collection(db, 'schoolMembers'), where('email', '==', rawEmail.trim())));
      }
      if (snap.empty) return null;

      const matchDoc = snap.docs.find(d => d.id.startsWith('pending_')) || snap.docs.find(d => d.id !== uid);
      if (!matchDoc) return null;

      const data = matchDoc.data();
      if (!data.schoolId || data.schoolId.startsWith('personal_')) return null;

      const memberEmail = cleanEmail;
      const memberDisplayName = displayName?.trim() || data.displayName || cleanEmail.split('@')[0] || 'Teacher';
      const memberRecord: SchoolMember & { inviteDocId?: string } = {
        uid,
        schoolId: data.schoolId,
        role: data.role === 'admin' ? 'admin' : 'teacher',
        displayName: memberDisplayName,
        email: memberEmail,
        schoolName: data.schoolName || '',
        schoolLogo: data.schoolLogo || '',
        ...(matchDoc.id.startsWith('pending_') ? { inviteDocId: matchDoc.id } : {})
      };

      await setDoc(doc(db, 'schoolMembers', uid), memberRecord, { merge: true });
      await setDoc(doc(db, 'users', uid), {
        uid,
        email: memberEmail,
        displayName: memberDisplayName,
        schoolId: memberRecord.schoolId,
        schoolName: memberRecord.schoolName || '',
        schoolLogo: memberRecord.schoolLogo || '',
        role: memberRecord.role,
        workspaceType: 'school',
        activeWorkspace: 'school'
      }, { merge: true });

      if (matchDoc.id.startsWith('pending_')) {
        try {
          await deleteDoc(doc(db, 'schoolMembers', matchDoc.id));
        } catch (e) {
          console.warn('Could not delete pending member doc:', e);
        }
      }

      schoolMemberCache[uid] = memberRecord;
      offlineCacheService.saveMemberToOfflineCache(uid, memberRecord);
      return memberRecord;
    } catch (e) {
      console.warn('Pending school invite claim check notice:', e);
      return null;
    }
  },

  getSchoolMember: async (uid: string): Promise<SchoolMember | null> => {
    if (!auth.currentUser || !uid || uid === 'guest_teacher' || uid === 'guest') {
      return null;
    }

    const currentUser = auth.currentUser;
    const normalizedAuthEmail = (currentUser.email || '').trim().toLowerCase();
    const isVerifiedSuperAccount = Boolean(currentUser.emailVerified === true && isBrandSuperAdmin(normalizedAuthEmail));

    // Super Admin is also a teacher with an own school/register. Do not
    // force a virtual personal workspace: resolve the real schoolMembers /
    // users record below (own tenant only; rules still block other schools).

    if (schoolMemberCache[uid] !== undefined && schoolMemberCache[uid] !== null) {
      return schoolMemberCache[uid];
    }

    // Seed immediately from localStorage cache on cold boot and refresh once in background
    const localCached = offlineCacheService.getMemberFromOfflineCache(uid);
    if (localCached && !isVerifiedSuperAccount && !schoolMemberRefreshedThisSession.has(uid)) {
      schoolMemberCache[uid] = localCached;
      schoolMemberRefreshedThisSession.add(uid);
      // Quiet background refresh so removed teachers lose stale access & newly invited teachers claim their school
      getDoc(doc(db, 'schoolMembers', uid))
        .then(async (snap) => {
          if (snap.exists()) {
            const fresh = snap.data() as SchoolMember;
            if (fresh.schoolId?.startsWith('personal_') && currentUser.emailVerified) {
              const claimed = await fitnessService.claimPendingSchoolInvite(
                uid,
                normalizedAuthEmail,
                currentUser.emailVerified,
                currentUser.displayName
              );
              if (claimed) return;
            }
            schoolMemberCache[uid] = fresh;
            offlineCacheService.saveMemberToOfflineCache(uid, fresh);
          } else {
            delete schoolMemberCache[uid];
            offlineCacheService.clearMemberFromOfflineCache(uid);
            if (currentUser.emailVerified && normalizedAuthEmail) {
              await fitnessService.claimPendingSchoolInvite(
                uid,
                normalizedAuthEmail,
                currentUser.emailVerified,
                currentUser.displayName
              );
            }
          }
        })
        .catch(() => {});
      return localCached;
    }

    if (schoolMemberInFlight[uid]) {
      return schoolMemberInFlight[uid]!;
    }
    const fetchPromise = (async (): Promise<SchoolMember | null> => {
      try {
        const docSnap = await getDoc(doc(db, 'schoolMembers', uid));
        if (docSnap.exists()) {
          const res = docSnap.data() as SchoolMember;
          // If user only has a personal workspace doc so far, check if a school invited them later
          if (res.schoolId?.startsWith('personal_') && currentUser.emailVerified && normalizedAuthEmail) {
            const claimed = await fitnessService.claimPendingSchoolInvite(
              uid,
              normalizedAuthEmail,
              currentUser.emailVerified,
              currentUser.displayName
            );
            if (claimed) return claimed;
          }
          schoolMemberCache[uid] = res;
          offlineCacheService.saveMemberToOfflineCache(uid, res);
          return res;
        }

        // Check if there is an invited record with matching email (requires verified email per Firestore rules)
        if (currentUser.emailVerified && normalizedAuthEmail) {
          const claimed = await fitnessService.claimPendingSchoolInvite(
            uid,
            currentUser.email,
            currentUser.emailVerified,
            currentUser.displayName
          );
          if (claimed) {
            return claimed;
          }
        }

        // Check users/{uid}
        const userSnap = await getDoc(doc(db, 'users', uid));
        if (userSnap.exists()) {
          const uData = userSnap.data();
          if (uData.schoolId && !uData.schoolId.startsWith('personal_')) {
            // Verify user is still owner of school or school exists before re-creating
            const schoolSnap = await getDoc(doc(db, 'schools', uData.schoolId));
            const isSchoolAdmin = schoolSnap.exists() && schoolSnap.data()?.adminId === uid;
            
            if (isSchoolAdmin) {
              const memberRecord: SchoolMember = {
                uid: uid,
                schoolId: uData.schoolId,
                role: 'admin',
                displayName: uData.displayName || currentUser.displayName || 'School Admin',
                email: uData.email || normalizedAuthEmail,
                schoolName: uData.schoolName || '',
                schoolLogo: uData.schoolLogo || ''
              };
              await setDoc(doc(db, 'schoolMembers', uid), memberRecord, { merge: true });
              schoolMemberCache[uid] = memberRecord;
              offlineCacheService.saveMemberToOfflineCache(uid, memberRecord);
              return memberRecord;
            }
          }
        }

        const fallbackRecord: SchoolMember = {
          uid: uid,
          schoolId: `personal_${uid}`,
          role: 'teacher',
          displayName: currentUser.displayName || 'Teacher',
          email: normalizedAuthEmail
        };
        schoolMemberCache[uid] = fallbackRecord;
        offlineCacheService.saveMemberToOfflineCache(uid, fallbackRecord);
        return fallbackRecord;
      } catch (err) {
        logError(err, 'error', { context: 'getSchoolMember failed', uid });
        return null;
      } finally {
        delete schoolMemberInFlight[uid];
      }
    })();

    schoolMemberInFlight[uid] = fetchPromise;
    return fetchPromise;
  },

  addTeamMember: async (member: SchoolMember) => {
    try {
      await setDoc(doc(db, 'schoolMembers', member.uid), member);
      schoolMemberCache[member.uid] = member;
    } catch (err) {
      logError(err, 'error', { context: 'addTeamMember failed', memberUid: member.uid });
      throw err;
    }
  },

  updateSchoolMemberRole: async (memberUid: string, schoolId: string, newRole: 'teacher' | 'admin'): Promise<void> => {
    const path = `schoolMembers/${memberUid}`;
    try {
      await setDoc(
        doc(db, 'schoolMembers', memberUid),
        { role: newRole, schoolId },
        { merge: true }
      );
      if (schoolMemberCache[memberUid]) {
        schoolMemberCache[memberUid] = { ...schoolMemberCache[memberUid]!, role: newRole };
      }
      if (auth.currentUser?.uid === memberUid && schoolMemberCache[memberUid]) {
        offlineCacheService.saveMemberToOfflineCache(memberUid, schoolMemberCache[memberUid]!);
      }
      if (!memberUid.startsWith('pending_')) {
        try {
          await setDoc(doc(db, 'users', memberUid), { role: newRole }, { merge: true });
        } catch (e) {
          console.warn('Notice syncing user role on users doc:', e);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  getSchoolMembers: async (schoolId: string): Promise<SchoolMember[]> => {
    if (!auth.currentUser) return [];
    try {
      const q = query(collection(db, 'schoolMembers'), where('schoolId', '==', schoolId));
      const snapshot = await getDocs(q);
      return snapshot.docs.map(doc => doc.data() as SchoolMember);
    } catch (err) {
      logError(err, 'error', { context: 'getSchoolMembers failed', schoolId });
      return [];
    }
  },

  // Students
  saveStudent: async (student: Student) => {
    const path = `students/${student.id}`;
    if (!student.schoolId) {
      student.schoolId = `personal_${student.teacherId}`;
    }

    // Save to offline local storage immediately
    offlineCacheService.saveStudentOffline(student);

    // If authenticated & online, save to Firestore
    if (auth.currentUser && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        await setDoc(doc(db, 'students', student.id), student);
      } catch (err) {
        console.warn('Firestore save failed, preserved in offline queue:', err);
      }
    }
  },

  bulkSaveStudents: async (students: Student[]) => {
    // Save all to local offline cache
    students.forEach(student => {
      offlineCacheService.saveStudentOffline(student);
    });

    if (auth.currentUser && (typeof navigator === 'undefined' || navigator.onLine)) {
      const promises = students.map(student => setDoc(doc(db, 'students', student.id), student));
      try {
        await Promise.all(promises);
      } catch (err) {
        console.warn('Bulk Firestore write failed, preserved in offline queue:', err);
      }
    }
  },
  
  isSuperAdmin: () => {
    return isBrandSuperAdmin(auth.currentUser?.email);
  },

  getAllSchools: async (): Promise<School[]> => {
    if (!auth.currentUser) return [];
    try {
      const snapshot = await getDocs(collection(db, 'schools'));
      return snapshot.docs.map(doc => doc.data() as School);
    } catch (err) {
      logError(err, 'error', { context: 'getAllSchools failed' });
      return [];
    }
  },

  getAllRegisteredUsers: async (): Promise<any[]> => {
    if (!auth.currentUser) return [];
    try {
      const [
        usersSnap,
        membersSnap,
        schoolsSnap,
        progsSnap,
        loginSnap,
        usageSnap,
        feedbackSnap,
        tournamentsSnap
      ] = await Promise.all([
        getDocs(collection(db, 'users')).catch(() => null),
        getDocs(collection(db, 'schoolMembers')).catch(() => null),
        getDocs(collection(db, 'schools')).catch(() => null),
        getDocs(collection(db, 'academic_programs')).catch(() => null),
        getDocs(query(collection(db, 'login_activity'), orderBy('timestamp', 'desc'), limit(1000))).catch(() => null),
        getDocs(query(collection(db, 'usage_events'), orderBy('timestamp', 'desc'), limit(1000))).catch(() => null),
        getDocs(query(collection(db, 'teacher_feedback'), orderBy('createdAt', 'desc'), limit(200))).catch(() => null),
        getDocs(collection(db, 'tournaments')).catch(() => null)
      ]);

      return reconcileRegisteredUsers({
        users: usersSnap ? usersSnap.docs.map(d => ({ uid: d.id, ...d.data() })) : [],
        schoolMembers: membersSnap ? membersSnap.docs.map(d => ({ uid: d.id, ...d.data() })) : [],
        schools: schoolsSnap ? schoolsSnap.docs.map(d => ({ id: d.id, ...d.data() })) : [],
        academicPrograms: progsSnap ? progsSnap.docs.map(d => ({ id: d.id, ...d.data() })) : [],
        loginActivity: loginSnap ? loginSnap.docs.map(d => ({ id: d.id, ...d.data() })) : [],
        usageEvents: usageSnap ? usageSnap.docs.map(d => ({ id: d.id, ...d.data() })) : [],
        feedbackList: feedbackSnap ? feedbackSnap.docs.map(d => ({ id: d.id, ...d.data() })) : [],
        tournaments: tournamentsSnap ? tournamentsSnap.docs.map(d => ({ id: d.id, ...d.data() })) : []
      });
    } catch (err) {
      logError(err, 'error', { context: 'getAllRegisteredUsers failed' });
      return [];
    }
  },

  getAllAcademicPrograms: async (): Promise<any[]> => {
    if (!auth.currentUser) return [];
    try {
      const snapshot = await getDocs(collection(db, 'academic_programs'));
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (err) {
      logError(err, 'error', { context: 'getAllAcademicPrograms failed' });
      return [];
    }
  },

  getStudents: async (teacherId: string, schoolId?: string, isAdmin = false): Promise<Student[]> => {
    const effectiveSchoolId = schoolId || (teacherId ? `personal_${teacherId}` : undefined);
    if (!auth.currentUser) {
      return offlineCacheService.getStudentsFromOfflineCache(effectiveSchoolId);
    }
    try {
      let data: Student[] = [];

      const scopeIds = ownRegisterScopeIds(teacherId, effectiveSchoolId);
      const scopeGroups = await Promise.all(scopeIds.map(async (scopeId) => {
        try {
          const snap = await getDocs(query(collection(db, 'students'), where('schoolId', '==', scopeId)));
          return snap.docs.map((doc: any) => doc.data() as Student);
        } catch {
          return [] as Student[];
        }
      }));
      data = mergeRecordsById(scopeGroups);

      if (effectiveSchoolId && !effectiveSchoolId.startsWith('personal_')) {
        syncSchoolRegistrationCount(effectiveSchoolId, schoolCache[effectiveSchoolId]?.name || '', data.length).catch(() => {});
      }

      if (data.length > 0) {
        offlineCacheService.saveStudentsToOfflineCache(data);
        return data;
      }

      const cached = offlineCacheService.getStudentsFromOfflineCache(effectiveSchoolId);
      return cached && cached.length > 0 ? cached : data;
    } catch (err) {
      logError(err, 'error', { context: 'getStudents failed', teacherId, schoolId, isAdmin });
      const cached = offlineCacheService.getStudentsFromOfflineCache(effectiveSchoolId);
      return cached;
    }
  },

  deleteStudent: async (id: string, schoolId?: string) => {
    const studentPath = `students/${id}`;
    // Delete from local cache
    offlineCacheService.deleteStudentOffline(id);

    if (auth.currentUser && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        let q;
        if (schoolId) {
          q = query(collection(db, 'results'), where('schoolId', '==', schoolId), where('studentId', '==', id));
        } else {
          q = query(collection(db, 'results'), where('studentId', '==', id));
        }
        const snapshot = await getDocs(q);
        
        const deletePromises = snapshot.docs.map(docSnap => deleteDoc(doc(db, 'results', docSnap.id)));
        await Promise.all(deletePromises);
        await deleteDoc(doc(db, 'students', id));
      } catch (err) {
        console.warn('Firestore delete failed, queued offline:', err);
      }
    }
  },

  bulkDeleteStudents: async (studentIds: string[], schoolId?: string, onProgress?: (processed: number, total: number) => void) => {
    if (!studentIds || studentIds.length === 0) return;
    try {
      // Process in chunks of 25 using Firestore 'in' query for results
      const chunkSize = 25;
      let processed = 0;
      const total = studentIds.length;

      for (let i = 0; i < studentIds.length; i += chunkSize) {
        const chunk = studentIds.slice(i, i + chunkSize);
        
        // 1. Delete associated test results for chunk of students
        let resultsQuery;
        if (schoolId) {
          resultsQuery = query(collection(db, 'results'), where('schoolId', '==', schoolId), where('studentId', 'in', chunk));
        } else {
          resultsQuery = query(collection(db, 'results'), where('studentId', 'in', chunk));
        }

        const resultsSnap = await getDocs(resultsQuery);
        const resultDeletePromises = resultsSnap.docs.map(docSnap => deleteDoc(doc(db, 'results', docSnap.id)));
        await Promise.all(resultDeletePromises);

        // 2. Delete student docs
        const studentDeletePromises = chunk.map(id => deleteDoc(doc(db, 'students', id)));
        await Promise.all(studentDeletePromises);

        processed += chunk.length;
        if (onProgress) {
          onProgress(processed, total);
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'bulk_students_delete');
      throw err;
    }
  },

  // Teams
  saveTeam: async (team: Team) => {
    const path = `teams/${team.id}`;
    try {
      await setDoc(doc(db, 'teams', team.id), team);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  getTeams: async (teacherId: string, schoolId?: string, isAdmin = false): Promise<Team[]> => {
    if (!auth.currentUser) return [];
    try {
      let data: Team[] = [];
      const effectiveSchoolId = schoolId || (teacherId ? `personal_${teacherId}` : undefined);
      if (effectiveSchoolId) {
        const qSchool = query(collection(db, 'teams'), where('schoolId', '==', effectiveSchoolId));
        const snapSchool = await getDocs(qSchool);
        data = snapSchool.docs.map((doc: any) => doc.data() as Team);
      }

      if (data.length === 0 && teacherId && (!effectiveSchoolId || effectiveSchoolId.startsWith('personal_'))) {
        const qTeacher = query(collection(db, 'teams'), where('teacherId', '==', teacherId));
        const snapTeacher = await getDocs(qTeacher);
        data = snapTeacher.docs.map((doc: any) => doc.data() as Team);
      }

      return data;
    } catch (err) {
      logError(err, 'error', { context: 'getTeams failed', teacherId, schoolId, isAdmin });
      return [];
    }
  },

  // Results
  saveResult: async (result: FitnessResult) => {
    const path = `results/${result.id}`;
    // Default schoolId for records not specifically linked
    if (!result.schoolId) {
      result.schoolId = `personal_${result.teacherId}`;
    }
    try {
      await setDoc(doc(db, 'results', result.id), result);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  getRecentResults: async (teacherId: string, schoolId?: string, isAdmin = false, limitCount = 10): Promise<FitnessResult[]> => {
    if (!auth.currentUser) return [];
    try {
      let q;
      const effectiveSchoolId = schoolId || (teacherId ? `personal_${teacherId}` : undefined);
      if (effectiveSchoolId) {
        q = query(
          collection(db, 'results'), 
          where('schoolId', '==', effectiveSchoolId),
          orderBy('date', 'desc'),
          limit(limitCount)
        );
      } else {
        q = query(
          collection(db, 'results'), 
          where('teacherId', '==', teacherId),
          orderBy('date', 'desc'),
          limit(limitCount)
        );
      }
      const snapshot = await getDocs(q);
      return snapshot.docs.map((doc: any) => doc.data() as FitnessResult);
    } catch (err) {
      logError(err, 'error', { context: 'getRecentResults failed', teacherId, schoolId, isAdmin });
      return [];
    }
  },

  // Real-time listeners
  deleteResult: async (id: string) => {
    const path = `results/${id}`;
    try {
      await deleteDoc(doc(db, 'results', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  subscribeToResults: (teacherId: string, schoolId: string | undefined, isAdmin: boolean, callback: (results: FitnessResult[]) => void) => {
    const effectiveSchoolId = schoolId || `personal_${teacherId}`;
    const scopeIds = ownRegisterScopeIds(teacherId, effectiveSchoolId);
    const channelKey = `${teacherId}::${effectiveSchoolId}`;
    if (!resultsChannels[channelKey]) {
      resultsChannels[channelKey] = { callbacks: new Set(), unsubFirestore: null, lastData: null, hasSyncedFromServer: false };
    }
    const channel = resultsChannels[channelKey];
    channel.callbacks.add(callback);
    if (channel.lastData !== null && channel.lastData.length > 0) {
      callback(channel.lastData);
    } else {
      const cachedResults = offlineCacheService.getResultsFromOfflineCache(channelKey);
      if (cachedResults.length > 0) { channel.lastData = cachedResults; callback(cachedResults); }
    }
    if (!auth.currentUser) {
      callback([]);
      return () => { channel.callbacks.delete(callback); };
    }
    if (!channel.unsubFirestore) {
      // Existing baseline may sit under the real school id while the profile
      // resolves to personal (or reverse). Merge every own scope and only
      // emit after all scopes answered, so an empty first scope never
      // flashes "no baseline / add class" over an existing register.
      const byScope = new Map<string, FitnessResult[]>();
      const pending = new Set(scopeIds);
      const emit = () => {
        if (pending.size > 0) return;
        const results = mergeRecordsById([...byScope.values()]);
        results.sort((a: FitnessResult, b: FitnessResult) => new Date(b.date).getTime() - new Date(a.date).getTime());
        channel.lastData = results;
        channel.hasSyncedFromServer = true;
        offlineCacheService.saveResultsToOfflineCache(channelKey, results);
        channel.callbacks.forEach(cb => cb(results));
      };
      const unsubs = scopeIds.map((scopeId) => onSnapshot(
        query(collection(db, 'results'), where('schoolId', '==', scopeId), limit(5000)),
        (snapshot: any) => {
          byScope.set(scopeId, snapshot.docs.map((doc: any) => doc.data() as FitnessResult));
          pending.delete(scopeId);
          emit();
        },
        (error: any) => {
          console.warn("Firestore results subscription notice:", error?.message || error);
          if (!byScope.has(scopeId)) byScope.set(scopeId, []);
          pending.delete(scopeId);
          emit();
        }
      ));
      channel.unsubFirestore = () => unsubs.forEach((unsub) => unsub());
    }
    return () => {
      channel.callbacks.delete(callback);
      if (channel.callbacks.size === 0 && channel.unsubFirestore) {
        channel.unsubFirestore();
        channel.unsubFirestore = null;
        channel.lastData = null;
        channel.hasSyncedFromServer = false;
      }
    };
  },

  subscribeToStudentResults: (studentId: string, schoolId: string | undefined, callback: (results: FitnessResult[]) => void) => {
    if (!auth.currentUser) {
      callback([]);
      return () => {};
    }
    const effectiveSchoolId = schoolId || (auth.currentUser ? `personal_${auth.currentUser.uid}` : '');
    const q = query(
      collection(db, 'results'), 
      where('schoolId', '==', effectiveSchoolId),
      where('studentId', '==', studentId)
    );
    return onSnapshot(q, (snapshot: any) => {
      const results = snapshot.docs.map((doc: any) => doc.data() as FitnessResult);
      // Sort locally by date desc
      results.sort((a: FitnessResult, b: FitnessResult) => new Date(b.date).getTime() - new Date(a.date).getTime());
      callback(results);
    }, (error: any) => {
      console.warn("Firestore student results subscription notice:", error?.message || error);
    });
  },

  getAllSchoolResultsOnce: async (teacherId: string, schoolId?: string, isAdmin = false): Promise<FitnessResult[]> => {
    if (!auth.currentUser) return [];
    try {
      const effectiveSchoolId = schoolId || `personal_${teacherId}`;
      const groups = await Promise.all(ownRegisterScopeIds(teacherId, effectiveSchoolId).map(async (scopeId) => {
        try {
          const snapshot = await getDocs(query(collection(db, 'results'), where('schoolId', '==', scopeId)));
          return snapshot.docs.map((doc: any) => doc.data() as FitnessResult);
        } catch { return [] as FitnessResult[]; }
      }));
      const results = mergeRecordsById(groups);
      results.sort((a: FitnessResult, b: FitnessResult) => new Date(b.date).getTime() - new Date(a.date).getTime());
      return results;
    } catch (err) {
      logError(err, 'error', { context: 'getAllSchoolResultsOnce failed' });
      return [];
    }
  },

  subscribeToStudents: (teacherId: string, schoolId: string | undefined, isAdmin: boolean, callback: (students: Student[]) => void) => {
    // Privacy: logged out must never see a previous login's cached students
    // on a shared device. Empty list only; no cache read.
    if (!auth.currentUser) { callback([]); return () => {}; }
    const effectiveSchoolId = schoolId || `personal_${teacherId}`;
    const scopeIds = ownRegisterScopeIds(teacherId, effectiveSchoolId);
    const channelKey = `${teacherId}::${effectiveSchoolId}`;
    if (!studentsChannels[channelKey]) {
      studentsChannels[channelKey] = { callbacks: new Set(), unsubFirestore: null, lastData: null, hasSyncedFromServer: false };
    }
    const channel = studentsChannels[channelKey];
    channel.callbacks.add(callback);
    // Cached existing students may show instantly; an empty cache must not
    // end loading or flash Step 1 before Firestore scopes answer.
    if (channel.lastData !== null && channel.lastData.length > 0) {
      callback(channel.lastData);
    } else {
      const cachedStudents = offlineCacheService.getStudentsFromOfflineCache(effectiveSchoolId);
      if (cachedStudents.length > 0) { channel.lastData = cachedStudents; callback(cachedStudents); }
    }
    if (!channel.unsubFirestore) {
      const byScope = new Map<string, Student[]>();
      const pending = new Set(scopeIds);
      const emit = () => {
        if (pending.size > 0) return;
        const data = mergeRecordsById([...byScope.values()]);
        channel.lastData = data;
        channel.hasSyncedFromServer = true;
        offlineCacheService.saveStudentsToOfflineCache(data);
        if (!effectiveSchoolId.startsWith('personal_')) {
          const schoolCount = byScope.get(effectiveSchoolId)?.length ?? data.length;
          syncSchoolRegistrationCount(effectiveSchoolId, schoolCache[effectiveSchoolId]?.name || '', schoolCount).catch(() => {});
        }
        channel.callbacks.forEach(cb => cb(data));
      };
      const unsubs = scopeIds.map((scopeId) => onSnapshot(
        query(collection(db, 'students'), where('schoolId', '==', scopeId)),
        (snapshot: any) => {
          byScope.set(scopeId, snapshot.docs.map((doc: any) => doc.data() as Student));
          pending.delete(scopeId);
          emit();
        },
        (error: any) => {
          console.warn("Firestore students subscription notice (fallback to offline):", error?.message || error);
          if (!byScope.has(scopeId)) byScope.set(scopeId, []);
          pending.delete(scopeId);
          emit();
        }
      ));
      channel.unsubFirestore = () => unsubs.forEach((unsub) => unsub());
    }
    return () => {
      channel.callbacks.delete(callback);
      if (channel.callbacks.size === 0 && channel.unsubFirestore) {
        channel.unsubFirestore();
        channel.unsubFirestore = null;
        channel.lastData = null;
        channel.hasSyncedFromServer = false;
      }
    };
  },

  subscribeToTeams: (teacherId: string, schoolId: string | undefined, isAdmin: boolean, callback: (teams: Team[]) => void) => {
    if (!auth.currentUser) {
      callback([]);
      return () => {};
    }
    const effectiveSchoolId = schoolId || `personal_${teacherId}`;
    const q = query(collection(db, 'teams'), where('schoolId', '==', effectiveSchoolId));
    return onSnapshot(q, (snapshot: any) => {
      callback(snapshot.docs.map((doc: any) => doc.data() as Team));
    }, (error: any) => {
      console.warn("Firestore teams subscription notice:", error?.message || error);
    });
  },

  // Helper to match grade variations (e.g., '12', 'Grade 12', 'Class 12', 'XII', '12th')
  isGradeMatching: (studentGrade: string | number | undefined, targetGrade: string): boolean => {
    if (!studentGrade) return false;
    if (targetGrade === 'ALL' || targetGrade === 'all') return true;
    const sGrade = studentGrade.toString().trim().toUpperCase();
    const tGrade = targetGrade.toString().trim().toUpperCase();
    if (sGrade === tGrade) return true;

    const cleanS = sGrade.replace(/[^0-9]/g, '');
    const cleanT = tGrade.replace(/[^0-9]/g, '');
    if (cleanS && cleanT && cleanS === cleanT) return true;

    const romanMap: Record<string, string> = {
      'I': '1', 'II': '2', 'III': '3', 'IV': '4', 'V': '5',
      'VI': '6', 'VII': '7', 'VIII': '8', 'IX': '9', 'X': '10',
      'XI': '11', 'XII': '12', '11TH': '11', '12TH': '12'
    };
    const normS = romanMap[sGrade] || cleanS || sGrade;
    const normT = romanMap[tGrade] || cleanT || tGrade;
    return normS === normT;
  },

  // Helper to get battery by grade
  getBatteryForGrade: (grade: string | number): KIFTBattery | undefined => {
    if (grade === undefined || grade === null) return undefined;
    const strGrade = grade.toString().trim().toUpperCase();
    const cleanNum = strGrade.replace(/[^0-9]/g, '');

    // Exact grade array match or clean numeric grade match
    const matched = KIFT_BATTERIES.find(b => 
      b.grades.includes(strGrade) || 
      (cleanNum !== '' && b.grades.includes(cleanNum))
    );
    if (matched) return matched;

    // Roman numeral mapping for classes (e.g., 'XII' -> '12', 'XI' -> '11')
    const romanMap: Record<string, string> = {
      'I': '1', 'II': '2', 'III': '3', 'IV': '4', 'V': '5',
      'VI': '6', 'VII': '7', 'VIII': '8', 'IX': '9', 'X': '10',
      'XI': '11', 'XII': '12', '11TH': '11', '12TH': '12'
    };
    const mapped = romanMap[strGrade];
    if (mapped) {
      return KIFT_BATTERIES.find(b => b.grades.includes(mapped));
    }

    return undefined;
  },

  // CBSE Practical Assessments (30 Marks System)
  savePracticalAssessment: async (rawAssessment: PracticalAssessment) => {
    // Validate caps/decimals and recompute total+status; throws on bad marks.
    // Blank components stay null (not assessed), never saved as 0.
    const assessment = normalizePracticalAssessment(rawAssessment);
    if (!hasSavablePracticalMarks(assessment)) {
      throw new Error('No practical marks entered for this student — nothing to save.');
    }
    const path = `practical_assessments/${assessment.id}`;
    if (!assessment.schoolId) {
      assessment.schoolId = `personal_${assessment.teacherId}`;
    }
    // Local storage persistence
    try {
      const stored = localStorage.getItem('smartpe_practical_assessments') || '[]';
      const parsed: PracticalAssessment[] = JSON.parse(stored);
      const updated = [assessment, ...parsed.filter(p => p.id !== assessment.id)];
      localStorage.setItem('smartpe_practical_assessments', JSON.stringify(updated.slice(0, 1000)));
    } catch (e) {
      console.warn("Local practical storage write error:", e);
    }

    if (auth.currentUser && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        await setDoc(doc(db, 'practical_assessments', assessment.id), assessment);
      } catch (err) {
        console.warn('Firestore practical assessment save failed, cached locally:', err);
      }
    }
  },

  bulkSavePracticalAssessments: async (rawAssessments: PracticalAssessment[]) => {
    // Normalize/validate every record; untouched (all-blank) records are
    // dropped instead of being saved as 0. Throws on out-of-range marks.
    const assessments = rawAssessments
      .map(normalizePracticalAssessment)
      .filter(hasSavablePracticalMarks);
    try {
      const stored = localStorage.getItem('smartpe_practical_assessments') || '[]';
      const parsed: PracticalAssessment[] = JSON.parse(stored);
      const map = new Map<string, PracticalAssessment>();
      assessments.forEach(a => map.set(a.id, a));
      parsed.forEach(p => {
        if (!map.has(p.id)) map.set(p.id, p);
      });
      localStorage.setItem('smartpe_practical_assessments', JSON.stringify(Array.from(map.values()).slice(0, 1000)));
    } catch (e) {
      console.warn("Local practical bulk storage write error:", e);
    }

    if (auth.currentUser && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        const promises = assessments.map(a => setDoc(doc(db, 'practical_assessments', a.id), a));
        await Promise.all(promises);
      } catch (err) {
        console.warn('Firestore practical assessment bulk save failed:', err);
      }
    }
  },

  getPracticalAssessments: async (teacherId: string, schoolId?: string): Promise<PracticalAssessment[]> => {
    const effectiveSchoolId = schoolId || `personal_${teacherId}`;
    if (auth.currentUser) {
      try {
        const q = query(collection(db, 'practical_assessments'), where('schoolId', '==', effectiveSchoolId), limit(2000));
        const snapshot = await getDocs(q);
        const list = snapshot.docs.map(doc => doc.data() as PracticalAssessment);
        if (list.length > 0) {
          return list;
        }
      } catch (err) {
        console.warn('Firestore practical assessment fetch failed, reading local storage:', err);
      }
    }

    if (!auth.currentUser) return [];
    try {
      const stored = localStorage.getItem('smartpe_practical_assessments');
      if (stored) {
        const parsed: PracticalAssessment[] = JSON.parse(stored);
        return parsed.filter(p => p.schoolId === effectiveSchoolId);
      }
    } catch (e) { console.warn("Error reading local practical storage:", e); }
    return [];
  },

  deletePracticalAssessment: async (id: string) => {
    try {
      const stored = localStorage.getItem('smartpe_practical_assessments') || '[]';
      const parsed: PracticalAssessment[] = JSON.parse(stored);
      const filtered = parsed.filter(p => p.id !== id);
      localStorage.setItem('smartpe_practical_assessments', JSON.stringify(filtered));
    } catch (e) {
      console.warn("Error deleting from local practical storage:", e);
    }

    if (auth.currentUser && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        await deleteDoc(doc(db, 'practical_assessments', id));
      } catch (err) {
        console.warn("Error deleting practical assessment from Firestore:", err);
      }
    }
  },

  subscribeToPracticalAssessments: (teacherId: string, schoolId: string | undefined, callback: (assessments: PracticalAssessment[]) => void) => {
    if (!auth.currentUser) { callback([]); return () => {}; }
    const effectiveSchoolId = schoolId || `personal_${teacherId}`;
    // Initial school-scoped local read
    try {
      const stored = localStorage.getItem('smartpe_practical_assessments');
      if (stored) {
        const parsed: PracticalAssessment[] = JSON.parse(stored);
        callback(parsed.filter(p => p.schoolId === effectiveSchoolId));
      } else {
        callback([]);
      }
    } catch (e) {
      callback([]);
    }

    const q = query(collection(db, 'practical_assessments'), where('schoolId', '==', effectiveSchoolId), limit(2000));

    return onSnapshot(q, (snapshot: any) => {
      const data = snapshot.docs.map((doc: any) => doc.data() as PracticalAssessment);
      try {
        localStorage.setItem('smartpe_practical_assessments', JSON.stringify(data));
      } catch (e) {
        // ignore
      }
      callback(data);
    }, (error: any) => {
      console.warn("Firestore subscription error for practical_assessments:", error);
    });
  }
};
