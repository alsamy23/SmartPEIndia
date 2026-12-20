import type { RecordFileSpread } from './recordFileTypes.ts';

/**
 * THEORY AND VIVA EXTRA — CLASS 12 UNIT 6 (NOT COMPULSORY IN RECORD FILE)
 * Total spreads: 17
 * 1. Rikli & Jones Senior Citizen Fitness Test: 1 intro + 6 tests = 7
 * 2. Harvard Step Test: 1
 * 3. Rockport One Mile Walk Test: 1
 * 4. BMR Calculation: 3 (Spread A Harris-Benedict, Spread B Mifflin-St Jeor, Spread C Comparison + Blank Table)
 * 5. Johnson-Metheny Test of Motor Educability: 1 intro + 4 stunts = 5
 */
export const THEORY_EXTRA_SPREADS: RecordFileSpread[] = [
  // =========================================================================
  // 1. RIKLI AND JONES SENIOR CITIZEN FITNESS TEST (7 spreads)
  // =========================================================================
  {
    id: 't-rj-intro',
    sectionId: 'theory-extra',
    shortTitle: 'Rikli & Jones: Intro',
    title: 'Rikli and Jones Senior Citizen Fitness Test (Overview)',
    subtitle: 'Theory & Viva Extra · Class 12 Unit 6 · Age 60 to 94 Years (Not Compulsory in Record File)',
    groupTag: 'Rikli & Jones (60–94 yrs)',
    aim: 'To understand the Rikli and Jones Senior Citizen Fitness Test (2001) used to assess functional fitness and safe independent living in older adults aged 60 to 94 years.',
    equipment: [
      'Straight-back folding chair without arms (seat height 44 cm / 17 inches)',
      'Dumbbells: 5 lb (2.27 kg) for women, 8 lb (3.63 kg) for men',
      '45 cm ruler (cm / inches) and measuring tape',
      'Cone marker, stopwatch (seconds), masking tape, and flat walking area'
    ],
    procedure: [
      'Check medical readiness first. Stop any test immediately if a participant feels dizzy, short of breath, or has chest/joint pain.',
      'Begin with a gentle 5 to 8 minute warm-up (slow walking, shoulder rolls, light stretches).',
      'Administer the 6 functional tests in a comfortable order, giving rest between tests.',
      'Use the Two Minute Step Test as an alternative to the Six Minute Walk Test when outdoor space is small or weather is bad.',
      'Record every reading with exact units (repetitions, cm, seconds, or metres) in the blank observation tables.',
      'Compare the score with the age-and-gender norm range for ages 60 to 94 years.'
    ],
    scoringHeading: 'Six Functional Tests in Rikli & Jones Battery',
    scoringNotes: [
      'This topic is for Class 12 Unit 6 Theory & Viva Extra. Testing 5 elderly members is NOT compulsory in the standard CBSE Record File.'
    ],
    normsTables: [
      {
        title: 'Rikli & Jones Test Battery (Age 60 to 94 Years)',
        headers: ['S.No', 'Test Name', 'Fitness Component Measured', 'Unit'],
        rows: [
          ['a', 'Chair Stand Test', 'Lower body strength', 'repetitions in 30 s'],
          ['b', 'Arm Curl Test', 'Upper body strength', 'repetitions in 30 s'],
          ['c', 'Chair Sit and Reach Test', 'Lower body flexibility', 'cm (or inches)'],
          ['d', 'Back Scratch Test', 'Upper body / shoulder flexibility', 'cm (or inches)'],
          ['e', 'Eight Foot Up and Go Test', 'Agility and dynamic balance', 'seconds'],
          ['f', 'Six Minute Walk Test*', 'Aerobic endurance', 'metres (or yards)']
        ],
        footnote: '*Alternative: Two Minute Step Test (number of full steps in 2 minutes) if a 50-yard / 45.72 m course is not available.'
      }
    ],
    observationTable: {
      title: 'Summary Table (Blank — Optional School Extra Only)',
      columns: [
        { key: 'test', label: 'Test Name' },
        { key: 'score', label: 'Score (with unit)' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: [
        'a. Chair Stand Test',
        'b. Arm Curl Test',
        'c. Chair Sit and Reach Test',
        'd. Back Scratch Test',
        'e. Eight Foot Up and Go Test',
        'f. Six Minute Walk Test'
      ]
    },
    resultLines: [
      'The Rikli and Jones battery checks 6 daily-living fitness abilities for older adults aged 60 to 94 years.',
      'School Extra Note (if conducted): ________.'
    ],
    safetyAndContraindications: [
      'Do not test anyone with uncontrolled high blood pressure, recent surgery, chest pain, or unstable balance without medical clearance.',
      'Place the chair against a wall for all seated tests so it cannot tip or slide.'
    ],
    vivaPoints: [
      { q: 'Who developed the Senior Citizen Fitness Test and when?', a: 'Dr. Roberta Rikli and Dr. Jessie Jones in 2001.' },
      { q: 'What age group does the Rikli and Jones test cover?', a: '60 to 94 years.' },
      { q: 'How many tests are in the battery?', a: 'Six main tests (plus Two Minute Step Test as an alternative to the 6-minute walk).' },
      { q: 'What is the standard chair seat height?', a: '44 cm (17 inches), straight-back, without armrests.' },
      { q: 'Is testing 5 elderly members compulsory in the Record File?', a: 'No, this is Class 12 Unit 6 Theory and Viva Extra unless your school asks for it.' }
    ],
    diagram: {
      diagramKey: 't-rj-intro',
      figNumber: 'Fig. E.1',
      caption: 'Fig. E.1 Rikli and Jones Senior Citizen Fitness Test Battery (Age 60–94 Years)',
      alt: 'Overview diagram showing the 6 tests of Rikli and Jones Senior Citizen Fitness Test for age 60 to 94 years with chair, dumbbell, ruler, cone, and walking course icons plus Two Minute Step Test note.',
      drawInstructions: [
        'Draw a neat 6-box overview grid labelled a to f for the Rikli & Jones battery.',
        'Write the age group (60–94 years) at the top and the component + unit inside each box.',
        'Add a small note box showing Two Minute Step Test as an alternative to the 6-minute walk.'
      ],
      labels: ['Age 60–94 Years', '6 Functional Tests', 'Chair Height: 44 cm', 'Alt: 2-Min Step Test']
    }
  },
  {
    id: 't-rj-chair-stand',
    sectionId: 'theory-extra',
    shortTitle: 'a. Chair Stand Test',
    title: 'Chair Stand Test',
    subtitle: 'Theory & Viva Extra · Rikli & Jones (a) · Measures Lower Body Strength',
    groupTag: 'Rikli & Jones (60–94 yrs)',
    aim: 'To measure the lower body muscular strength and endurance needed for daily tasks such as climbing stairs and getting up from a chair.',
    equipment: [
      'Straight-back chair without arms (seat height 44 cm / 17 inches)',
      'Wall to brace the chair securely',
      'Digital stopwatch (30 seconds)'
    ],
    procedure: [
      'Place the chair firmly against a wall so it cannot slide backward.',
      'The participant sits in the middle of the seat with back straight, feet flat on the floor shoulder-width apart, and arms crossed over the chest (wrists crossed).',
      'On the signal “GO!”, start the stopwatch. The participant rises to a full standing position and then sits fully back down.',
      'Repeat smoothly as many times as possible within 30 seconds without using the hands to push off.',
      'If the participant is more than halfway up when 30 seconds end, count it as a full stand.'
    ],
    scoringHeading: 'Scoring and Reference Norms (30 seconds)',
    scoringNotes: [
      'Score = total number of full chair stands completed in 30 seconds (unit: repetitions).',
      'Higher repetitions show stronger lower body strength.'
    ],
    normsTables: [
      {
        title: 'Normal Range — Repetitions in 30 seconds (Higher is Better)',
        headers: ['Age Group', 'Men (Normal)', 'Women (Normal)'],
        rows: [
          ['60 – 64 yrs', '14 – 19 reps', '12 – 17 reps'],
          ['65 – 69 yrs', '12 – 18 reps', '11 – 16 reps'],
          ['70 – 74 yrs', '12 – 17 reps', '10 – 15 reps'],
          ['75 – 79 yrs', '11 – 17 reps', '10 – 15 reps'],
          ['80 – 84 yrs', '10 – 15 reps', '9 – 14 reps'],
          ['85 – 89 yrs', '8 – 14 reps', '8 – 13 reps'],
          ['90 – 94 yrs', '7 – 12 reps', '4 – 11 reps']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'duration', label: 'Duration', unit: 'seconds', numeric: true, validationKind: 'seconds' },
        { key: 'reps', label: 'Full Stands', unit: 'repetitions', numeric: true, validationKind: 'reps_30s' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1 (30 seconds)']
    },
    resultLines: ['Total full chair stands completed in 30 seconds = ________ repetitions. Fitness level: ________.'],
    safetyAndContraindications: [
      'Keep the chair braced against a wall and stand nearby in case of balance loss.',
      'Stop immediately if the participant feels knee pain or dizziness.'
    ],
    vivaPoints: [
      { q: 'What does the Chair Stand Test measure?', a: 'Lower body strength and endurance.' },
      { q: 'What is the duration of the test?', a: '30 seconds.' },
      { q: 'Where are the arms kept during the test?', a: 'Crossed across the chest (no hand support).' },
      { q: 'What is the standard chair height?', a: '44 cm (17 inches) without armrests.' },
      { q: 'Why is the chair placed against a wall?', a: 'To stop it from sliding or tipping for safety.' }
    ],
    diagram: {
      diagramKey: 't-rj-chair-stand',
      figNumber: 'Fig. E.2',
      caption: 'Fig. E.2 Chair Stand Test — Seated Start & Full Standing Finish (30 s)',
      alt: 'Side-view diagram showing a person sitting on a 44 cm chair against a wall with arms crossed on chest, and an arrow to standing upright fully straight.',
      drawInstructions: [
        'Draw a chair (height 44 cm) backed against a wall with a seated figure (arms crossed).',
        'Draw a second standing figure beside it with a vertical up/down arrow.',
        'Label Chair Against Wall (44 cm), Arms Crossed, Full Stand, and 30 seconds.'
      ],
      labels: ['Chair vs Wall (44 cm)', 'Start: Seated (Arms Crossed)', 'Finish: Full Stand', '30 Seconds']
    }
  },
  {
    id: 't-rj-arm-curl',
    sectionId: 'theory-extra',
    shortTitle: 'b. Arm Curl Test',
    title: 'Arm Curl Test',
    subtitle: 'Theory & Viva Extra · Rikli & Jones (b) · Measures Upper Body Strength',
    groupTag: 'Rikli & Jones (60–94 yrs)',
    aim: 'To measure the upper body muscular strength and endurance needed for lifting groceries, carrying objects, and household tasks.',
    equipment: [
      'Straight-back chair without arms (44 cm height)',
      'Dumbbell: 5 lb (2.27 kg) for women; 8 lb (3.63 kg) for men',
      'Digital stopwatch (30 seconds)'
    ],
    procedure: [
      'The participant sits upright near the edge of the chair on the side of the dominant arm, feet flat on the floor.',
      'Hold the dumbbell in the dominant hand (2.27 kg women / 3.63 kg men) hanging straight down beside the chair, palm facing inward (handshake grip).',
      'Keep the upper arm pressed gently against the side of the body so it does not swing.',
      'On “GO!”, curl the dumbbell upward through a full range of motion while turning the palm upward toward the shoulder.',
      'Lower the arm back down fully straight with palm inward. Count total full curls completed in 30 seconds.'
    ],
    scoringHeading: 'Scoring and Reference Norms (30 seconds)',
    scoringNotes: [
      'Score = total full bicep curls in 30 seconds (unit: repetitions).',
      'If the arm is more than halfway up when 30 seconds finish, count it as 1 curl.'
    ],
    normsTables: [
      {
        title: 'Normal Range — Repetitions in 30 seconds (Higher is Better)',
        headers: ['Age Group', 'Men — 8 lb (3.63 kg)', 'Women — 5 lb (2.27 kg)'],
        rows: [
          ['60 – 64 yrs', '16 – 22 reps', '13 – 19 reps'],
          ['65 – 69 yrs', '15 – 21 reps', '12 – 18 reps'],
          ['70 – 74 yrs', '14 – 21 reps', '12 – 17 reps'],
          ['75 – 79 yrs', '13 – 19 reps', '11 – 17 reps'],
          ['80 – 84 yrs', '13 – 19 reps', '10 – 16 reps'],
          ['85 – 89 yrs', '11 – 17 reps', '10 – 15 reps'],
          ['90 – 94 yrs', '10 – 14 reps', '8 – 13 reps']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'weight', label: 'Dumbbell', unit: 'kg' },
        { key: 'reps', label: 'Full Curls', unit: 'repetitions', numeric: true, validationKind: 'reps_30s' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1 (30 seconds)']
    },
    resultLines: ['Total full arm curls completed in 30 seconds = ________ repetitions (using ________ kg dumbbell). Fitness level: ________.'],
    safetyAndContraindications: [
      'Do not swing the shoulder or lean the back to lift the weight.',
      'Avoid if the participant has elbow, wrist, or shoulder pain.'
    ],
    vivaPoints: [
      { q: 'What does the Arm Curl Test measure?', a: 'Upper body strength and endurance.' },
      { q: 'What dumbbell weight is used for men and women?', a: '8 lb (3.63 kg) for men and 5 lb (2.27 kg) for women.' },
      { q: 'How long does the test last?', a: '30 seconds.' },
      { q: 'Which arm is tested?', a: 'The dominant (stronger) arm.' },
      { q: 'How does the palm turn during the curl?', a: 'Starts facing inward (handshake grip) and turns upward as the arm bends.' }
    ],
    diagram: {
      diagramKey: 't-rj-arm-curl',
      figNumber: 'Fig. E.3',
      caption: 'Fig. E.3 Arm Curl Test — Start (Arm Straight) & Curl-Up (3.63 kg / 2.27 kg)',
      alt: 'Diagram of a seated person holding a dumbbell beside a 44 cm chair with straight arm down and a curved arrow showing full bicep curl up to the shoulder.',
      drawInstructions: [
        'Draw a seated figure on a straight-back chair holding a dumbbell beside the seat.',
        'Show a dashed straight arm (start) and curved arrow to the bent arm at shoulder level (finish).',
        'Label Upper Arm Still, Men: 8 lb (3.63 kg), Women: 5 lb (2.27 kg), and 30 s.'
      ],
      labels: ['Start: Arm Down', 'Finish: Curl to Shoulder', 'Men 3.63 kg / Women 2.27 kg', '30 Seconds']
    }
  },
  {
    id: 't-rj-chair-sit-reach',
    sectionId: 'theory-extra',
    shortTitle: 'c. Chair Sit and Reach',
    title: 'Chair Sit and Reach Test',
    subtitle: 'Theory & Viva Extra · Rikli & Jones (c) · Measures Lower Body Flexibility',
    groupTag: 'Rikli & Jones (60–94 yrs)',
    aim: 'To measure the lower body flexibility (mainly hamstrings), important for safe walking, posture, and everyday bending.',
    equipment: [
      'Straight-back chair without arms (44 cm height) placed against a wall',
      '45 cm (18-inch) ruler marked in cm and inches'
    ],
    procedure: [
      'Place the chair firmly against a wall. Sit near the front edge of the seat so the fold of the buttocks aligns with the front edge.',
      'Keep one foot flat on the floor. Extend the preferred (tested) leg straight forward with the heel resting on the floor and ankle bent at 90° (toes pointing up).',
      'Place one hand on top of the other with middle fingertips level.',
      'Exhale and slowly bend forward at the hips, sliding the hands down the straight leg toward the toes. Keep the spine straight and head up.',
      'Hold the farthest reach for 2 seconds without bouncing. Measure the gap or overlap between middle fingertips and the tip of the shoe/big toe using a ruler.'
    ],
    scoringHeading: 'Scoring and Reference Norms (cm / inches)',
    scoringNotes: [
      'If fingertips do NOT reach the toes → negative (−) score in cm or inches.',
      'If fingertips just touch the toes → 0 score.',
      'If fingertips reach PAST the toes → positive (+) score. Record best of 2 trials.'
    ],
    normsTables: [
      {
        title: 'Normal Range — Inches (and Approx. cm) Relative to Toe (0 = Touching Toe)',
        headers: ['Age Group', 'Men (Normal)', 'Women (Normal)'],
        rows: [
          ['60 – 64 yrs', '−2.5 to +4.0 in (−6 to +10 cm)', '−0.5 to +5.0 in (−1 to +13 cm)'],
          ['65 – 69 yrs', '−3.0 to +3.0 in (−8 to +8 cm)', '−0.5 to +4.5 in (−1 to +11 cm)'],
          ['70 – 74 yrs', '−3.5 to +2.5 in (−9 to +6 cm)', '−1.0 to +4.0 in (−2.5 to +10 cm)'],
          ['75 – 79 yrs', '−4.0 to +2.0 in (−10 to +5 cm)', '−1.5 to +3.5 in (−4 to +9 cm)'],
          ['80 – 84 yrs', '−5.5 to +1.5 in (−14 to +4 cm)', '−2.0 to +3.0 in (−5 to +8 cm)'],
          ['85 – 89 yrs', '−5.5 to +0.5 in (−14 to +1 cm)', '−2.5 to +2.5 in (−6 to +6 cm)']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'score', label: 'Score (− / 0 / +)', unit: 'cm', numeric: true, validationKind: 'reach_cm' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1', 'Trial 2', 'Best Score']
    },
    resultLines: ['Best Chair Sit and Reach score = ________ cm. Fitness level: ________.'],
    safetyAndContraindications: [
      'Avoid jerky bouncing. Keep the tested knee straight.',
      'Stop if pain is felt in the lower back or behind the knee; avoid in severe osteoporosis or hip replacement without advice.'
    ],
    vivaPoints: [
      { q: 'What does the Chair Sit and Reach Test measure?', a: 'Lower body (hamstring) flexibility.' },
      { q: 'What does a negative score mean?', a: 'Fingertips stopped short of the toes.' },
      { q: 'What does a score of 0 mean?', a: 'Fingertips just touched the tip of the toes.' },
      { q: 'How long should the reach be held?', a: '2 full seconds.' },
      { q: 'Why is a chair used instead of the floor for seniors?', a: 'It is much safer and easier for older adults to get on and off without back strain.' }
    ],
    diagram: {
      diagramKey: 't-rj-chair-sit-reach',
      figNumber: 'Fig. E.4',
      caption: 'Fig. E.4 Chair Sit and Reach Test (− / 0 / + Distance to Toe)',
      alt: 'Side-view diagram of a person sitting on the front edge of a chair with one leg bent flat and the other leg extended straight heel down, reaching overlapped hands toward toes with a ruler showing minus and plus zones.',
      drawInstructions: [
        'Draw a person seated on the front edge of a chair (against wall) with one leg straight out, heel on floor.',
        'Show both hands reaching toward the upright toes and draw a ruler marking (−), 0 (toe), and (+).',
        'Label Bent Foot Flat, Extended Leg Straight, Heel on Floor, and Ruler (− / 0 / +).'
      ],
      labels: ['Chair vs Wall', 'One Leg Straight', 'Heel on Floor (90°)', '− / 0 / + Ruler (cm)']
    }
  },
  {
    id: 't-rj-back-scratch',
    sectionId: 'theory-extra',
    shortTitle: 'd. Back Scratch Test',
    title: 'Back Scratch Test',
    subtitle: 'Theory & Viva Extra · Rikli & Jones (d) · Measures Upper Body / Shoulder Flexibility',
    groupTag: 'Rikli & Jones (60–94 yrs)',
    aim: 'To measure upper body (shoulder) flexibility needed for combing hair, reaching overhead, or dressing.',
    equipment: ['45 cm (18-inch) ruler marked in cm and inches', 'Recording sheet and pen'],
    procedure: [
      'Stand straight in a comfortable position.',
      'Reach the preferred hand over the same shoulder, palm facing the back and fingers pointing downward toward the middle of the back.',
      'Reach the other hand behind the lower back, palm facing outward, and move the fingers upward trying to touch or overlap the middle fingers of the top hand.',
      'Hold steady for 2 seconds without grabbing or pulling fingers or arching the back.',
      'Using a ruler, measure the distance (gap or overlap) between the tips of the two middle fingers. Record the best of 2 trials.'
    ],
    scoringHeading: 'Scoring and Reference Norms (cm / inches)',
    scoringNotes: [
      'Gap between middle fingers → negative (−) score.',
      'Fingertips just touching → 0 score.',
      'Fingertips overlapping → positive (+) score.'
    ],
    normsTables: [
      {
        title: 'Normal Range — Inches (and Approx. cm) Between Middle Fingers',
        headers: ['Age Group', 'Men (Normal)', 'Women (Normal)'],
        rows: [
          ['60 – 64 yrs', '−6.5 to 0.0 in (−16.5 to 0 cm)', '−3.0 to +1.5 in (−7.5 to +4 cm)'],
          ['65 – 69 yrs', '−7.5 to −1.0 in (−19 to −2.5 cm)', '−3.5 to +1.5 in (−9 to +4 cm)'],
          ['70 – 74 yrs', '−8.0 to −1.0 in (−20 to −2.5 cm)', '−4.0 to +1.0 in (−10 to +2.5 cm)'],
          ['75 – 79 yrs', '−9.0 to −2.0 in (−23 to −5 cm)', '−5.0 to +0.5 in (−12.5 to +1 cm)'],
          ['80 – 84 yrs', '−9.5 to −2.0 in (−24 to −5 cm)', '−5.5 to 0.0 in (−14 to 0 cm)'],
          ['85 – 89 yrs', '−10.0 to −3.0 in (−25 to −7.5 cm)', '−7.0 to −1.0 in (−18 to −2.5 cm)']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'topHand', label: 'Top Hand (L/R)' },
        { key: 'score', label: 'Gap / Overlap (−/0/+)', unit: 'cm', numeric: true, validationKind: 'reach_cm' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1', 'Trial 2', 'Best Score']
    },
    resultLines: ['Best Back Scratch score = ________ cm. Fitness level: ________.'],
    safetyAndContraindications: [
      'Do not pull clothes or force the hands to meet.',
      'Stop if there is any sharp shoulder pain; avoid in frozen shoulder or recent shoulder injury.'
    ],
    vivaPoints: [
      { q: 'What does the Back Scratch Test measure?', a: 'Upper body (shoulder) flexibility.' },
      { q: 'How is a gap between fingertips recorded?', a: 'As a negative (−) score in cm or inches.' },
      { q: 'How is an overlap recorded?', a: 'As a positive (+) score.' },
      { q: 'Which fingers are measured?', a: 'The tips of the two middle fingers.' },
      { q: 'Which direction does the lower hand’s palm face?', a: 'Outward (away from the back).' }
    ],
    diagram: {
      diagramKey: 't-rj-back-scratch',
      figNumber: 'Fig. E.5',
      caption: 'Fig. E.5 Back Scratch Test — Back View Showing Finger Gap (−) or Overlap (+)',
      alt: 'Back-view diagram of a standing person reaching one hand over the shoulder downward and the other behind the lower back upward, with a vertical ruler measuring the gap or overlap between middle fingers.',
      drawInstructions: [
        'Draw a back view of a standing person.',
        'Show the top arm bent over the shoulder (palm in) and the bottom arm behind the waist (palm out).',
        'Draw a small ruler between the middle fingertips labelled Gap (−) / Touch (0) / Overlap (+).'
      ],
      labels: ['Top Hand Over Shoulder', 'Bottom Hand Behind Waist', 'Ruler: Gap (−) / Overlap (+)', 'Middle Fingertips']
    }
  },
  {
    id: 't-rj-8ft-up-go',
    sectionId: 'theory-extra',
    shortTitle: 'e. Eight Foot Up & Go',
    title: 'Eight Foot Up and Go Test',
    subtitle: 'Theory & Viva Extra · Rikli & Jones (e) · Measures Agility & Dynamic Balance',
    groupTag: 'Rikli & Jones (60–94 yrs)',
    aim: 'To measure speed, agility, and dynamic balance while moving, turning, and sitting back down.',
    equipment: [
      'Straight-back chair (44 cm height) placed against a wall',
      'Cone marker placed exactly 8 feet (2.44 m) in front of the front edge of the chair',
      'Measuring tape and digital stopwatch (seconds)'
    ],
    procedure: [
      'Place the chair against a wall and measure exactly 8 feet (2.44 m) straight ahead from the front edge of the chair. Place a cone there.',
      'The participant sits in the chair with hands on thighs, feet flat (one foot slightly ahead), leaning slightly forward.',
      'On the signal “GO!”, start the stopwatch. The participant stands up, walks as quickly and safely as possible (no running) around the cone, walks back, and sits down in the chair.',
      'Stop the stopwatch the exact moment the participant sits back down fully on the chair.',
      'Allow 1 practice trial and 2 timed trials. Record the better (faster/lower) time in seconds.'
    ],
    scoringHeading: 'Scoring and Reference Norms (seconds)',
    scoringNotes: [
      'Score = best time in seconds to stand, walk around the 8 ft (2.44 m) cone, and sit back down.',
      'Lower time indicates better agility and dynamic balance.'
    ],
    normsTables: [
      {
        title: 'Normal Range — Time in seconds (Lower is Better)',
        headers: ['Age Group', 'Men (Normal)', 'Women (Normal)'],
        rows: [
          ['60 – 64 yrs', '5.6 – 3.8 s', '6.0 – 4.4 s'],
          ['65 – 69 yrs', '5.7 – 4.3 s', '6.4 – 4.8 s'],
          ['70 – 74 yrs', '6.0 – 4.2 s', '7.1 – 4.9 s'],
          ['75 – 79 yrs', '7.2 – 4.6 s', '7.4 – 5.2 s'],
          ['80 – 84 yrs', '7.6 – 5.2 s', '8.7 – 5.7 s'],
          ['85 – 89 yrs', '8.9 – 5.3 s', '9.6 – 6.2 s']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'trial', label: 'Trial' },
        { key: 'time', label: 'Time Taken', unit: 'seconds', numeric: true, validationKind: 'seconds' },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Trial 1', 'Trial 2', 'Best Time (Lower)']
    },
    resultLines: ['Best Eight Foot Up and Go time = ________ seconds. Fitness level: ________.'],
    safetyAndContraindications: [
      'The participant must walk briskly — NOT run — to prevent slipping.',
      'Ensure the floor is completely flat, dry, and clear of objects; keep a spotter nearby.'
    ],
    vivaPoints: [
      { q: 'What does the Eight Foot Up and Go Test measure?', a: 'Agility, speed, and dynamic balance.' },
      { q: 'How far is the cone placed in metres?', a: '8 feet = 2.44 metres from the front edge of the chair.' },
      { q: 'Is running allowed in this test?', a: 'No, brisk walking only for safety.' },
      { q: 'When is the stopwatch stopped?', a: 'When the participant sits completely back down on the chair.' },
      { q: 'Is a higher or lower score better?', a: 'Lower time in seconds is better.' }
    ],
    diagram: {
      diagramKey: 't-rj-8ft-up-go',
      figNumber: 'Fig. E.6',
      caption: 'Fig. E.6 Eight Foot Up and Go Test (8 ft = 2.44 m Course)',
      alt: 'Course diagram showing a chair backed against a wall at Start/Finish, a straight distance line labelled 8 feet (2.44 m) to a cone, and a looping path arrow walking out around the cone and returning to sit.',
      drawInstructions: [
        'Draw a chair (against a wall) on the left and a cone on the right.',
        'Draw a measurement line between them labelled 8 feet (2.44 m).',
        'Add a looping arrow going around the cone and returning to the chair; label Start/Finish and Walk Fast (No Run).'
      ],
      labels: ['Chair (Start & Finish)', '8 ft = 2.44 m', 'Cone Marker', 'Turn Around & Return']
    }
  },
  {
    id: 't-rj-6min-walk',
    sectionId: 'theory-extra',
    shortTitle: 'f. Six Minute Walk (+ 2-Min Alt)',
    title: 'Six Minute Walk Test (with Two Minute Step Test Alternative)',
    subtitle: 'Theory & Viva Extra · Rikli & Jones (f) · Measures Aerobic Endurance',
    groupTag: 'Rikli & Jones (60–94 yrs)',
    aim: 'To measure aerobic endurance and stamina of older adults by recording the maximum distance walked safely in 6 minutes.',
    equipment: [
      'Flat, non-slip rectangular course measuring 50 yards (45.72 m) total perimeter: 20 yd × 5 yd (18.28 m × 4.57 m)',
      '4 corner cones plus distance markers every 5 yards (4.57 m)',
      'Digital stopwatch (6 minutes = 360 seconds), lap tally sheet, and rest chairs placed outside the course'
    ],
    procedure: [
      'Mark a 50-yard (45.72 m) rectangular course (18.28 m long × 4.57 m wide) using cones and mark every 5-yard segment.',
      'Place chairs along the outside of the path so a participant can sit and rest anytime if needed (clock keeps running).',
      'On the signal “GO!”, start the stopwatch. The participant walks around the outside of the cones as fast as comfortably possible (no running).',
      'Call out elapsed time (e.g., 2 min, 4 min, 5 min) so the participant can pace safely.',
      'At 6 minutes, blow the whistle to stop in place. Measure total distance walked in metres or yards (1 full lap = 45.72 m / 50 yd) plus the partial lap.',
      'Alternative — Two Minute Step Test: If a 45.72 m course is not available, ask the participant to march in place for 2 minutes, lifting each knee to a mark halfway between the kneecap (patella) and hip bone (iliac crest). Count the number of times the right knee hits the mark.'
    ],
    scoringHeading: 'Scoring, Norms & Two Minute Step Alternative',
    scoringNotes: [
      'Six Minute Walk score = total distance covered in 6 minutes (metres or yards). Higher is better.',
      'Alternative — Two Minute Step Test score = number of full right-knee steps reaching the mid-thigh height mark in 2 minutes (repetitions).'
    ],
    normsTables: [
      {
        title: 'Normal Range — Six Minute Walk (Yards / Approx. Metres) & 2-Min Step Alternative',
        headers: ['Age Group', 'Men (6-Min Walk)', 'Women (6-Min Walk)', '2-Min Step (M / W)'],
        rows: [
          ['60 – 64 yrs', '610 – 735 yd (558–672 m)', '545 – 660 yd (498–604 m)', '87–115 / 75–107 steps'],
          ['65 – 69 yrs', '560 – 700 yd (512–640 m)', '500 – 635 yd (457–581 m)', '86–116 / 73–107 steps'],
          ['70 – 74 yrs', '545 – 680 yd (498–622 m)', '480 – 615 yd (439–562 m)', '80–110 / 68–101 steps'],
          ['75 – 79 yrs', '470 – 640 yd (430–585 m)', '430 – 585 yd (393–535 m)', '73–109 / 68–100 steps'],
          ['80 – 84 yrs', '445 – 605 yd (407–553 m)', '385 – 540 yd (352–494 m)', '71–103 / 60–91 steps']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'test', label: 'Test Used' },
        { key: 'laps', label: 'Full Laps (× 45.72 m)', numeric: true },
        { key: 'extra', label: 'Extra Distance', unit: 'm', numeric: true, validationKind: 'distance_m' },
        { key: 'total', label: 'Total Distance / Steps', unit: 'm / reps', numeric: true },
        { key: 'level', label: 'Fitness level' }
      ],
      rowLabels: ['Six Minute Walk Test', 'Alt: Two Minute Step Test']
    },
    resultLines: ['Total distance walked in 6 minutes = ________ m (or Two Minute Step count = ________ steps). Fitness level: ________.'],
    safetyAndContraindications: [
      'Stop immediately if the participant reports chest pain, dizziness, staggering, or severe breathlessness.',
      'Do a 2-minute slow cool-down walk after finishing.'
    ],
    vivaPoints: [
      { q: 'What is the perimeter of the Six Minute Walk course?', a: '50 yards (45.72 metres): 20 yards long by 5 yards wide.' },
      { q: 'Which fitness component does it measure?', a: 'Aerobic (cardiovascular) endurance.' },
      { q: 'What is the alternative when space is small?', a: 'The Two Minute Step Test (marching in place).' },
      { q: 'How high must the knee lift in the Two Minute Step Test?', a: 'Halfway between the kneecap (patella) and hip crest (iliac crest).' },
      { q: 'Can the participant rest during the 6 minutes?', a: 'Yes, they may sit briefly, while the stopwatch keeps running.' }
    ],
    diagram: {
      diagramKey: 't-rj-6min-walk',
      figNumber: 'Fig. E.7',
      caption: 'Fig. E.7 Six Minute Walk Rectangle (18.28 m × 4.57 m) & 2-Min Step Alternative',
      alt: 'Diagram showing a rectangular 50-yard (45.72 m) walking course measuring 18.28 m by 4.57 m with cones and rest chair, plus a side inset showing the Two Minute Step Test knee height mark.',
      drawInstructions: [
        'Draw a rectangle labelled 18.28 m (20 yd) long and 4.57 m (5 yd) wide (total 45.72 m / 50 yd).',
        'Mark 4 corner cones, 5-yard ticks, direction arrows, and a rest chair outside.',
        'Add a small inset showing the Two Minute Step Test with a mid-thigh wall tape mark.'
      ],
      labels: ['18.28 m (20 yd)', '4.57 m (5 yd)', 'Perimeter = 45.72 m', 'Rest Chair', 'Alt: 2-Min Step Mark']
    }
  },

  // =========================================================================
  // 2. HARVARD STEP TEST (1 spread)
  // =========================================================================
  {
    id: 't-harvard',
    sectionId: 'theory-extra',
    shortTitle: 'Harvard Step Test',
    title: 'Harvard Step Test',
    subtitle: 'Theory & Viva Extra · Class 12 Unit 6 · Measures Cardiovascular Fitness (Not Compulsory)',
    groupTag: 'Cardiovascular Tests',
    aim: 'To measure cardiovascular fitness and aerobic recovery rate by stepping on and off a bench for 5 minutes and checking post-exercise pulse.',
    equipment: [
      'Sturdy bench or box: 20 inches (50.8 cm) high for men; 16 inches (40.6 cm) high for women',
      'Digital stopwatch (seconds) and metronome (set at 120 beats/min for 4-count = 30 steps/min)',
      'Chair for resting and blank recording sheet'
    ],
    procedure: [
      'Stand facing the bench (50.8 cm high for men; 40.6 cm high for women).',
      'On “GO!”, step up and down at a steady pace of 30 steps per minute (1 full step every 2 seconds: Up-Up-Down-Down).',
      'Straighten both legs fully on top of the bench and stand upright on every step (do not hunch).',
      'Continue stepping for 5 minutes (300 seconds) — or stop earlier if completely exhausted and note the exact duration completed in seconds.',
      'Immediately after stopping, sit down calmly on a chair.',
      'Count the heart rate (pulse) for 30 seconds between 1 and 1.5 minutes after exercise (Pulse 1). For the Long Form, also count at 2–2.5 min (Pulse 2) and 3–3.5 min (Pulse 3).'
    ],
    scoringHeading: 'Fitness Index Formulas & Norms Table',
    formulas: [
      {
        label: 'Short Form (CBSE Standard — 1 to 1.5 min pulse)',
        expression: 'Fitness Index = (100 × Test Duration in seconds) ÷ (5.5 × Pulse count between 1 and 1.5 min)',
        note: 'Uses only ONE 30-second pulse count taken from 1 to 1.5 minutes after exercise.'
      },
      {
        label: 'Long Form (Optional Reference — 3 pulse counts)',
        expression: 'Fitness Index = (100 × Test Duration in seconds) ÷ [2 × (Pulse 1 + Pulse 2 + Pulse 3)]',
        note: 'Pulse 1 = 1–1.5 min, Pulse 2 = 2–2.5 min, Pulse 3 = 3–3.5 min (each counted for 30 seconds).'
      }
    ],
    normsTables: [
      {
        title: 'Harvard Step Test Fitness level (Fitness Index Score)',
        headers: ['Fitness level', 'Men (Score)', 'Women (Score)'],
        rows: [
          ['Excellent', '> 90', '> 86'],
          ['Good', '80 – 90', '76 – 85'],
          ['Average', '65 – 79', '61 – 75'],
          ['Low Average', '55 – 64', '50 – 60'],
          ['Poor', '< 55', '< 50']
        ]
      }
    ],
    observationTable: {
      title: 'Worked Blank Calculation Table (Fill by Hand or Type — No Demo Numbers)',
      columns: [
        { key: 'step', label: 'Calculation Step' },
        { key: 'value', label: 'Your Value', numeric: true },
        { key: 'unit', label: 'Unit' }
      ],
      rowLabels: [
        '1. Bench Height Used (50.8 cm M / 40.6 cm W)',
        '2. Stepping Rate (standard = 30)',
        '3. Test Duration Completed (max = 300)',
        '4. Pulse 1 (1 to 1.5 min after exercise, 30 s)',
        '5. Optional Pulse 2 (2 to 2.5 min, 30 s)',
        '6. Optional Pulse 3 (3 to 3.5 min, 30 s)',
        '7. Short Form: (100 × Duration) ÷ (5.5 × Pulse 1)',
        '8. Fitness level (from table above)'
      ],
      note: 'Leave blank before printing; fill only after conducting the test.'
    },
    resultLines: [
      'Test duration = ________ seconds; Pulse (1–1.5 min) = ________ beats.',
      'Fitness Index (Short Form) = ________. Cardiovascular Fitness level = ________.'
    ],
    safetyAndContraindications: [
      'Ensure the bench is sturdy and cannot tip over.',
      'Stop immediately if the student feels dizzy, breathless, or has knee/chest pain.',
      'Avoid in heart disease, uncontrolled high blood pressure, or knee/ankle injury.'
    ],
    vivaPoints: [
      { q: 'Who developed the Harvard Step Test and when?', a: 'Lucien Brouha and associates in 1943.' },
      { q: 'What is the bench height for men and women?', a: '20 inches (50.8 cm) for men and 16 inches (40.6 cm) for women.' },
      { q: 'What is the stepping rate and full duration?', a: '30 steps per minute for 5 minutes (300 seconds).' },
      { q: 'Write the Short Form Fitness Index formula.', a: '(100 × Duration in seconds) ÷ (5.5 × Pulse count from 1 to 1.5 minutes).' },
      { q: 'What does a lower recovery pulse mean?', a: 'Faster heart recovery and a higher Fitness Index score.' }
    ],
    diagram: {
      diagramKey: 't-harvard',
      figNumber: 'Fig. E.8',
      caption: 'Fig. E.8 Harvard Step Test — Up-Up-Down-Down Sequence & Pulse Check (1–1.5 min)',
      alt: 'Sequence diagram of Harvard Step Test showing bench height 50.8 cm for men and 40.6 cm for women, 4-step sequence Up-Up-Down-Down at 30 steps/min for 5 min, and seated pulse check at 1 to 1.5 minutes.',
      drawInstructions: [
        'Draw a 4-stage sketch: Step Up (1), Stand Straight on Bench (2), Step Down (3), and Seated Pulse Check (4).',
        'Label Bench Height: 50.8 cm (20 in) Men / 40.6 cm (16 in) Women, 30 steps/min, and 5 min (300 s).',
        'Add a stopwatch callout showing Pulse Count: 1 to 1.5 minutes.'
      ],
      labels: ['Men: 50.8 cm (20 in)', 'Women: 40.6 cm (16 in)', '30 Steps/min · 5 min', 'Pulse: 1–1.5 min']
    }
  },

  // =========================================================================
  // 3. ROCKPORT ONE MILE WALK TEST (1 spread)
  // =========================================================================
  {
    id: 't-rockport',
    sectionId: 'theory-extra',
    shortTitle: 'Rockport 1-Mile Test',
    title: 'Rockport One Mile Walk Test',
    subtitle: 'Theory & Viva Extra · Class 12 Unit 6 · Estimates VO2 Max (Not Compulsory)',
    groupTag: 'Cardiovascular Tests',
    aim: 'To estimate cardiovascular endurance (VO2 Max) safely by walking 1 mile (1.6 km / 1609 m) as fast as possible and measuring finish time and heart rate.',
    equipment: [
      'Flat, measured 1 mile (1.6 km / 1609 m) walking track or marked ground',
      'Digital stopwatch (minutes and seconds)',
      'Weighing scale (kg / lb) and heart rate monitor (or pulse check by hand)'
    ],
    procedure: [
      'Measure and record the participant’s weight (kg) and convert to pounds: Weight (lb) = Weight (kg) × 2.2046.',
      'Do a 5-minute gentle warm-up walk and light leg stretches.',
      'Stand behind the Start Line of the measured 1 mile (1.6 km / 1609 m) route.',
      'On “GO!”, start the stopwatch. Walk the full 1 mile (1.6 km) as fast as possible — do NOT jog or run (one foot must stay on the ground).',
      'Record the exact time taken in minutes and seconds, then convert to decimal minutes (e.g., seconds ÷ 60 added to minutes).',
      'Immediately at the finish line, measure heart rate (count pulse for 15 seconds and multiply by 4 to get beats per minute, bpm). Calculate VO2 Max.'
    ],
    scoringHeading: 'VO2 Max Meaning, Formula & Norms Table',
    scoringNotes: [
      'VO2 Max in simple words: The highest amount of oxygen your body can take in and use during hard exercise in one minute, measured per kg of body weight (unit: ml/kg/min). Higher VO2 Max means stronger heart and lungs.'
    ],
    formulas: [
      {
        label: 'Rockport VO2 Max Formula (ml/kg/min)',
        expression: 'VO2 Max = 132.853 − (0.0769 × W) − (0.3877 × A) + (6.315 × G) − (3.2649 × T) − (0.1565 × HR)',
        note: 'W = Weight in pounds (kg × 2.2046); A = Age in years; G = Gender (1 for Male, 0 for Female); T = Time in decimal minutes; HR = Heart rate right after walk (bpm).'
      }
    ],
    normsTables: [
      {
        title: 'VO2 Max Reference Norms — ml/kg/min (Age 20–29 / General Adult Guide)',
        headers: ['Fitness level', 'Men (ml/kg/min)', 'Women (ml/kg/min)'],
        rows: [
          ['Excellent', '> 52', '> 44'],
          ['Good', '46 – 52', '38 – 44'],
          ['Average', '40 – 45', '33 – 37'],
          ['Fair', '35 – 39', '28 – 32'],
          ['Poor', '< 35', '< 28']
        ]
      }
    ],
    observationTable: {
      title: 'Observation & Blank Calculation Table (No Demo Numbers)',
      columns: [
        { key: 'field', label: 'Measurement' },
        { key: 'value', label: 'Value', numeric: true },
        { key: 'unit', label: 'Unit' }
      ],
      rowLabels: [
        'Weight (kg) / Weight in lb (× 2.2046)',
        'Age (A)',
        'Gender Code (G: Male = 1, Female = 0)',
        '1-Mile (1.6 km) Walk Time (T, decimal min)',
        'Immediate Heart Rate (HR)',
        'Calculated VO2 Max'
      ]
    },
    resultLines: [
      '1 mile (1.6 km) walk time = ________ minutes; Immediate heart rate = ________ bpm.',
      'Estimated VO2 Max = ________ ml/kg/min. Fitness level = ________.'
    ],
    safetyAndContraindications: [
      'Brisk walking only — do not jog or sprint.',
      'Avoid testing in extreme heat; keep water available and cool down for 3 minutes after finishing.'
    ],
    vivaPoints: [
      { q: 'How long is 1 mile in kilometres and metres?', a: '1.6 km (1609 metres).' },
      { q: 'What is VO2 Max in simple words?', a: 'The highest amount of oxygen your body can take in and use in one minute during exercise.' },
      { q: 'What is the gender value (G) in the Rockport formula?', a: '1 for male and 0 for female.' },
      { q: 'Why is this test good for beginners and older adults?', a: 'It uses brisk walking instead of hard running, making it safe and low-impact.' },
      { q: 'When must heart rate be measured?', a: 'Immediately after crossing the 1-mile finish line.' }
    ],
    diagram: {
      diagramKey: 't-rockport',
      figNumber: 'Fig. E.9',
      caption: 'Fig. E.9 Rockport One Mile (1.6 km) Fast Walk Test & Immediate Pulse Check',
      alt: 'Diagram showing a measured 1 mile (1.6 km) oval walking path with a brisk walker, Start/Finish line, stopwatch recording time in minutes, and immediate wrist/neck pulse check at the finish.',
      drawInstructions: [
        'Draw a flat oval walking route labelled Total Distance = 1 mile (1.6 km / 1609 m).',
        'Sketch a brisk walker (one foot on ground) and label Walk Fast — No Jogging.',
        'At the Finish Line, draw a stopwatch (minutes) and an immediate heart-rate pulse check icon (bpm).'
      ],
      labels: ['Start / Finish Line', '1 Mile = 1.6 km (1609 m)', 'Brisk Walk (No Jog)', 'Immediate HR (bpm)']
    }
  },

  // =========================================================================
  // 4. BMR CALCULATION (3 spreads: A, B, C)
  // =========================================================================
  {
    id: 't-bmr-harris',
    sectionId: 'theory-extra',
    shortTitle: 'BMR A: Harris-Benedict',
    title: 'BMR Calculation — Spread A: Revised Harris-Benedict Equation',
    subtitle: 'Theory & Viva Extra · Class 12 Unit 6 · Men & Women Shown Separately (Not Compulsory)',
    groupTag: 'BMR Calculation',
    aim: 'To understand Basal Metabolic Rate (BMR) and write the Revised Harris-Benedict Equation (1984) separately for Men and Women.',
    equipment: [
      'Weighing scale (kg)',
      'Stadiometer / height measuring tape (cm)',
      'Calculator, pen, and blank calculation sheet'
    ],
    procedure: [
      'Measure the person’s weight accurately in kilograms (kg).',
      'Measure the person’s standing height accurately in centimetres (cm).',
      'Note the exact age in years and biological sex (Man or Woman).',
      'Choose the correct Revised Harris-Benedict Equation (1984, Roza & Shizgal) shown below.',
      'Multiply weight, height, and age by their respective numbers first, then add and subtract carefully.',
      'Write the final BMR in kcal/day (kilocalories burned per day at complete rest).'
    ],
    scoringHeading: 'Revised Harris-Benedict Equation (1984)',
    scoringNotes: [
      'BMR (Basal Metabolic Rate) is the minimum number of calories your body needs in one day just to stay alive at complete rest (breathing, heartbeat, body warmth).'
    ],
    formulas: [
      {
        label: 'For Men (Revised Harris-Benedict)',
        expression: 'BMR = 88.362 + (13.397 × weight in kg) + (4.799 × height in cm) − (5.677 × age in years)',
        note: 'Unit: kcal/day.'
      },
      {
        label: 'For Women (Revised Harris-Benedict)',
        expression: 'BMR = 447.593 + (9.247 × weight in kg) + (3.098 × height in cm) − (4.330 × age in years)',
        note: 'Unit: kcal/day.'
      }
    ],
    observationTable: {
      title: 'Blank Input & Calculation Sheet (No Demo Data)',
      columns: [
        { key: 'item', label: 'Step' },
        { key: 'val', label: 'Value', numeric: true },
        { key: 'unit', label: 'Unit' }
      ],
      rowLabels: [
        'Weight',
        'Height',
        'Age',
        'Constant (88.362 M / 447.593 W)',
        'Weight Term',
        'Height Term',
        'Age Term (subtract)',
        'Final BMR (Revised Harris-Benedict)'
      ]
    },
    resultLines: ['BMR calculated using the Revised Harris-Benedict Equation = ________ kcal/day.'],
    safetyAndContraindications: [
      'Use exact units: weight in kg (not lb) and height in cm (not m or feet).',
      'BMR is an estimate for resting energy; athletes need extra calories based on daily activity.'
    ],
    vivaPoints: [
      { q: 'What is the full form of BMR?', a: 'Basal Metabolic Rate.' },
      { q: 'What does BMR mean in simple words?', a: 'The minimum daily calories the body burns at complete rest to keep organs working.' },
      { q: 'When was the Harris-Benedict equation revised?', a: 'In 1984 by Roza and Shizgal (original was 1919).' },
      { q: 'What are the exact units used in the formula?', a: 'Weight in kg, height in cm, age in years, and answer in kcal/day.' },
      { q: 'What happens to BMR as age increases?', a: 'BMR slowly decreases (that is why the age term is subtracted).' }
    ],
    diagram: {
      diagramKey: 't-bmr-harris',
      figNumber: 'Fig. E.10',
      caption: 'Fig. E.10 Revised Harris-Benedict Equation (1984) — Men vs Women Formula Card',
      alt: 'Visual formula card showing 3 inputs Weight (kg), Height (cm), and Age (years) feeding into two separate boxes for Revised Harris-Benedict BMR Equation for Men and Women outputting kcal/day.',
      drawInstructions: [
        'Draw three input boxes: Weight (kg), Height (cm), and Age (years).',
        'Draw arrows to two clean boxes: Men Formula and Women Formula (Revised Harris-Benedict, 1984).',
        'Write the final output box labelled BMR (kcal/day).'
      ],
      labels: ['Weight (kg)', 'Height (cm)', 'Age (years)', 'Men: +88.362', 'Women: +447.593', 'Output: kcal/day']
    }
  },
  {
    id: 't-bmr-mifflin',
    sectionId: 'theory-extra',
    shortTitle: 'BMR B: Mifflin-St Jeor',
    title: 'BMR Calculation — Spread B: Mifflin-St Jeor Equation',
    subtitle: 'Theory & Viva Extra · Class 12 Unit 6 · Men & Women Shown Separately (Not Compulsory)',
    groupTag: 'BMR Calculation',
    aim: 'To write and apply the Mifflin-St Jeor Equation (1990) separately for Men and Women to estimate Basal Metabolic Rate (BMR).',
    equipment: [
      'Weighing scale (kg)',
      'Stadiometer / height measuring tape (cm)',
      'Calculator, pen, and blank calculation sheet'
    ],
    procedure: [
      'Measure the person’s weight in kilograms (kg).',
      'Measure the person’s standing height in centimetres (cm).',
      'Note the exact age in years and select the Men or Women Mifflin-St Jeor formula.',
      'Calculate (10 × weight in kg) + (6.25 × height in cm) − (5 × age in years).',
      'For Men, add 5 at the end. For Women, subtract 161 at the end.',
      'Record the final BMR in kcal/day.'
    ],
    scoringHeading: 'Mifflin-St Jeor Equation (1990)',
    scoringNotes: [
      'Notice the first three parts (10 × weight + 6.25 × height − 5 × age) are identical for both men and women; only the final number (+5 or −161) changes.'
    ],
    formulas: [
      {
        label: 'For Men (Mifflin-St Jeor)',
        expression: 'BMR = (10 × weight in kg) + (6.25 × height in cm) − (5 × age in years) + 5',
        note: 'Unit: kcal/day.'
      },
      {
        label: 'For Women (Mifflin-St Jeor)',
        expression: 'BMR = (10 × weight in kg) + (6.25 × height in cm) − (5 × age in years) − 161',
        note: 'Unit: kcal/day.'
      }
    ],
    observationTable: {
      title: 'Blank Input & Calculation Sheet (No Demo Data)',
      columns: [
        { key: 'item', label: 'Step' },
        { key: 'val', label: 'Value', numeric: true },
        { key: 'unit', label: 'Unit' }
      ],
      rowLabels: [
        'Weight',
        'Height',
        'Age',
        '10 × Weight (kg)',
        '6.25 × Height (cm)',
        '5 × Age (years) [subtract]',
        'Adjustment (+5 Men / −161 Women)',
        'Final BMR (Mifflin-St Jeor)'
      ]
    },
    resultLines: ['BMR calculated using the Mifflin-St Jeor Equation = ________ kcal/day.'],
    safetyAndContraindications: [
      'Check that weight is in kg and height is in cm before substituting.',
      'Do not confuse the +5 (men) and −161 (women) signs.'
    ],
    vivaPoints: [
      { q: 'When was the Mifflin-St Jeor equation introduced?', a: 'In 1990.' },
      { q: 'What is the ending constant for Men and Women?', a: '+5 for Men and −161 for Women.' },
      { q: 'Why do many modern nutritionists prefer Mifflin-St Jeor?', a: 'It is newer and generally gives slightly closer estimates for modern populations.' },
      { q: 'Name three factors that affect BMR.', a: 'Age, gender, and body weight/height (also muscle mass and genetics).' },
      { q: 'What is the unit of BMR?', a: 'kcal/day (calories per day).' }
    ],
    diagram: {
      diagramKey: 't-bmr-mifflin',
      figNumber: 'Fig. E.11',
      caption: 'Fig. E.11 Mifflin-St Jeor Equation (1990) — Men (+5) vs Women (−161)',
      alt: 'Visual formula flow showing shared base calculation (10 × kg) + (6.25 × cm) minus (5 × age) branching into +5 for Men and minus 161 for Women to give BMR in kcal/day.',
      drawInstructions: [
        'Draw a top shared box: (10 × kg) + (6.25 × cm) − (5 × age).',
        'Branch into two clean boxes: Men (+ 5) and Women (− 161).',
        'Label all units (kg, cm, years) and final output BMR (kcal/day).'
      ],
      labels: ['10 × Weight (kg)', '6.25 × Height (cm)', '− 5 × Age (yrs)', 'Men: + 5', 'Women: − 161']
    }
  },
  {
    id: 't-bmr-compare',
    sectionId: 'theory-extra',
    shortTitle: 'BMR C: Comparison Table',
    title: 'BMR Calculation — Spread C: Comparison & Blank Calculation Table',
    subtitle: 'Theory & Viva Extra · Class 12 Unit 6 · Side-by-Side Comparison (No Demo Data)',
    groupTag: 'BMR Calculation',
    aim: 'To compare the Revised Harris-Benedict and Mifflin-St Jeor BMR equations side by side and record one clean blank calculation.',
    equipment: ['Calculator', 'Pen and ruler', 'Measured height (cm) and weight (kg) when filling'],
    procedure: [
      'Copy the comparison table neatly showing differences between both BMR equations.',
      'Leave the calculation table completely blank until you record a real reading.',
      'Compute BMR using both equations for the same height, weight, age, and gender.',
      'Find the small difference (in kcal/day) between the two equations.',
      'Optionally multiply BMR by an activity factor to know daily total energy needed.'
    ],
    scoringHeading: 'Comparison Table & Activity Reference',
    normsTables: [
      {
        title: 'Revised Harris-Benedict vs Mifflin-St Jeor',
        headers: ['Feature', 'Revised Harris-Benedict (1984)', 'Mifflin-St Jeor (1990)'],
        rows: [
          ['Year / Source', '1919 original; revised 1984 (Roza & Shizgal)', '1990 (Mifflin et al.)'],
          ['Inputs Needed', 'Weight (kg), Height (cm), Age (yrs), Sex', 'Weight (kg), Height (cm), Age (yrs), Sex'],
          ['Men Formula', '88.362 + 13.397W + 4.799H − 5.677A', '10W + 6.25H − 5A + 5'],
          ['Women Formula', '447.593 + 9.247W + 3.098H − 4.330A', '10W + 6.25H − 5A − 161'],
          ['Ease of Math', 'More decimal places (longer calculation)', 'Simpler numbers; same base for both sexes'],
          ['Typical Tendency', 'Slightly higher estimate (~5%) for some adults', 'Widely used modern estimate']
        ],
        footnote: 'W = weight (kg), H = height (cm), A = age (years).'
      },
      {
        title: 'Daily Activity Multiplier (Optional Reference: BMR × Factor)',
        headers: ['Activity Level', 'Simple Description', 'Multiplier'],
        rows: [
          ['Sedentary', 'Little or no exercise', 'BMR × 1.2'],
          ['Lightly Active', 'Light sport 1–3 days/week', 'BMR × 1.375'],
          ['Moderately Active', 'Moderate sport 3–5 days/week', 'BMR × 1.55'],
          ['Very Active', 'Hard sport 6–7 days/week', 'BMR × 1.725']
        ]
      }
    ],
    observationTable: {
      title: 'Blank Calculation Table (No Demo Name, Age, Weight, or Height Filled)',
      columns: [
        { key: 'field', label: 'Detail / Result' },
        { key: 'entry', label: 'Fill Here (Blank)', placeholder: '________' },
        { key: 'unit', label: 'Unit' }
      ],
      rowLabels: [
        'Age',
        'Gender (Man / Woman)',
        'Weight',
        'Height',
        'BMR (Revised Harris-Benedict)',
        'BMR (Mifflin-St Jeor)',
        'Difference Between Both'
      ],
      note: 'Do not write demo names or fake values here. Fill only when assigned by teacher.'
    },
    resultLines: [
      'Revised Harris-Benedict BMR = ________ kcal/day; Mifflin-St Jeor BMR = ________ kcal/day.',
      'Difference between both formulas = ________ kcal/day.'
    ],
    vivaPoints: [
      { q: 'Why do both equations give slightly different answers?', a: 'They were built from different study groups in different years using different constants.' },
      { q: 'Which equation has simpler numbers to calculate by hand?', a: 'The Mifflin-St Jeor equation.' },
      { q: 'How do you estimate total daily calories from BMR?', a: 'Multiply BMR by the person’s daily activity factor (1.2 to 1.725).' },
      { q: 'Why does muscle mass raise BMR?', a: 'Muscle tissue burns more energy at rest than fat tissue.' },
      { q: 'Can you have a BMR of 0?', a: 'No, your heart, brain, and lungs constantly burn calories even during sleep.' }
    ],
    diagram: {
      diagramKey: 't-bmr-compare',
      figNumber: 'Fig. E.12',
      caption: 'Fig. E.12 Daily Energy Breakdown (BMR vs Activity) & Two-Equation Comparison',
      alt: 'Diagram comparing Revised Harris-Benedict (1984) and Mifflin-St Jeor (1990) beside a pie/bar breakdown showing resting BMR uses about 60–70% of daily calories, physical activity 20–30%, and digestion 10%.',
      drawInstructions: [
        'Draw a simple bar chart showing where daily calories go: BMR at rest (~65%), Activity (~25%), Digestion (~10%).',
        'Beside it, draw two side-by-side comparison boxes: 1984 vs 1990.',
        'Do not write any fake student numbers or names.'
      ],
      labels: ['BMR at Rest (~65%)', 'Activity (~25%)', 'Digestion (~10%)', '1984 vs 1990']
    }
  },

  // =========================================================================
  // 5. JOHNSON-METHENY TEST OF MOTOR EDUCABILITY (5 spreads)
  // =========================================================================
  {
    id: 't-jm-intro',
    sectionId: 'theory-extra',
    shortTitle: 'Johnson-Metheny: Intro',
    title: 'Johnson-Metheny Test of Motor Educability (Mat & Overview)',
    subtitle: 'Theory & Viva Extra · Class 12 Unit 6 · Neuromuscular Skill & Total 40 Marks (Not Compulsory)',
    groupTag: 'Johnson-Metheny Test',
    aim: 'To measure neuromuscular skill capacity (motor educability — how easily a person learns new physical movements) using 4 marked-mat stunts.',
    equipment: [
      'Gymnasium mat with canvas marking: 15 feet long × 2 feet wide (4.57 m × 0.61 m)',
      '10 equal transverse lanes of 1.5 feet (45.7 cm) each, with alternate lanes shaded and 3/4-inch (2 cm) lines',
      'Centre target lane 1 foot (30.5 cm) wide lengthwise with 3-inch (7.5 cm) outer side margins',
      'Chalk / tape and blank scoring sheet'
    ],
    procedure: [
      'Set up the marked Johnson-Metheny mat (15 ft × 2 ft / 4.57 m × 0.61 m) on a flat, safe indoor floor with extra padding around it.',
      'Explain clearly that the mat is divided into 10 equal crosswise sections of 1.5 ft (45.7 cm) each; alternate sections are marked.',
      'Note: In the standard Johnson-Metheny revision (1938), boys perform all 4 stunts (total 40 marks) and girls perform 3 stunts (Front Roll, Back Roll, Jumping Half-Turns). Here all 4 stunts are shown with 10 marks each (total 40 marks).',
      'Demonstrate each stunt once slowly before testing.',
      'Give one clean trial for each stunt, deducting 1 mark per specific error (stepping outside side lines, missing target zone, or poor form) as listed on each stunt page.',
      'Add the marks of all 4 stunts (10 × 4 = 40 marks total).'
    ],
    scoringHeading: 'Scoring Table (Each Stunt 10 Marks, Total 40 Marks)',
    normsTables: [
      {
        title: 'Johnson-Metheny Complete Scoring Breakdown',
        headers: ['S.No', 'Stunt Name', 'Target Performed', 'Max Marks'],
        rows: [
          ['1', 'Front Roll', '2 complete front rolls (1st in zones 1–2, 2nd in zones 3–4)', '10 marks'],
          ['2', 'Back Roll', '2 complete back rolls across marked lanes', '10 marks'],
          ['3', 'Jumping Half-Turns', '4 jumps of 180° alternating direction across alternate lanes', '10 marks'],
          ['4', 'Jumping Full-Turns', '5 jumps of 360° across the mat turning in the same direction', '10 marks'],
          ['Total', 'All 4 Stunts Combined', 'Sum of all 4 stunt scores', '40 marks']
        ],
        footnote: 'Each stunt is scored out of 10 marks; total maximum = 40 marks. (Historically girls complete stunts 1–3 out of 30 marks.)'
      }
    ],
    observationTable: {
      title: 'Total Score Sheet (Blank — Out of 40 Marks)',
      columns: [
        { key: 'stunt', label: 'Stunt' },
        { key: 'max', label: 'Max Marks' },
        { key: 'deduct', label: 'Deductions' },
        { key: 'score', label: 'Marks Scored', numeric: true, validationKind: 'marks_10' }
      ],
      rowLabels: [
        '1. Front Roll (Max 10)',
        '2. Back Roll (Max 10)',
        '3. Jumping Half-Turns (Max 10)',
        '4. Jumping Full-Turns (Max 10)',
        'Total Score (Max 40)'
      ]
    },
    resultLines: ['Total Johnson-Metheny Motor Educability score = ________ / 40 marks.'],
    safetyAndContraindications: [
      'Always use a soft, clean gymnastics mat with extra safety space around the edges.',
      'Warm up the neck, wrists, spine, and ankles before doing rolls or jumping turns.',
      'Avoid rolls if a student has neck, spinal, or shoulder injury.'
    ],
    vivaPoints: [
      { q: 'What is motor educability?', a: 'The ability to learn new motor skills and body movements quickly and accurately.' },
      { q: 'What are the dimensions of the Johnson-Metheny test mat?', a: '15 feet long by 2 feet wide (4.57 m × 0.61 m).' },
      { q: 'How many transverse lanes are marked on the mat?', a: '10 equal lanes, each 1.5 feet (45.7 cm) wide.' },
      { q: 'How many stunts are in the test and what is the total score?', a: '4 stunts, 10 marks each, making 40 marks total.' },
      { q: 'How many stunts were in the original Johnson test (1932) before Metheny revised it?', a: '10 stunts; Eleanor Metheny shortened it to 4 stunts in 1938.' }
    ],
    diagram: {
      diagramKey: 't-jm-intro',
      figNumber: 'Fig. E.13',
      caption: 'Fig. E.13 Johnson-Metheny Test Mat Marking (15 ft × 2 ft / 4.57 m × 0.61 m)',
      alt: 'Top-view diagram of the Johnson-Metheny test mat measuring 15 feet (4.57 m) long by 2 feet (0.61 m) wide, divided into 10 equal 1.5-foot (45.7 cm) lanes with alternate lanes shaded and centre target lane.',
      drawInstructions: [
        'Draw a long horizontal rectangle labelled 15 ft (4.57 m) long × 2 ft (0.61 m) wide.',
        'Divide it into 10 equal vertical sections numbered 1 to 10 (each 1.5 ft / 45.7 cm wide); shade alternate lanes.',
        'Draw the dashed centre line and label Start End, Finish End, and Side Boundary Lines.'
      ],
      labels: ['15 ft (4.57 m) Long', '2 ft (0.61 m) Wide', '10 Lanes × 1.5 ft (45.7 cm)', 'Centre Target Line', 'Start → Finish']
    }
  },
  {
    id: 't-jm-front-roll',
    sectionId: 'theory-extra',
    shortTitle: '1. Front Roll',
    title: 'Johnson-Metheny Stunt 1: Front Roll',
    subtitle: 'Theory & Viva Extra · Johnson-Metheny Test · Max 10 Marks (5 + 5)',
    groupTag: 'Johnson-Metheny Test',
    aim: 'To execute two controlled forward rolls in a straight line inside the marked zones of the Johnson-Metheny mat.',
    equipment: ['Marked Johnson-Metheny mat (15 ft × 2 ft / 4.57 m × 0.61 m)', 'Scoring sheet and pen'],
    procedure: [
      'Start Position: Stand just outside the start edge of the marked mat facing lengthwise (ignoring the middle line).',
      'Crouch down, place palms flat inside the mat width, and tuck the chin tightly toward the chest.',
      'Perform the FIRST complete front roll smoothly over the rounded upper back, landing inside the first half of the mat (up to lane 5 / centre line).',
      'Without leaving the mat or losing line, perform the SECOND complete front roll in the second half (lanes 6–10) ending near the finish end.',
      'Keep your whole body inside the 2-foot side boundaries throughout both rolls.'
    ],
    scoringHeading: 'Scoring Rules (10 Marks Total = 5 Marks per Roll)',
    scoringNotes: [
      'Each front roll carries 5 marks (2 rolls × 5 = 10 marks).',
      'Deduct 2 marks for each roll that crosses over the left side line; deduct 2 marks for crossing the right side line; deduct 1 mark for failing to complete a true roll.'
    ],
    normsTables: [
      {
        title: 'Front Roll Marking guide (Max 10 Marks)',
        headers: ['Roll', 'Max Marks', 'Deductions (Errors)'],
        rows: [
          ['Roll 1 (First Half)', '5 marks', '−2 left boundary, −2 right boundary, −1 incomplete roll'],
          ['Roll 2 (Second Half)', '5 marks', '−2 left boundary, −2 right boundary, −1 incomplete roll'],
          ['Total', '10 marks', 'Minimum score = 0']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'roll', label: 'Roll' },
        { key: 'errors', label: 'Errors Noted' },
        { key: 'marks', label: 'Marks (out of 5)', numeric: true, validationKind: 'marks_10' }
      ],
      rowLabels: ['Front Roll 1', 'Front Roll 2', 'Total (out of 10)']
    },
    resultLines: ['Front Roll score = ________ / 10 marks.'],
    safetyAndContraindications: [
      'Always tuck the chin to the chest so weight rolls over the upper back, never the top of the head.',
      'Avoid if the student has neck, back, or shoulder pain.'
    ],
    vivaPoints: [
      { q: 'How many front rolls are performed?', a: 'Two complete front rolls.' },
      { q: 'What are the maximum marks for Front Roll?', a: '10 marks (5 marks for each roll).' },
      { q: 'Which body part should touch the mat first during the roll?', a: 'The upper back / shoulders — not the crown of the head.' },
      { q: 'How many marks are deducted for going over a side line?', a: '2 marks for each side boundary crossed on a roll.' },
      { q: 'Where does the student stand to start?', a: 'Just outside the start end of the marked mat.' }
    ],
    diagram: {
      diagramKey: 't-jm-front-roll',
      figNumber: 'Fig. E.14',
      caption: 'Fig. E.14 Johnson-Metheny Front Roll — Two Rolls Inside 10-Lane Mat',
      alt: 'Sequence diagram of Front Roll showing crouch start with chin tucked, tucked roll 1 across first half of mat, and tucked roll 2 across second half staying inside the 2-foot boundaries.',
      drawInstructions: [
        'Draw a side view of the crouch start, tucked forward roll 1, and tucked forward roll 2 on the mat.',
        'Label Chin Tucked, Roll on Upper Back, Roll 1 (5 marks), and Roll 2 (5 marks).',
        'Show the top-view mat strip staying inside the 2 ft side lines.'
      ],
      labels: ['Start: Crouch + Chin Tucked', 'Roll 1 (Lanes 1–5 · 5 M)', 'Roll 2 (Lanes 6–10 · 5 M)', 'Stay Inside 2 ft Width']
    }
  },
  {
    id: 't-jm-back-roll',
    sectionId: 'theory-extra',
    shortTitle: '2. Back Roll',
    title: 'Johnson-Metheny Stunt 2: Back Roll',
    subtitle: 'Theory & Viva Extra · Johnson-Metheny Test · Max 10 Marks (5 + 5)',
    groupTag: 'Johnson-Metheny Test',
    aim: 'To perform two smooth backward rolls straight down the Johnson-Metheny mat while staying inside the side boundaries.',
    equipment: ['Marked Johnson-Metheny mat (15 ft × 2 ft / 4.57 m × 0.61 m)', 'Scoring sheet and pen'],
    procedure: [
      'Start Position: Stand just outside the start edge of the mat with your BACK facing the marked area.',
      'Crouch low, tuck the chin to the chest, and hold open palms beside your ears facing upward.',
      'Roll backward smoothly over the rounded back, push gently off the mat with both palms, and finish the FIRST back roll within the first half of the mat.',
      'Immediately perform the SECOND complete back roll through the second half toward the finish end.',
      'Stay strictly inside the 2-foot side lines throughout both rolls.'
    ],
    scoringHeading: 'Scoring Rules (10 Marks Total = 5 Marks per Roll)',
    normsTables: [
      {
        title: 'Back Roll Marking guide (Max 10 Marks)',
        headers: ['Roll', 'Max Marks', 'Deductions (Errors)'],
        rows: [
          ['Back Roll 1 (First Half)', '5 marks', '−2 left line, −2 right line, −1 incomplete roll'],
          ['Back Roll 2 (Second Half)', '5 marks', '−2 left line, −2 right line, −1 incomplete roll'],
          ['Total', '10 marks', 'Minimum score = 0']
        ]
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'roll', label: 'Roll' },
        { key: 'errors', label: 'Errors Noted' },
        { key: 'marks', label: 'Marks (out of 5)', numeric: true, validationKind: 'marks_10' }
      ],
      rowLabels: ['Back Roll 1', 'Back Roll 2', 'Total (out of 10)']
    },
    resultLines: ['Back Roll score = ________ / 10 marks.'],
    safetyAndContraindications: [
      'Keep palms pushing beside the ears to protect the neck during the roll.',
      'Have a teacher spot beginners; skip if there is any neck or wrist injury.'
    ],
    vivaPoints: [
      { q: 'Which direction does the student face at the start of Back Roll?', a: 'Away from the mat (back toward the mat).' },
      { q: 'How many back rolls are done?', a: 'Two complete back rolls.' },
      { q: 'Why are palms placed beside the ears?', a: 'To push off the mat and take pressure away from the neck.' },
      { q: 'What are the maximum marks?', a: '10 marks (5 marks per roll).' },
      { q: 'How is Back Roll scored compared to Front Roll?', a: 'Same scoring: 5 marks per roll, deducting 2 for crossing each side line and 1 for incomplete roll.' }
    ],
    diagram: {
      diagramKey: 't-jm-back-roll',
      figNumber: 'Fig. E.15',
      caption: 'Fig. E.15 Johnson-Metheny Back Roll — Two Backward Rolls (5 + 5 Marks)',
      alt: 'Sequence diagram of Back Roll showing student facing away from mat, palms beside ears, rolling backward smoothly twice inside the marked mat lanes.',
      drawInstructions: [
        'Draw the student crouched facing away from the mat with palms raised beside ears.',
        'Show two curved backward roll arrows across the first and second halves of the mat.',
        'Label Back to Mat, Palms Push Beside Ears, Back Roll 1 (5 M), and Back Roll 2 (5 M).'
      ],
      labels: ['Start: Back to Mat', 'Palms Beside Ears', 'Back Roll 1 (5 M)', 'Back Roll 2 (5 M)']
    }
  },
  {
    id: 't-jm-half-turns',
    sectionId: 'theory-extra',
    shortTitle: '3. Jumping Half-Turns',
    title: 'Johnson-Metheny Stunt 3: Jumping Half-Turns (180°)',
    subtitle: 'Theory & Viva Extra · Johnson-Metheny Test · Max 10 Marks',
    groupTag: 'Johnson-Metheny Test',
    aim: 'To test airborne body control, spatial orientation, and dynamic landing balance through 180° jumping half-turns across marked lanes.',
    equipment: ['Marked Johnson-Metheny mat (15 ft × 2 ft / 4.57 m × 0.61 m)', 'Scoring sheet and pen'],
    procedure: [
      'Start Position: Stand with feet together inside the first marked square (or on the start line) facing down the mat.',
      'Jump forward with both feet together into the first white target lane, making a HALF-TURN (180°) in the air to either right or left, landing facing backward.',
      'Jump backward-over-shoulder to the next target lane (skipping the black lane), making a 180° half-turn in the OPPOSITE direction to face forward again.',
      'Continue jumping across the remaining marked white lanes alternating the turn direction (right, left, right, left) for 4 jumps total.',
      'Land cleanly on both feet inside each target lane without stepping on the lines or losing balance.'
    ],
    scoringHeading: 'Scoring Rules (10 Marks Total)',
    normsTables: [
      {
        title: 'Jumping Half-Turns Marking guide (Max 10 Marks)',
        headers: ['Rule / Criterion', 'Marks'],
        rows: [
          ['Perfect execution of all 4 half-turns', '10 marks'],
          ['Stepping on a line / outside target lane', '−2 marks per error'],
          ['Failing to turn full 180° or not alternating direction', '−2 marks per error'],
          ['Losing balance / touching hand to mat on landing', '−2 marks per error']
        ],
        footnote: 'Start at 10 marks and subtract 2 marks for each error (minimum 0).'
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'jump', label: 'Jump' },
        { key: 'dir', label: 'Turn Direction (L/R)' },
        { key: 'err', label: 'Deduction (−2 each)' },
        { key: 'note', label: 'Landing Note' }
      ],
      rowLabels: [
        'Jump 1 (180°)',
        'Jump 2 (180° opposite)',
        'Jump 3 (180°)',
        'Jump 4 (180° opposite)',
        'Total Score (10 − errors)'
      ]
    },
    resultLines: ['Jumping Half-Turns score = ________ / 10 marks.'],
    safetyAndContraindications: [
      'Land softly with slightly bent knees to cushion ankle and knee joints.',
      'Avoid if suffering from ankle sprain, knee pain, or dizziness.'
    ],
    vivaPoints: [
      { q: 'How many degrees is a half-turn?', a: '180 degrees.' },
      { q: 'Do you turn in the same direction or opposite direction on each jump?', a: 'Alternate (opposite) direction on each consecutive jump.' },
      { q: 'How many jumps are completed in Jumping Half-Turns?', a: 'Four 180° jumps across the marked target lanes.' },
      { q: 'What are the maximum marks for this stunt?', a: '10 marks (subtract 2 marks for each jump error).' },
      { q: 'How should both feet land?', a: 'Together, inside the target lane, without stepping on the lines.' }
    ],
    diagram: {
      diagramKey: 't-jm-half-turns',
      figNumber: 'Fig. E.16',
      caption: 'Fig. E.16 Johnson-Metheny Jumping Half-Turns (180° Alternating)',
      alt: 'Top-and-side diagram of the marked mat showing 4 consecutive jumping arcs into alternate white target lanes with curved 180-degree arrows alternating right and left.',
      drawInstructions: [
        'Draw the 10-lane mat strip with alternate lanes shaded.',
        'Draw 4 curved jump arcs into the white target lanes with 180° turn arrows alternating R → L → R → L.',
        'Label Start, 180° Half-Turn (Alternate Direction), and Max 10 Marks.'
      ],
      labels: ['Start (Feet Together)', '180° Right', '180° Left', 'Alternate Lanes', 'Max 10 Marks']
    }
  },
  {
    id: 't-jm-full-turns',
    sectionId: 'theory-extra',
    shortTitle: '4. Jumping Full-Turns',
    title: 'Johnson-Metheny Stunt 4: Jumping Full-Turns (360°)',
    subtitle: 'Theory & Viva Extra · Johnson-Metheny Test · Max 10 Marks',
    groupTag: 'Johnson-Metheny Test',
    aim: 'To evaluate full-body rotational coordination, agility, and landing stability through 360° jumping full-turns in the same direction.',
    equipment: ['Marked Johnson-Metheny mat (15 ft × 2 ft / 4.57 m × 0.61 m)', 'Scoring sheet and pen'],
    procedure: [
      'Start Position: Stand with feet together outside the start edge of the mat facing lengthwise.',
      'Jump forward with both feet together into the first white target lane, completing a FULL TURN (360°) in the air so you land facing forward again.',
      'Continue jumping across the next marked white target lanes (5 jumps total), turning 360° in the SAME direction (all right OR all left) on every jump.',
      'Land cleanly on both feet inside each target lane without losing balance or stepping outside the boundary lines.',
      'Pause briefly only if needed for balance without taking extra steps.'
    ],
    scoringHeading: 'Scoring Rules (10 Marks Total)',
    normsTables: [
      {
        title: 'Jumping Full-Turns Marking guide (Max 10 Marks)',
        headers: ['Rule / Criterion', 'Marks'],
        rows: [
          ['Perfect execution of all 5 full 360° turns', '10 marks'],
          ['Failing to land on both feet inside target lane', '−2 marks per jump'],
          ['Turning less than full 360° or changing turn direction', '−2 marks per jump'],
          ['Losing balance / touching mat with hand / stepping on line', '−2 marks per jump']
        ],
        footnote: 'Each of the 5 jumps is worth 2 marks (5 × 2 = 10 marks max). Minimum score = 0.'
      }
    ],
    observationTable: {
      title: 'Observation Table (Blank)',
      columns: [
        { key: 'jump', label: 'Jump' },
        { key: 'dir', label: 'Same Direction (L/R)' },
        { key: 'err', label: 'Deduction (−2 each)' },
        { key: 'note', label: 'Landing Note' }
      ],
      rowLabels: [
        'Jump 1 (360°)',
        'Jump 2 (360°)',
        'Jump 3 (360°)',
        'Jump 4 (360°)',
        'Jump 5 (360°)',
        'Total Score (10 − errors)'
      ]
    },
    resultLines: ['Jumping Full-Turns score = ________ / 10 marks.'],
    safetyAndContraindications: [
      'Spot a fixed point ahead on each landing to avoid dizziness.',
      'Land softly with knees slightly bent; avoid in ankle/knee injury or vertigo.'
    ],
    vivaPoints: [
      { q: 'How many degrees is a full-turn?', a: '360 degrees (landing facing the same forward direction).' },
      { q: 'Do you alternate turn direction in Jumping Full-Turns?', a: 'No, every jump turns in the same direction (all right or all left).' },
      { q: 'How many jumps are completed in Jumping Full-Turns?', a: 'Five 360° jumps across the white lanes (2 marks each = 10 marks).' },
      { q: 'What is the total score of all 4 Johnson-Metheny stunts?', a: '40 marks (10 marks per stunt).' },
      { q: 'How can a student avoid dizziness during 360° turns?', a: 'Focus the eyes quickly on a fixed point ahead and pause briefly on landing.' }
    ],
    diagram: {
      diagramKey: 't-jm-full-turns',
      figNumber: 'Fig. E.17',
      caption: 'Fig. E.17 Johnson-Metheny Jumping Full-Turns (360° Same Direction)',
      alt: 'Top-and-side diagram of the marked mat showing 5 consecutive jumping arcs into alternate white target lanes with circular 360-degree arrows all rotating in the same direction.',
      drawInstructions: [
        'Draw the 10-lane mat strip with alternate lanes shaded.',
        'Draw 5 jump arcs into the white lanes with 360° full-circle arrows all turning the SAME way.',
        'Label Start, 360° Full Turn (Same Direction), 5 Jumps × 2 M = 10 Marks, and Finish.'
      ],
      labels: ['Start (Outside Edge)', '360° Same Direction', '5 Jumps × 2 M = 10 M', 'Land Both Feet Together']
    }
  }
];
