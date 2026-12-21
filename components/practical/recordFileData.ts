import type {
  RecordFileSectionId,
  RecordFileSpread,
  YogaDiseaseId
} from './recordFileTypes.ts';
import {
  PRACTICAL_2_INTRO_SPREAD,
  YOGA_ASANAS,
  YOGA_DISEASES,
  buildPractical2Spreads,
  getDefaultSelectedAsanas
} from './recordFileYogaData.ts';
import { THEORY_EXTRA_SPREADS } from './recordFileTheoryData.ts';
import { buildPractical3SpreadsForGame } from './recordFileGamesData.ts';

export {
  PRACTICAL_2_INTRO_SPREAD,
  YOGA_ASANAS,
  YOGA_DISEASES,
  THEORY_EXTRA_SPREADS,
  getDefaultSelectedAsanas
};

export const RECORD_FILE_SECTIONS: {
  id: RecordFileSectionId;
  label: string;
  shortLabel: string;
  compulsory: boolean;
}[] = [
  { id: 'practical-1', label: 'Practical 1', shortLabel: 'Practical 1', compulsory: true },
  { id: 'practical-2', label: 'Practical 2', shortLabel: 'Practical 2', compulsory: true },
  { id: 'practical-3', label: 'Practical 3', shortLabel: 'Practical 3', compulsory: true },
  { id: 'theory-extra', label: 'Theory and Viva Extra', shortLabel: 'Theory & Viva Extra', compulsory: false }
];

export const RECORD_FILE_DRAFT_KEY = 'cbse_record_file_writing';

export const RECORD_FILE_NOTE_LINES = {
  heading: 'Compulsory Record File has only 3 practicals:',
  items: [
    'Practical 1 SAI Khelo India Fitness Tests Administration.',
    'Practical 2 Yoga asanas for lifestyle diseases.',
    'Practical 3 One IOA recognised sport or game.'
  ],
  extraLabel: 'Theory and Viva Extra',
  extraHeading: 'Theory and Viva Extra, Class 12 Unit 6. Not compulsory in Record File.',
  extraNoteLabel: 'Not compulsory in Record File. For Class 12 Theory Unit 6 and viva.',
  nonCompulsoryNote:
    'Note: Old AAHPER test, Barrow test, Senior Citizen test for 5 elderly members, 400 m track marking, and BMI family survey are not compulsory in the standard CBSE Record File.'
};

/**
 * PRACTICAL 1: SAI KHELO INDIA FITNESS TESTS ADMINISTRATION
 * Total spreads: 10 (1 intro + 9 unique tests). BMI is shown ONCE for both age groups.
 */
export const PRACTICAL_1_SPREADS: RecordFileSpread[] = [
  {
    id: 'p1-intro',
    sectionId: 'practical-1',
    shortTitle: 'Intro: Both Age Groups',
    title: 'Practical 1: SAI Khelo India Fitness Tests Administration',
    subtitle: 'Practical 1 · Overview of Both School Age Groups (Class 1–3 and Class 4–12)',
    groupTag: 'Introduction',
    aim: 'To understand, administer, and record the SAI Khelo India Fitness Test battery for school students across both age groups: Class 1 to 3 (Age 5 to 8 years) and Class 4 to 12 (Age 9 to 18+ years).',
    equipment: [
      'Clean flat playground or indoor hall with non-slip surface',
      'Weighing machine (kg) and height stadiometer (cm)',
      'Flamingo balance beam (50 cm × 3 cm × 4 cm) and plate tapping board (60 cm apart)',
      'Exercise mats, masking tape strip, sit and reach box',
      'Measuring tape (50 m), cones, whistle, and digital stopwatch (seconds)',
      'Clipboard, blank record sheet, and pen'
    ],
    procedure: [
      'Verify the age and class of each student and place them in the correct test group (5–8 years or 9–18+ years).',
      'Conduct a 5 to 8 minute general warm-up (light jogging and joint mobility) before starting physical tests.',
      'Explain and demonstrate each test clearly so every student knows the exact start and finish position.',
      'Record Body Mass Index (BMI) once for every student (common to both age groups).',
      'Conduct Group A tests (Flamingo Balance, Plate Tapping) for Class 1–3, and Group B tests (Partial Curl Up, Push Ups / Modified Push Ups, Sit and Reach, 50 m Dash, 600 m Run and Walk) for Class 4–12.',
      'Write all readings with exact units (cm, kg, seconds, repetitions) in the blank observation tables and match with the Fitness level table.'
    ],
    scoringHeading: 'Test Battery Summary (Both Age Groups)',
    normsTables: [
      {
        title: 'Group A: Class 1 to 3 (Age 5 to 8 years)',
        headers: ['S.No', 'Test Name', 'Fitness Component Measured', 'Unit'],
        rows: [
          ['1', 'Body Mass Index (BMI)', 'Body composition (height vs weight)', 'kg/m²'],
          ['2', 'Flamingo Balance Test', 'Static balance on one leg', 'falls in 60 seconds'],
          ['3', 'Plate Tapping Test', 'Limb movement speed and coordination', 'seconds (25 cycles / 50 taps)']
        ]
      },
      {
        title: 'Group B: Class 4 to 12 (Age 9 to 18+ years)',
        headers: ['S.No', 'Test Name', 'Fitness Component Measured', 'Unit'],
        rows: [
          ['1', 'Body Mass Index (BMI)', 'Body composition (same sheet as Group A)', 'kg/m²'],
          ['2', 'Partial Curl Up', 'Abdominal strength and endurance', 'repetitions'],
          ['3', 'Push Ups (Boys)', 'Upper body strength and endurance', 'repetitions'],
          ['4', 'Modified Push Ups (Girls)', 'Upper body strength and endurance', 'repetitions'],
          ['5', 'Sit and Reach Test', 'Lower back and hamstring flexibility', 'cm'],
          ['6', '50 m Dash (Standing Start)', 'Speed and acceleration', 'seconds'],
          ['7', '600 m Run and Walk', 'Heart and lung (cardiovascular) endurance', 'minutes & seconds']
        ],
        footnote: 'BMI is placed once in this record file and covers both age groups without duplication.'
      }
    ],
    observationTable: {
      title: 'Practical 1 Completion Record (Fill after each test)',
      columns: [
        { key: 'test', label: 'Test Name' },
        { key: 'date', label: 'Date Conducted', placeholder: 'DD/MM/YYYY' },
        { key: 'score', label: 'Best Score (with unit)' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: [
        'Body Mass Index (BMI)',
        'Flamingo Balance Test',
        'Plate Tapping Test',
        'Partial Curl Up',
        'Push Ups / Modified Push Ups',
        'Sit and Reach Test',
        '50 m Dash',
        '600 m Run and Walk'
      ]
    },
    resultLines: [
      'The student belongs to Age Group ________ (Class ________) and completed ________ out of ________ tests in the SAI Khelo India Fitness battery.',
      'Overall Fitness level recorded in the teacher checklist: ________.'
    ],
    safetyAndContraindications: [
      'Students must wear comfortable sports shoes (except barefoot for BMI, Flamingo, and Sit and Reach) and sports uniform.',
      'Avoid testing outdoors during extreme midday heat or on wet, slippery surfaces.',
      'Do not test any student with fever, dizziness, chest pain, asthma attack, or recent bone/joint injury.',
      'Keep drinking water and a basic first aid kit near the testing area.'
    ],
    vivaPoints: [
      { q: 'How many age groups are in the SAI Khelo India Fitness Test?', a: 'Two age groups: Class 1 to 3 (5–8 years) and Class 4 to 12 (9–18+ years).' },
      { q: 'Which test is common to both age groups?', a: 'Body Mass Index (BMI) is common to both age groups.' },
      { q: 'How many tests are conducted for Class 1 to 3?', a: 'Three tests: BMI, Flamingo Balance Test, and Plate Tapping Test.' },
      { q: 'How many tests does a Class 12 student perform?', a: 'Six core tests: BMI, Partial Curl Up, Push Ups (or Modified Push Ups for girls), Sit and Reach, 50 m Dash, and 600 m Run and Walk.' },
      { q: 'Why is warm-up important before fitness testing?', a: 'Warm-up raises muscle temperature, improves joint readiness, and reduces injury risk.' }
    ],
    diagram: {
      diagramKey: 'p1-intro',
      figNumber: 'Fig. 1.0',
      caption: 'Fig. 1.0 SAI Khelo India Fitness Test Battery Overview (Age 5–8 and 9–18+ Years)',
      alt: 'Diagram showing two age-group columns of the SAI Khelo India Fitness Test battery: Age 5 to 8 years with BMI, Flamingo Balance, and Plate Tapping; and Age 9 to 18 plus years with BMI, Partial Curl Up, Push Ups, Modified Push Ups, Sit and Reach, 50 m Dash, and 600 m Run and Walk.',
      drawInstructions: [
        'Draw a neat two-column chart using a ruler and dark pencil on the blank left page.',
        'Label Group A (Age 5–8 years) and Group B (Age 9–18+ years) with BMI linked to both.',
        'Write the exact measurement unit beside every test name.'
      ],
      labels: ['Age 5–8 Years', 'Age 9–18+ Years', 'Common Test: BMI', 'Units: cm, kg, seconds, repetitions']
    }
  },
  {
    id: 'p1-bmi',
    sectionId: 'practical-1',
    shortTitle: '1. Body Mass Index (BMI)',
    title: 'Body Mass Index (BMI)',
    subtitle: 'Practical 1 · Measures Body Composition · Both Age Groups: Class 1–3 (Age 5–8 yrs) & Class 4–12 (Age 9–18+ yrs)',
    groupTag: 'Both Age Groups (5–8 & 9–18+ yrs)',
    aim: 'To measure height (cm) and body weight (kg) and calculate Body Mass Index (BMI) to know the student’s body composition and healthy weight status.',
    equipment: [
      'Flat, hard floor surface',
      'Calibrated weighing scale (measuring in kg)',
      'Stadiometer or vertical wall height scale with a flat headpiece (measuring in cm)',
      'Recording sheet and pen'
    ],
    procedure: [
      'Ask the student to remove shoes, heavy jacket, belt, watch, and items from pockets.',
      'Measuring Height: Stand straight barefoot with heels together; heels, buttocks, and upper back touch the wall or stadiometer.',
      'Keep the head level looking straight ahead. Lower the flat headpiece gently to the top of the head and read height to the nearest 0.1 cm.',
      'Convert height from cm to metres (m) by dividing height in cm by 100.',
      'Measuring Weight: Set the weighing scale to zero. Ask the student to stand still in the centre with both feet flat and arms at the sides.',
      'Read the weight to the nearest 0.1 kg and calculate BMI using the formula below.'
    ],
    scoringHeading: 'Formula and Norms Table (Both Age Groups)',
    formulas: [
      {
        label: 'BMI Formula',
        expression: 'BMI = Weight (kg) ÷ [Height (m)]²',
        note: 'First convert height: Height (m) = Height (cm) ÷ 100. Example unit: kg/m².'
      }
    ],
    scoringNotes: [
      'This single BMI spread applies to both Class 1–3 (Age 5–8 years) and Class 4–12 (Age 9–18+ years). Do not copy BMI twice.',
      'Round the final BMI value to one decimal place (unit: kg/m²).'
    ],
    normsTables: [
      {
        title: 'Age-Wise BMI Reference Bands (kg/m²)',
        headers: ['Age (years)', 'Underweight', 'Healthy Weight', 'Overweight', 'Obese'],
        rows: [
          ['5 yrs (Class 1–3)', '< 13.6', '13.6 – 17.4', '17.5 – 19.2', '≥ 19.3'],
          ['6 yrs (Class 1–3)', '< 13.7', '13.7 – 17.8', '17.9 – 19.8', '≥ 19.9'],
          ['7 yrs (Class 1–3)', '< 13.9', '13.9 – 18.4', '18.5 – 20.7', '≥ 20.8'],
          ['8 yrs (Class 1–3)', '< 14.1', '14.1 – 19.1', '19.2 – 21.7', '≥ 21.8'],
          ['10 yrs (Class 4–12)', '< 14.7', '14.7 – 20.8', '20.9 – 23.9', '≥ 24.0'],
          ['12 yrs (Class 4–12)', '< 15.6', '15.6 – 22.4', '22.5 – 25.9', '≥ 26.0'],
          ['14 yrs (Class 4–12)', '< 16.8', '16.8 – 23.8', '23.9 – 27.5', '≥ 27.6'],
          ['16 yrs (Class 4–12)', '< 17.9', '17.9 – 24.7', '24.8 – 28.7', '≥ 28.8'],
          ['18+ yrs (Class 4–12)', '< 18.5', '18.5 – 24.9', '25.0 – 29.9', '≥ 30.0']
        ],
        footnote: 'General school reference (IAP/WHO). Final age-and-gender classification is checked in My school records.'
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank — Fill by Hand or Type)',
      columns: [
        { key: 'label', label: 'Entry' },
        { key: 'age', label: 'Age', unit: 'years', numeric: true, validationKind: 'age' },
        { key: 'weight', label: 'Weight', unit: 'kg', numeric: true, validationKind: 'weight' },
        { key: 'heightCm', label: 'Height', unit: 'cm', numeric: true, validationKind: 'height' },
        { key: 'heightM', label: 'Height', unit: 'm', numeric: true },
        { key: 'bmi', label: 'BMI', unit: 'kg/m²', numeric: true, validationKind: 'bmi' },
        { key: 'category', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1', 'Trial 2', 'Final Reading']
    },
    resultLines: [
      'Recorded Weight = ________ kg; Recorded Height = ________ cm (________ m).',
      'Calculated BMI = ________ kg/m². The student falls in the ________ BMI Fitness level.'
    ],
    safetyAndContraindications: [
      'Place the weighing scale on a level, hard floor — not on carpet or soft mat.',
      'Ensure the floor is dry so barefoot students do not slip.',
      'Record weight privately and avoid calling out a student’s weight in front of the class.'
    ],
    vivaPoints: [
      { q: 'What is the full form of BMI?', a: 'Body Mass Index.' },
      { q: 'Write the formula for BMI.', a: 'BMI = Weight in kg divided by Height in metres squared.' },
      { q: 'What is the unit of BMI?', a: 'kg/m² (kilograms per square metre).' },
      { q: 'What is the normal BMI range for an 18-year-old?', a: '18.5 to 24.9 kg/m².' },
      { q: 'How do you convert 160 cm into metres?', a: 'Divide by 100: 160 ÷ 100 = 1.60 m.' }
    ],
    diagram: {
      diagramKey: 'p1-bmi',
      figNumber: 'Fig. 1.1',
      caption: 'Fig. 1.1 Measuring Height (Stadiometer) and Weight (Weighing Scale) for BMI',
      alt: 'Two-part line diagram showing height measurement against a vertical stadiometer in cm with a flat headpiece, and weight measurement standing barefoot on a weighing scale in kg.',
      drawInstructions: [
        'Draw a student standing straight beside a vertical stadiometer (left) and on a weighing scale (right).',
        'Label Stadiometer (cm), Flat Headpiece, Eye Level, Barefoot Heels, and Weighing Scale (kg).',
        'Write the BMI formula box neatly below the sketch.'
      ],
      labels: ['Stadiometer (cm)', 'Flat Headpiece', 'Eye Level Line', 'Heels Touching Wall', 'Weighing Scale (kg)', 'Both Age Groups']
    }
  },
  {
    id: 'p1-flamingo',
    sectionId: 'practical-1',
    shortTitle: '2. Flamingo Balance Test',
    title: 'Flamingo Balance Test',
    subtitle: 'Practical 1 · Measures Static Balance · Class 1 to 3 (Age 5 to 8 years)',
    groupTag: 'Class 1–3 (Age 5–8 yrs)',
    aim: 'To test the ability to balance on one leg on a narrow beam for 60 seconds and check static balance and leg strength.',
    equipment: [
      'Flamingo balance beam: 50 cm long, 3 cm wide, 4 cm high (metal or wood with non-slip surface)',
      'Digital stopwatch (seconds)',
      'Soft safety mat placed around the beam',
      'Recording sheet and pen'
    ],
    procedure: [
      'Place the balance beam firmly on a flat floor surrounded by a safety mat.',
      'The student stands barefoot on the beam using the preferred leg (may hold the teacher’s hand briefly to get steady).',
      'Bend the free leg at the knee and hold the foot from behind with the hand on the same side (like a flamingo).',
      'Start the stopwatch as soon as the student releases support and balances alone.',
      'Pause the stopwatch every time the student loses balance — touches the floor with any body part, lets go of the held foot, or steps off the beam. Count 1 fall.',
      'Restart timing once the student balances again. Continue until 60 seconds of total balance time are completed.'
    ],
    scoringHeading: 'Scoring and Fitness level Table',
    scoringNotes: [
      'Count the total number of falls (loss of balance) in 60 seconds of cumulative balancing.',
      'Fewer falls mean a better static balance score (unit: falls in 60 seconds).',
      'If a student falls more than 15 times in the first 30 seconds, stop the test and record the score as 0 (test terminated).'
    ],
    normsTables: [
      {
        title: 'Flamingo Balance Fitness level (Falls in 60 seconds — Lower is Better)',
        headers: ['Fitness level', 'Falls in 60 seconds', 'Remarks'],
        rows: [
          ['L7 – Sports Fit', '0 – 1 fall', 'Excellent static balance'],
          ['L6 – Athletic', '2 – 3 falls', 'Very strong balance'],
          ['L5 – Very Good', '4 – 5 falls', 'Above average control'],
          ['L4 – Good', '6 – 7 falls', 'Satisfactory balance'],
          ['L3 – Can Do Better', '8 – 10 falls', 'Needs regular practice'],
          ['L2 – Must Improve', '11 – 14 falls', 'Below average balance'],
          ['L1 – Work Harder', '15+ falls (or >15 in 30 s)', 'Stop test if >15 in first 30 s']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'leg', label: 'Preferred Leg (L/R)' },
        { key: 'falls', label: 'Number of Falls', unit: 'falls', numeric: true, validationKind: 'flamingo' },
        { key: 'time', label: 'Total Time', unit: 'seconds', numeric: true, validationKind: 'seconds' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Practice Trial', 'Final Trial (60 seconds)']
    },
    resultLines: [
      'The student had ________ falls during 60 seconds of balancing on the ________ leg.',
      'The student’s static balance Fitness level is ________.'
    ],
    safetyAndContraindications: [
      'Always stand close beside the student to catch them if they slip.',
      'Place soft mats around the beam and test barefoot so the foot grips better.',
      'Do not test a student with an ankle sprain, knee injury, or ear-balance problem.'
    ],
    vivaPoints: [
      { q: 'Which age group performs the Flamingo Balance Test?', a: 'Class 1 to 3 (Age 5 to 8 years).' },
      { q: 'What does the Flamingo Balance Test measure?', a: 'Static balance (ability to balance smoothly on a single leg).' },
      { q: 'What are the standard dimensions of the Flamingo beam?', a: '50 cm long, 3 cm wide, and 4 cm high.' },
      { q: 'For how many seconds is the test timed?', a: '60 seconds (1 minute) of total balanced time.' },
      { q: 'When is the test stopped early?', a: 'If the student has more than 15 falls in the first 30 seconds.' }
    ],
    diagram: {
      diagramKey: 'p1-flamingo',
      figNumber: 'Fig. 1.2',
      caption: 'Fig. 1.2 Flamingo Balance Test (50 cm × 3 cm × 4 cm Beam)',
      alt: 'Line diagram of a student standing on one foot on a 50 cm by 3 cm by 4 cm balance beam, holding the opposite bent foot behind with the same-side hand, with free arm extended for balance and a stopwatch icon showing 60 seconds.',
      drawInstructions: [
        'Draw a narrow raised beam at the bottom and mark its dimensions: 50 cm long × 3 cm wide × 4 cm high.',
        'Draw the child standing on one foot, bending the other knee backward and holding the foot.',
        'Label Free Arm for Balance, Held Foot, Supporting Leg, Beam, and Stopwatch (60 seconds).'
      ],
      labels: ['Free Arm (Balance)', 'Bent Knee & Held Foot', 'Supporting Leg', 'Beam: 50 cm × 3 cm × 4 cm', 'Safety Mat', 'Stopwatch: 60 s']
    }
  },
  {
    id: 'p1-plate-tapping',
    sectionId: 'practical-1',
    shortTitle: '3. Plate Tapping Test',
    title: 'Plate Tapping Test',
    subtitle: 'Practical 1 · Measures Speed & Coordination of Limb Movement · Class 1 to 3 (Age 5 to 8 years)',
    groupTag: 'Class 1–3 (Age 5–8 yrs)',
    aim: 'To measure the speed and coordination of upper-limb (hand and arm) movement by tapping two discs 25 cycles (50 taps) in the shortest possible time.',
    equipment: [
      'Height-adjustable flat table (adjusted just below waist level)',
      'Two yellow circular discs of 20 cm diameter fixed on the table with inner edges 60 cm apart (centres 80 cm apart)',
      'One rectangular plate (30 cm × 20 cm) placed equally between the two discs',
      'Digital stopwatch (measuring in seconds)'
    ],
    procedure: [
      'Adjust the table height so the student stands comfortably with elbows slightly bent and feet slightly apart.',
      'Fix the two 20 cm discs so their discs are 60 cm apart (centres 80 cm apart) with the 30 cm × 20 cm rectangle in the exact centre.',
      'Ask the student to place their non-preferred hand flat on the centre rectangular plate (it must stay there throughout).',
      'Place the preferred hand on Disc A (opposite side, crossing over the non-preferred hand).',
      'On the signal “Ready, GO!”, start the stopwatch. The student moves the preferred hand back and forth over the centre hand, tapping Disc A and Disc B as fast as possible.',
      'One cycle = tap Disc A + tap Disc B (2 taps). Complete 25 full cycles (50 total taps) and stop the stopwatch immediately on the 50th tap.'
    ],
    scoringHeading: 'Scoring and Fitness level Table',
    scoringNotes: [
      'Total required work: 25 full cycles = 50 taps (discs 60 cm apart).',
      'Score = total time taken to finish 25 cycles (50 taps), measured in seconds (to nearest 0.1 second).',
      'Lower time in seconds means faster hand-eye speed and coordination. Give 2 trials and record the better (lower) time.'
    ],
    normsTables: [
      {
        title: 'Plate Tapping Fitness level — Time in seconds for 25 cycles / 50 taps (Lower is Better)',
        headers: ['Age (yrs)', 'Good (L4)', 'Very Good (L5)', 'Athletic (L6)', 'Sports Fit (L7)'],
        rows: [
          ['5 yrs (Boys / Girls)', '23.0 / 24.0 s', '20.0 / 21.0 s', '17.0 / 18.0 s', '≤ 17.0 / 18.0 s'],
          ['6 yrs (Boys / Girls)', '21.0 / 22.0 s', '18.5 / 19.0 s', '16.0 / 16.5 s', '≤ 16.0 / 16.5 s'],
          ['7 yrs (Boys / Girls)', '19.0 / 19.5 s', '16.5 / 17.0 s', '14.5 / 15.0 s', '≤ 14.5 / 15.0 s'],
          ['8 yrs (Boys / Girls)', '17.0 / 17.5 s', '15.0 / 15.5 s', '13.0 / 13.5 s', '≤ 13.0 / 13.5 s']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'cycles', label: 'Cycles / Taps' },
        { key: 'time', label: 'Time Taken', unit: 'seconds', numeric: true, validationKind: 'plate_tapping' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1 (25 cycles / 50 taps)', 'Trial 2 (25 cycles / 50 taps)', 'Best Time (Lower)']
    },
    resultLines: [
      'The student completed 25 cycles (50 taps) in a best time of ________ seconds.',
      'The student’s upper-limb speed Fitness level is ________.'
    ],
    safetyAndContraindications: [
      'Fix the discs firmly with tape or velcro so they do not slip during rapid tapping.',
      'Ensure the table does not wobble and has smooth, rounded edges.',
      'Skip this test if the student has a wrist, hand, or shoulder injury.'
    ],
    vivaPoints: [
      { q: 'What is the distance between the two discs in Plate Tapping?', a: 'The discs are placed 60 cm apart (centres 80 cm apart).' },
      { q: 'How many cycles and total taps are completed?', a: '25 full cycles, which equals 50 taps.' },
      { q: 'What is the unit of scoring for Plate Tapping?', a: 'Time in seconds.' },
      { q: 'Where is the non-preferred hand placed?', a: 'Flat and stationary on the central rectangular plate (30 cm × 20 cm).' },
      { q: 'What does the Plate Tapping Test measure?', a: 'Speed and coordination of limb (arm and hand) movement.' }
    ],
    diagram: {
      diagramKey: 'p1-plate-tapping',
      figNumber: 'Fig. 1.3',
      caption: 'Fig. 1.3 Plate Tapping Test Table Layout (Discs 60 cm Apart, 25 Cycles = 50 Taps)',
      alt: 'Top-view diagram of the Plate Tapping table showing two 20 cm circular discs A and B placed 60 cm apart with a 30 by 20 cm centre rectangle, non-preferred hand on centre, and curved back-and-forth arrow for preferred hand showing 25 cycles equals 50 taps.',
      drawInstructions: [
        'Draw a top view of a flat table with two circles (20 cm diameter) and one centre rectangle (30 × 20 cm).',
        'Mark the distance line between the two discs clearly as 60 cm apart (centres 80 cm).',
        'Show a double-headed curved arrow over the centre rectangle for 25 cycles (50 taps).'
      ],
      labels: ['Disc A (Ø 20 cm)', 'Disc B (Ø 20 cm)', 'Centre Plate (30 × 20 cm)', '60 cm Apart (80 cm Centres)', 'Preferred Hand: 25 Cycles / 50 Taps']
    }
  },
  {
    id: 'p1-partial-curl-up',
    sectionId: 'practical-1',
    shortTitle: '4. Partial Curl Up',
    title: 'Partial Curl Up Test',
    subtitle: 'Practical 1 · Measures Abdominal Strength & Endurance · Class 4 to 12 (Age 9 to 18+ years)',
    groupTag: 'Class 4–12 (Age 9–18+ yrs)',
    aim: 'To measure the abdominal muscular strength and endurance of a student using controlled partial curl-ups in 30 seconds.',
    equipment: [
      'Flat, clean cushioned exercise mat',
      'Two parallel tape strips placed 15 cm (6 inches) apart — or 10 cm (4.5 inches) for younger students under 10 years',
      'Digital stopwatch (seconds) and recording sheet'
    ],
    procedure: [
      'Lie flat on the back on the mat with knees bent at about 90° and feet flat on the floor, shoulder-width apart (do not hold or anchor feet).',
      'Keep arms straight beside the body, palms facing down on the mat, with fingertips touching the first tape strip.',
      'On the signal “Start”, curl the head and upper shoulders smoothly off the mat, keeping heels in contact with the floor.',
      'Slide the fingertips forward across the mat until they touch the second tape strip (15 cm away).',
      'Lower the upper back smoothly back down until the shoulder blades touch the mat — this counts as 1 complete repetition.',
      'Continue at a steady rhythm for 30 seconds (no bouncing or pulling the neck). Count all valid repetitions.'
    ],
    scoringHeading: 'Scoring and Fitness level Table',
    scoringNotes: [
      'Record the total number of correct partial curl-ups completed in 30 seconds (unit: repetitions).',
      'Higher repetitions indicate better abdominal endurance. Pause is allowed briefly, no jerky swinging.'
    ],
    normsTables: [
      {
        title: 'Partial Curl Up Fitness level (Repetitions — Higher is Better)',
        headers: ['Age (yrs)', 'Good (L4)', 'Very Good (L5)', 'Athletic (L6)', 'Sports Fit (L7)'],
        rows: [
          ['10 yrs (Boys / Girls)', '19 / 17 reps', '24 / 22 reps', '30 / 27 reps', '36+ / 33+ reps'],
          ['12 yrs (Boys / Girls)', '23 / 20 reps', '29 / 25 reps', '35 / 31 reps', '42+ / 37+ reps'],
          ['14 yrs (Boys / Girls)', '27 / 23 reps', '34 / 29 reps', '41 / 35 reps', '48+ / 41+ reps'],
          ['16 yrs (Boys / Girls)', '31 / 25 reps', '38 / 31 reps', '45 / 38 reps', '52+ / 45+ reps'],
          ['17 yrs (Boys / Girls)', '32 / 26 reps', '40 / 32 reps', '47 / 39 reps', '55+ / 46+ reps'],
          ['18+ yrs (Boys / Girls)', '34 / 27 reps', '42 / 33 reps', '49 / 40 reps', '57+ / 48+ reps']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'time', label: 'Duration', unit: 'seconds', numeric: true, validationKind: 'seconds' },
        { key: 'reps', label: 'Completed Curl-Ups', unit: 'repetitions', numeric: true, validationKind: 'curlups' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1 (30 seconds)', 'Final Score']
    },
    resultLines: [
      'The student completed ________ valid partial curl-ups in ________ seconds.',
      'The student’s abdominal endurance Fitness level is ________.'
    ],
    safetyAndContraindications: [
      'Breathe out while curling up and breathe in while lowering down — do not hold your breath.',
      'Never clasp hands behind the neck or jerk the head forward.',
      'Avoid this test if the student has lower back pain, hernia, or recent abdominal surgery.'
    ],
    vivaPoints: [
      { q: 'Which muscle group does the Partial Curl Up test?', a: 'Abdominal muscles (core endurance).' },
      { q: 'Should the feet be held down by a partner?', a: 'No, the feet remain flat and unanchored on the mat.' },
      { q: 'How far apart are the two parallel strips on the mat?', a: '6 inches (15 cm) apart for seniors.' },
      { q: 'What is the angle at the knees in the start position?', a: 'Approximately 90 degrees.' },
      { q: 'What is the unit of score for Partial Curl Up?', a: 'Number of completed repetitions.' }
    ],
    diagram: {
      diagramKey: 'p1-partial-curl-up',
      figNumber: 'Fig. 1.4',
      caption: 'Fig. 1.4 Partial Curl Up — Start and Curl-Up Position (15 cm / 6 in Strip)',
      alt: 'Side-profile diagram showing start position lying flat on a mat with bent knees and fingers on strip 1, and finish position curling shoulders up with fingers reaching strip 2 spaced 15 cm (6 inches) ahead.',
      drawInstructions: [
        'Draw two side-view figures on a mat: Start Position (lying flat) and Up Position (shoulders lifted).',
        'Show knees bent at 90°, heels touching the mat, and straight arms sliding along the floor.',
        'Label Strip 1, Strip 2, and the 15 cm (6 inch) measurement line.'
      ],
      labels: ['Start Position (Flat)', 'Finish Position (Curled Up)', 'Knees Bent 90°', 'Strip 1 → Strip 2: 15 cm', 'Heels Flat on Mat']
    }
  },
  {
    id: 'p1-push-ups-boys',
    sectionId: 'practical-1',
    shortTitle: '5. Push Ups (Boys)',
    title: 'Push Ups Test (Boys)',
    subtitle: 'Practical 1 · Measures Upper Body Strength & Endurance · Class 4 to 12 Boys (Age 9 to 18+ years)',
    groupTag: 'Class 4–12 Boys (Age 9–18+ yrs)',
    aim: 'To measure the upper body muscular strength, stamina, and core stability of boys using standard straight-body push-ups.',
    equipment: [
      'Clean, flat floor or non-slip exercise mat',
      'Digital stopwatch (seconds) and recording sheet'
    ],
    procedure: [
      'Start Position: Assume a high plank position with hands slightly wider than shoulder-width, fingers pointing forward, arms straight, and toes resting on the mat.',
      'Keep the head, neck, back, hips, and legs in one straight line (do not sag the hips or lift the buttocks high).',
      'Lower the body smoothly by bending the elbows until the elbows reach a 90° angle and the upper arms are parallel to the floor.',
      'Push back up strongly by straightening the elbows until returning to the straight-arm start position. This counts as 1 repetition.',
      'Repeat continuously with steady breathing and proper body line until unable to keep good form (or time limit reached).',
      'Stop counting if the student fails to keep a straight back or does not reach 90° elbow bend on two consecutive tries.'
    ],
    scoringHeading: 'Scoring and Fitness level Table (Boys)',
    scoringNotes: [
      'Record the total number of correctly completed push-ups (unit: repetitions).',
      'Higher repetitions indicate stronger upper body strength and endurance.'
    ],
    normsTables: [
      {
        title: 'Push Ups Fitness level — Boys (Repetitions — Higher is Better)',
        headers: ['Age (yrs)', 'Good (L4)', 'Very Good (L5)', 'Athletic (L6)', 'Sports Fit (L7)'],
        rows: [
          ['10 yrs', '12 – 15 reps', '16 – 19 reps', '20 – 24 reps', '25+ reps'],
          ['12 yrs', '15 – 19 reps', '20 – 24 reps', '25 – 29 reps', '30+ reps'],
          ['14 yrs', '19 – 23 reps', '24 – 29 reps', '30 – 35 reps', '36+ reps'],
          ['16 yrs', '23 – 28 reps', '29 – 35 reps', '36 – 42 reps', '43+ reps'],
          ['17 yrs', '25 – 30 reps', '31 – 37 reps', '38 – 45 reps', '46+ reps'],
          ['18+ yrs', '26 – 32 reps', '33 – 39 reps', '40 – 47 reps', '48+ reps']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'reps', label: 'Valid Push-Ups', unit: 'repetitions', numeric: true, validationKind: 'pushups' },
        { key: 'level', label: 'Fitness level' },
        { key: 'remarks', label: 'Form Remarks' }
      ],
      rowLabels: ['Trial 1', 'Final Score']
    },
    resultLines: [
      'The student completed ________ valid standard push-ups.',
      'The student’s upper body strength Fitness level is ________.'
    ],
    safetyAndContraindications: [
      'Warm up wrists, shoulders, and arms before starting.',
      'Inhale while lowering the body and exhale while pushing up.',
      'Avoid if suffering from wrist sprain, elbow injury, shoulder pain, or high blood pressure.'
    ],
    vivaPoints: [
      { q: 'Which body parts are tested by Push Ups?', a: 'Upper body muscles: chest (pectorals), shoulders (deltoids), back of arms (triceps), and core.' },
      { q: 'How far must the elbows bend in a valid push-up?', a: 'To a 90-degree angle (upper arms parallel to the floor).' },
      { q: 'What body position must be kept throughout?', a: 'A straight line from head to heels with hips neither sagging nor raised.' },
      { q: 'What is the unit for scoring push-ups?', a: 'Number of valid repetitions.' },
      { q: 'Which points touch the mat during boys’ push-ups?', a: 'Both palms and the toes.' }
    ],
    diagram: {
      diagramKey: 'p1-push-ups-boys',
      figNumber: 'Fig. 1.5',
      caption: 'Fig. 1.5 Standard Push Ups (Boys) — Start Position and 90° Down Position',
      alt: 'Side-profile diagram of boys push-ups showing straight-body start position on hands and toes, and down position with elbows bent at 90 degrees and upper arms parallel to the floor.',
      drawInstructions: [
        'Draw two side-view figures: Up (Start) Position and Down (90° Elbow) Position.',
        'Draw a straight dashed line from head through shoulders and hips to heels.',
        'Label Straight Body Line, Palms Shoulder-Width, 90° Elbow Angle, and Toes on Mat.'
      ],
      labels: ['Start Position (Arms Straight)', 'Down Position (90° Elbow)', 'Straight Body Line', 'Palms Flat', 'Toes on Mat']
    }
  },
  {
    id: 'p1-modified-push-ups-girls',
    sectionId: 'practical-1',
    shortTitle: '6. Modified Push Ups (Girls)',
    title: 'Modified Push Ups Test (Girls)',
    subtitle: 'Practical 1 · Measures Upper Body Strength & Endurance · Class 4 to 12 Girls (Age 9 to 18+ years)',
    groupTag: 'Class 4–12 Girls (Age 9–18+ yrs)',
    aim: 'To measure upper body muscular strength, endurance, and trunk stability of girls using modified knee push-ups.',
    equipment: [
      'Clean, cushioned non-slip exercise mat',
      'Digital stopwatch (seconds) and recording sheet'
    ],
    procedure: [
      'Start Position: Place hands slightly wider than shoulder-width on the mat with arms straight and fingers pointing forward.',
      'Rest both knees comfortably on the mat with lower legs lifted slightly and ankles either relaxed or lightly crossed.',
      'Keep a straight line from the head through the shoulders and hips down to the knees (do not sag the lower back).',
      'Lower the chest toward the mat by bending the elbows to a 90° angle (upper arms parallel to the floor).',
      'Push back up smoothly until both arms are straight again. This counts as 1 valid repetition.',
      'Repeat continuously with steady breathing and proper alignment until unable to maintain form.'
    ],
    scoringHeading: 'Scoring and Fitness level Table (Girls)',
    scoringNotes: [
      'Record the total number of valid modified push-ups completed with correct form (unit: repetitions).',
      'Resting is permitted only in the up position; stop if back sags or elbow fails to reach 90° twice.'
    ],
    normsTables: [
      {
        title: 'Modified Push Ups Fitness level — Girls (Repetitions — Higher is Better)',
        headers: ['Age (yrs)', 'Good (L4)', 'Very Good (L5)', 'Athletic (L6)', 'Sports Fit (L7)'],
        rows: [
          ['10 yrs', '10 – 13 reps', '14 – 17 reps', '18 – 21 reps', '22+ reps'],
          ['12 yrs', '12 – 15 reps', '16 – 20 reps', '21 – 25 reps', '26+ reps'],
          ['14 yrs', '15 – 18 reps', '19 – 23 reps', '24 – 28 reps', '29+ reps'],
          ['16 yrs', '16 – 20 reps', '21 – 25 reps', '26 – 31 reps', '32+ reps'],
          ['17 yrs', '17 – 21 reps', '22 – 26 reps', '27 – 32 reps', '33+ reps'],
          ['18+ yrs', '18 – 22 reps', '23 – 27 reps', '28 – 33 reps', '34+ reps']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'reps', label: 'Valid Push-Ups', unit: 'repetitions', numeric: true, validationKind: 'pushups' },
        { key: 'level', label: 'Fitness level' },
        { key: 'remarks', label: 'Form Remarks' }
      ],
      rowLabels: ['Trial 1', 'Final Score']
    },
    resultLines: [
      'The student completed ________ valid modified push-ups.',
      'The student’s upper body strength Fitness level is ________.'
    ],
    safetyAndContraindications: [
      'Always use a padded mat underneath the knees to avoid knee soreness.',
      'Keep breathing steady; inhale going down, exhale pushing up.',
      'Avoid if experiencing wrist, shoulder, elbow, or knee injury.'
    ],
    vivaPoints: [
      { q: 'How does the Modified Push Up differ from the standard Push Up?', a: 'The knees rest on the mat instead of the toes, supporting part of the body weight.' },
      { q: 'Which body points form a straight line in Modified Push Ups?', a: 'Head, shoulders, hips, and knees form a straight line.' },
      { q: 'What elbow angle marks the lowest point of one repetition?', a: '90 degrees (upper arms parallel to the mat).' },
      { q: 'Why are modified push-ups used for girls in the SAI battery?', a: 'They give a fair and safe measure of upper body endurance matching lower average upper-body leverage.' },
      { q: 'What is the scoring unit?', a: 'Number of valid repetitions.' }
    ],
    diagram: {
      diagramKey: 'p1-modified-push-ups-girls',
      figNumber: 'Fig. 1.6',
      caption: 'Fig. 1.6 Modified Push Ups (Girls) — Knees on Mat & 90° Down Position',
      alt: 'Side-profile diagram of modified push-ups for girls showing knees resting on a mat, straight line from knees to shoulders, start position with straight arms, and down position with elbows bent at 90 degrees.',
      drawInstructions: [
        'Draw two side-view figures on a padded mat: Start (Up) Position and Down (90° Elbow) Position.',
        'Show both knees resting on the mat with feet lifted slightly behind.',
        'Label Straight Line (Knees to Shoulders), 90° Elbow Bend, Palms Flat, and Knees on Mat.'
      ],
      labels: ['Start Position (Up)', 'Down Position (90° Elbow)', 'Straight Line: Knees to Head', 'Knees on Padded Mat', 'Ankles Lifted']
    }
  },
  {
    id: 'p1-sit-and-reach',
    sectionId: 'practical-1',
    shortTitle: '7. Sit and Reach Test',
    title: 'Sit and Reach Test',
    subtitle: 'Practical 1 · Measures Lower Back & Hamstring Flexibility · Class 4 to 12 (Age 9 to 18+ years)',
    groupTag: 'Class 4–12 (Age 9–18+ yrs)',
    aim: 'To measure the flexibility of the lower back (lumbar spine) and hamstring muscles at the back of the thighs.',
    equipment: [
      'Standard Sit and Reach box with a top measuring ruler marked in cm',
      'Flat floor and exercise mat',
      'Recording sheet and pen'
    ],
    procedure: [
      'Do a light 3 to 5 minute warm-up before starting. Remove shoes.',
      'Sit on the floor with both legs stretched straight ahead and the soles of the feet placed flat against the Sit and Reach box.',
      'Keep both knees locked straight and flat against the floor (the teacher may place a gentle hand above the knees to prevent bending).',
      'Place one hand directly on top of the other, palms facing down, so both middle fingertips are aligned.',
      'Breathe out and reach slowly and smoothly forward along the measuring ruler as far as possible — do not jerk or bounce.',
      'Hold the farthest reach steadily for 2 full seconds. Read the distance in cm. Give 2 trials and record the best (highest) reading.'
    ],
    scoringHeading: 'Scoring and Fitness level Table',
    scoringNotes: [
      'Record the best distance reached to the nearest 0.5 cm or 1 cm (unit: cm).',
      'Note: If using a standard box where the foot line is set at 23 cm (or 15 cm), write the box zero-point in your observation table.',
      'Higher cm reading means better lower back and hamstring flexibility.'
    ],
    normsTables: [
      {
        title: 'Sit and Reach Fitness level (cm — Higher is Better)',
        headers: ['Age (yrs)', 'Good (L4)', 'Very Good (L5)', 'Athletic (L6)', 'Sports Fit (L7)'],
        rows: [
          ['10 yrs (Boys / Girls)', '20 / 23 cm', '24 / 27 cm', '29 / 31 cm', '33+ / 35+ cm'],
          ['12 yrs (Boys / Girls)', '22 / 25 cm', '26 / 29 cm', '31 / 34 cm', '35+ / 38+ cm'],
          ['14 yrs (Boys / Girls)', '25 / 28 cm', '30 / 32 cm', '35 / 37 cm', '39+ / 42+ cm'],
          ['16 yrs (Boys / Girls)', '27 / 30 cm', '32 / 35 cm', '37 / 39 cm', '42+ / 44+ cm'],
          ['17 yrs (Boys / Girls)', '28 / 31 cm', '33 / 36 cm', '38 / 40 cm', '43+ / 45+ cm'],
          ['18+ yrs (Boys / Girls)', '29 / 31 cm', '34 / 36 cm', '39 / 41 cm', '44+ / 46+ cm']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'distance', label: 'Distance Reached', unit: 'cm', numeric: true, validationKind: 'sit_reach' },
        { key: 'hold', label: 'Held 2 seconds? (Y/N)' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1', 'Trial 2', 'Best Reading (Higher)']
    },
    resultLines: [
      'The student’s best Sit and Reach distance was ________ cm.',
      'The student’s flexibility Fitness level is ________.'
    ],
    safetyAndContraindications: [
      'Never bounce or push the student’s back to force extra reach.',
      'Stop immediately if sharp pain is felt in the lower back or behind the knee.',
      'Avoid testing students with severe slip disc, sciatica, or acute hamstring tear.'
    ],
    vivaPoints: [
      { q: 'What does the Sit and Reach Test measure?', a: 'Flexibility of the lower back and hamstring muscles.' },
      { q: 'Why must knees stay straight and flat during the test?', a: 'Bending the knees stretches the hamstrings less and gives a false higher reading.' },
      { q: 'For how many seconds must the maximum reach be held?', a: 'At least 2 seconds.' },
      { q: 'How should the hands be placed while reaching forward?', a: 'One hand over the other, palms down, with fingertips aligned evenly.' },
      { q: 'What is the unit of measurement?', a: 'Centimetres (cm).' }
    ],
    diagram: {
      diagramKey: 'p1-sit-and-reach',
      figNumber: 'Fig. 1.7',
      caption: 'Fig. 1.7 Sit and Reach Test Box and Body Position (cm)',
      alt: 'Side-profile diagram of a student sitting barefoot with legs flat against a Sit and Reach box, knees locked straight, reaching both overlapped hands forward along the top centimetre ruler.',
      drawInstructions: [
        'Draw a side view of the student sitting on a mat facing a rectangular Sit and Reach box.',
        'Show both legs straight (no bend at knees), bare feet flat against the box, and arms reaching over the ruler.',
        'Label Measuring Ruler (cm), Overlapped Hands (Hold 2 s), Knees Straight, and Feet Flat Against Box.'
      ],
      labels: ['Ruler Scale (cm)', 'Hands Overlapped (Hold 2 s)', 'Knees Flat & Straight', 'Bare Feet Flat', 'Sit & Reach Box']
    }
  },
  {
    id: 'p1-50m-dash',
    sectionId: 'practical-1',
    shortTitle: '8. 50 m Dash',
    title: '50 m Dash (Standing Start)',
    subtitle: 'Practical 1 · Measures Speed & Acceleration · Class 4 to 12 (Age 9 to 18+ years)',
    groupTag: 'Class 4–12 (Age 9–18+ yrs)',
    aim: 'To determine the acceleration and running speed of a student over a 50-metre straight distance from a standing start.',
    equipment: [
      'Flat, clear, non-slip straight running area of at least 70 m (50 m run + 20 m stopping zone)',
      'Measuring tape and marking cones / chalk powder',
      'Digital stopwatch (seconds) and whistle or clapper'
    ],
    procedure: [
      'Measure and mark a straight 50 m distance with a clear Start Line and Finish Line using chalk and cones.',
      'Ensure at least 15–20 m of empty flat space beyond the Finish Line for safe slowing down.',
      'Do a thorough warm-up (jogging, dynamic leg swings, and 2 short practice strides).',
      'The student takes a standing start behind the Start Line (one foot forward, one foot slightly back, leaning slightly forward — do not touch the line).',
      'On the command “Are you ready? — GO!” (and downward arm wave), the student sprints at top speed all the way past the Finish Line without slowing early.',
      'The timer starts the stopwatch on “GO!” and stops it the exact moment the student’s chest (torso) crosses the Finish Line. Record time in seconds.'
    ],
    scoringHeading: 'Scoring and Fitness level Table',
    scoringNotes: [
      'Record the time taken to run 50 m to the nearest 0.1 second (or 0.01 second) — unit: seconds.',
      'Lower time means faster sprint speed. Give 1–2 trials with full rest; record the fastest (lowest) time.'
    ],
    normsTables: [
      {
        title: '50 m Dash Fitness level — Time in seconds (Lower is Better)',
        headers: ['Age (yrs)', 'Good (L4)', 'Very Good (L5)', 'Athletic (L6)', 'Sports Fit (L7)'],
        rows: [
          ['10 yrs (Boys / Girls)', '9.4 / 9.9 s', '8.8 / 9.2 s', '8.2 / 8.6 s', '≤ 7.6 / 8.0 s'],
          ['12 yrs (Boys / Girls)', '8.7 / 9.3 s', '8.1 / 8.7 s', '7.6 / 8.2 s', '≤ 7.1 / 7.6 s'],
          ['14 yrs (Boys / Girls)', '8.0 / 8.9 s', '7.5 / 8.3 s', '7.0 / 7.8 s', '≤ 6.6 / 7.3 s'],
          ['16 yrs (Boys / Girls)', '7.5 / 8.7 s', '7.0 / 8.1 s', '6.6 / 7.6 s', '≤ 6.2 / 7.1 s'],
          ['17 yrs (Boys / Girls)', '7.3 / 8.6 s', '6.9 / 8.0 s', '6.5 / 7.5 s', '≤ 6.1 / 7.0 s'],
          ['18+ yrs (Boys / Girls)', '7.2 / 8.5 s', '6.8 / 7.9 s', '6.4 / 7.4 s', '≤ 6.0 / 6.9 s']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'distance', label: 'Distance' },
        { key: 'time', label: 'Time Taken', unit: 'seconds', numeric: true, validationKind: 'sprint_50m' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1 (50 m)', 'Trial 2 (50 m)', 'Best Time (Lower)']
    },
    resultLines: [
      'The student ran 50 m in a best time of ________ seconds.',
      'The student’s speed Fitness level is ________.'
    ],
    safetyAndContraindications: [
      'Check the track for stones, holes, or water before sprinting.',
      'Keep 15–20 m clear run-out area after the finish line and keep spectators well outside the lanes.',
      'Do not test students with hamstring strain, ankle injury, knee pain, or breathing trouble.'
    ],
    vivaPoints: [
      { q: 'What does the 50 m Dash measure?', a: 'Acceleration and running speed.' },
      { q: 'Which start is used in the SAI Khelo India 50 m Dash?', a: 'Standing start (one foot behind the start line).' },
      { q: 'When should the stopwatch be stopped?', a: 'The exact instant the runner’s torso (chest) crosses the finish line.' },
      { q: 'Why is extra space kept after the 50 m finish line?', a: 'So runners can sprint at full speed past the line and slow down safely.' },
      { q: 'What is the unit of scoring for the 50 m Dash?', a: 'Seconds (lower time is better).' }
    ],
    diagram: {
      diagramKey: 'p1-50m-dash',
      figNumber: 'Fig. 1.8',
      caption: 'Fig. 1.8 50 m Dash Track Layout (Standing Start to Finish Line + Stopping Zone)',
      alt: 'Track diagram showing a straight 50 metre sprint lane with Start Line and standing-start runner, directional sprint arrow, Finish Line with torso crossing and timer holding stopwatch, and 15 to 20 m stopping zone.',
      drawInstructions: [
        'Draw two parallel lane lines marking a 50 m straight runway plus a 15–20 m stopping zone.',
        'Sketch a runner in standing start behind the Start Line and a runner crossing the Finish Line.',
        'Label Start Line (0 m), 50 m Distance, Finish Line (50 m), Timer/Stopwatch, and Stopping Zone.'
      ],
      labels: ['Start Line (Standing Start)', '50 m Straight Track', 'Finish Line (Torso Cross)', 'Stopping Zone (15–20 m)', 'Stopwatch (seconds)']
    }
  },
  {
    id: 'p1-600m-run-walk',
    sectionId: 'practical-1',
    shortTitle: '9. 600 m Run and Walk',
    title: '600 m Run and Walk Test',
    subtitle: 'Practical 1 · Measures Cardiovascular Endurance · Class 4 to 12 (Age 9 to 18+ years)',
    groupTag: 'Class 4–12 (Age 9–18+ yrs)',
    aim: 'To measure the cardiovascular (heart and lung) fitness and aerobic endurance of a student over a 600-metre distance.',
    equipment: [
      'Flat, measured 600 m running course (or marked track/playground perimeter with cones)',
      'Digital stopwatch (minutes and seconds)',
      'Whistle, lap counter, cones, and recording sheet'
    ],
    procedure: [
      'Measure and mark the 600 m course clearly with cones (for example, 3 laps of a 200 m marked course or 1.5 laps of a standard track).',
      'Lead a light warm-up and remind students to keep a steady, comfortable pace instead of sprinting the first 50 m.',
      'Line up students in a small batch behind the Start Line in standing position.',
      'On the signal “Ready — GO!” (whistle), start the stopwatch. Students begin running or walking the 600 m course.',
      'Walking is allowed if a student feels tired, though the goal is to finish 600 m in the shortest safe time.',
      'Call out each student’s time in minutes and seconds (and total seconds) as they cross the Finish Line. Guide them into a slow 2-minute walk to cool down.'
    ],
    scoringHeading: 'Scoring and Fitness level Table',
    scoringNotes: [
      'Record total time taken to complete 600 m in minutes and seconds (e.g., mm:ss) or total seconds.',
      'Lower time indicates better cardiovascular endurance.'
    ],
    normsTables: [
      {
        title: '600 m Run and Walk Fitness level — Time in seconds (Lower is Better)',
        headers: ['Age (yrs)', 'Good (L4)', 'Very Good (L5)', 'Athletic (L6)', 'Sports Fit (L7)'],
        rows: [
          ['10 yrs (Boys / Girls)', '176 / 190 s', '160 / 172 s', '145 / 156 s', '≤ 132 / 142 s'],
          ['12 yrs (Boys / Girls)', '160 / 178 s', '145 / 160 s', '132 / 146 s', '≤ 120 / 132 s'],
          ['14 yrs (Boys / Girls)', '144 / 168 s', '130 / 152 s', '118 / 138 s', '≤ 108 / 125 s'],
          ['16 yrs (Boys / Girls)', '134 / 163 s', '120 / 147 s', '110 / 133 s', '≤ 101 / 120 s'],
          ['17 yrs (Boys / Girls)', '130 / 161 s', '117 / 145 s', '107 / 131 s', '≤ 98 / 118 s'],
          ['18+ yrs (Boys / Girls)', '128 / 159 s', '115 / 143 s', '105 / 129 s', '≤ 96 / 116 s']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'distance', label: 'Distance' },
        { key: 'timeMinSec', label: 'Time (min:sec)', placeholder: 'e.g. 02:30' },
        { key: 'timeSec', label: 'Total Time', unit: 'seconds', numeric: true, validationKind: 'run_600m' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Final Trial (600 m)']
    },
    resultLines: [
      'The student completed the 600 m Run and Walk in ________ min ________ seconds (________ seconds total).',
      'The student’s cardiovascular endurance Fitness level is ________.'
    ],
    safetyAndContraindications: [
      'Conduct in cool morning hours; avoid hot, humid afternoons.',
      'After crossing the finish line, do not sit or lie down immediately — keep walking slowly for 2–3 minutes.',
      'Stop immediately if the student feels dizzy, nauseous, chest pain, or severe shortness of breath.',
      'Check medical clearance for students with asthma or heart conditions.'
    ],
    vivaPoints: [
      { q: 'What does the 600 m Run and Walk test measure?', a: 'Cardiovascular fitness (aerobic endurance of heart and lungs).' },
      { q: 'Is walking allowed during the 600 m test?', a: 'Yes, students may walk if tired, though finishing quickly is encouraged.' },
      { q: 'How is the score recorded?', a: 'In minutes and seconds (or total seconds). Lower time is better.' },
      { q: 'Why should students walk after finishing instead of sitting?', a: 'Slow walking helps the heart rate drop gradually and prevents blood pooling and dizziness.' },
      { q: 'What is the best pacing strategy for 600 m?', a: 'Run at a steady, even pace rather than sprinting too fast at the start.' }
    ],
    diagram: {
      diagramKey: 'p1-600m-run-walk',
      figNumber: 'Fig. 1.9',
      caption: 'Fig. 1.9 600 m Run and Walk Marked Course with Start, Direction, and Finish',
      alt: 'Diagram of an oval marked 600 m running course showing Start Line, counter-clockwise running direction arrows, cones along bends, Finish Line, timer holding stopwatch, and cool-down walk area.',
      drawInstructions: [
        'Draw a neat oval or rectangular marked running course with boundary cones.',
        'Mark the Start Line, Finish Line, and counter-clockwise running arrows (note total = 600 m).',
        'Label Start Line, Direction of Run, Cones, Finish Line, Stopwatch, and Cool-Down Walk.'
      ],
      labels: ['Start Line', 'Counter-Clockwise Direction', 'Total Distance: 600 m', 'Finish Line', 'Stopwatch (min & s)', 'Cool-Down Zone']
    }
  }
];

export interface RecordFileBuildResult {
  practical1: RecordFileSpread[];
  practical2: RecordFileSpread[];
  practical2Printable: RecordFileSpread[];
  practical2MergedCount: number;
  practical3: RecordFileSpread[];
  theoryExtra: RecordFileSpread[];
  /** All spreads visible across tabs in browse order */
  allBrowseSpreads: RecordFileSpread[];
  /** Selected spreads sent to Print & PDF (only selected items, deduplicated yoga, extra only when switch ON) */
  printableSpreads: RecordFileSpread[];
}

export function buildRecordFileSpreads(params: {
  selectedGame: string;
  selectedAsanasByDisease: Record<YogaDiseaseId, string[]>;
  showExtraPracticals: boolean;
}): RecordFileBuildResult {
  const { selectedGame, selectedAsanasByDisease, showExtraPracticals } = params;
  const p2 = buildPractical2Spreads(selectedAsanasByDisease);
  const p3 = selectedGame ? buildPractical3SpreadsForGame(selectedGame) : [];

  const allBrowseSpreads = [
    ...PRACTICAL_1_SPREADS,
    ...p2.browseSpreads,
    ...p3,
    ...THEORY_EXTRA_SPREADS
  ];

  const printableSpreads = [
    ...PRACTICAL_1_SPREADS,
    ...p2.printableSpreads,
    ...p3,
    ...(showExtraPracticals ? THEORY_EXTRA_SPREADS : [])
  ];

  return {
    practical1: PRACTICAL_1_SPREADS,
    practical2: p2.browseSpreads,
    practical2Printable: p2.printableSpreads,
    practical2MergedCount: p2.mergedDuplicateCount,
    practical3: p3,
    theoryExtra: THEORY_EXTRA_SPREADS,
    allBrowseSpreads,
    printableSpreads
  };
}

export interface RecordFileProgressSummary {
  compulsoryTotal: number;
  compulsoryDone: number;
  compulsoryPercent: number;
  extraTotal: number;
  extraDone: number;
  extraPercent: number;
  sectionCounts: Record<RecordFileSectionId, { done: number; total: number }>;
}

/**
 * Progress counts compulsory and selected items ONLY.
 * When showExtraPracticals is OFF, Theory and Viva Extra items NEVER affect compulsoryTotal or compulsoryPercent.
 * Even when ON, School Extra Practicals progress is tracked separately so teachers can see both cleanly.
 */
export function calculateRecordFileProgress(
  built: RecordFileBuildResult,
  completedIds: Set<string>
): RecordFileProgressSummary {
  const countDone = (list: RecordFileSpread[]) => list.filter((s) => completedIds.has(s.id)).length;

  const p1Done = countDone(built.practical1);
  const p2Done = countDone(built.practical2);
  const p3Done = countDone(built.practical3);
  const extraDone = countDone(built.theoryExtra);

  const compulsoryTotal = built.practical1.length + built.practical2.length + built.practical3.length;
  const compulsoryDone = p1Done + p2Done + p3Done;
  const compulsoryPercent = compulsoryTotal > 0 ? Math.round((compulsoryDone / compulsoryTotal) * 100) : 0;

  const extraTotal = built.theoryExtra.length;
  const extraPercent = extraTotal > 0 ? Math.round((extraDone / extraTotal) * 100) : 0;

  return {
    compulsoryTotal,
    compulsoryDone,
    compulsoryPercent,
    extraTotal,
    extraDone,
    extraPercent,
    sectionCounts: {
      'practical-1': { done: p1Done, total: built.practical1.length },
      'practical-2': { done: p2Done, total: built.practical2.length },
      'practical-3': { done: p3Done, total: built.practical3.length },
      'theory-extra': { done: extraDone, total: built.theoryExtra.length }
    }
  };
}

/**
 * Plain-English validation for typed observation table numbers.
 * Returns null if blank or within a normal realistic range.
 */
export function validateObservationInput(
  validationKind: string | undefined,
  rawValue: string
): string | null {
  const text = rawValue.trim();
  if (!text || !validationKind) return null;

  if (validationKind === 'run_600m' && text.includes(':')) {
    const parts = text.split(':');
    if (parts.length !== 2) return 'Enter time as min:sec (like 02:30) or seconds. Please check.';
    const m = Number(parts[0]);
    const s = Number(parts[1]);
    if (Number.isNaN(m) || Number.isNaN(s) || s < 0 || s >= 60) {
      return 'Time looks wrong. Please check minutes and seconds.';
    }
    const total = m * 60 + s;
    if (total < 75) return '600 m time looks too fast. Please check.';
    if (total > 900) return '600 m time looks high. Please check.';
    return null;
  }

  const num = Number(text);
  if (Number.isNaN(num)) return 'Please enter numbers only.';

  switch (validationKind) {
    case 'pushups':
      if (num < 0) return 'Push-ups number cannot be below 0. Please check.';
      if (num > 120) return 'Push-ups number looks high. Please check.';
      return null;
    case 'curlups':
      if (num < 0) return 'Curl-ups number cannot be below 0. Please check.';
      if (num > 120) return 'Curl-ups number looks high. Please check.';
      return null;
    case 'sprint_50m':
      if (num < 5) return '50 m time looks too fast. Please check seconds.';
      if (num > 30) return '50 m time looks high. Please check seconds.';
      return null;
    case 'run_600m':
      if (num < 75) return '600 m time looks too fast. Please check seconds.';
      if (num > 900) return '600 m time looks high. Please check seconds.';
      return null;
    case 'sit_reach':
      if (num < -25) return 'Sit and Reach looks too low. Please check cm.';
      if (num > 65) return 'Sit and Reach number looks high. Please check cm.';
      return null;
    case 'height':
      if (num < 70) return 'Height looks too low. Please check cm.';
      if (num > 230) return 'Height looks high. Please check cm.';
      return null;
    case 'weight':
      if (num < 10) return 'Weight looks too low. Please check kg.';
      if (num > 180) return 'Weight looks high. Please check kg.';
      return null;
    case 'bmi':
      if (num < 8) return 'BMI looks too low. Please check calculation.';
      if (num > 60) return 'BMI looks high. Please check calculation.';
      return null;
    case 'flamingo':
      if (num < 0) return 'Falls cannot be below 0. Please check.';
      if (num > 60) return 'Falls number looks high. Please check.';
      return null;
    case 'plate_tapping':
      if (num < 4) return 'Plate tapping time looks too fast. Please check seconds.';
      if (num > 120) return 'Plate tapping time looks high. Please check seconds.';
      return null;
    case 'age':
      if (num < 4) return 'Age looks too low. Please check.';
      if (num > 110) return 'Age looks high. Please check.';
      return null;
    case 'pulse':
      if (num < 20) return 'Pulse count looks too low. Please check.';
      if (num > 240) return 'Pulse count looks high. Please check.';
      return null;
    case 'reps_30s':
      if (num < 0) return 'Repetitions cannot be below 0. Please check.';
      if (num > 80) return 'Repetitions number looks high. Please check.';
      return null;
    case 'seconds':
      if (num <= 0) return 'Time must be above 0 seconds. Please check.';
      if (num > 3600) return 'Time looks high. Please check seconds.';
      return null;
    case 'distance_m':
      if (num < 0) return 'Distance cannot be below 0. Please check.';
      if (num > 2000) return 'Distance looks high. Please check metres.';
      return null;
    case 'reach_cm':
      if (num < -50 || num > 50) return 'Reach distance looks out of range. Please check cm.';
      return null;
    case 'marks_10':
      if (num < 0 || num > 10) return 'Marks for this stunt must be between 0 and 10. Please check.';
      return null;
    case 'marks_40':
      if (num < 0 || num > 40) return 'Total marks must be between 0 and 40. Please check.';
      return null;
    case 'calories':
      if (num < 500 || num > 6000) return 'BMR value looks out of range. Please check calculation.';
      return null;
    case 'vo2max':
      if (num < 10 || num > 95) return 'VO2 Max value looks out of range. Please check calculation.';
      return null;
    default:
      if (num < 0) return 'Number cannot be below 0. Please check.';
      return null;
  }
}
