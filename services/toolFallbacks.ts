import { BiomechanicsConcept, FitnessAssessment, TestPaper } from '../types.ts';
import { evaluateSAIScore, SAITestType } from './saiBenchmarkEngine.ts';
import { calculateExactBMI, parseFitnessValue } from '../utils/bmiUtils.ts';

/**
 * High-Yield CBSE Practical Assessment Rubric Fallback
 */
export const buildGamesRubricFallback = (
  sport: string,
  totalMarks: number,
  numSkills: number,
  components: string[] = []
) => {
  const s = (sport || 'General Sports').trim();
  const lower = s.toLowerCase();

  let defaultSkills = [
    { name: 'Core Ball / Implement Control & Grip', criteria: ['Demonstrates correct preparatory stance and body balance', 'Executes fluid hand-eye or foot-eye coordination under pressure'] },
    { name: 'Passing & Tactical Distribution', criteria: ['Accurate trajectory, appropriate speed, and team positioning', 'Scans court/field before releasing pass'] },
    { name: 'Finishing / Scoring Technique', criteria: ['Correct biomechanical kinematic chain and follow-through', 'Consistency and target placement against opposition'] },
    { name: 'Defensive Positioning & Footwork', criteria: ['Maintains low center of gravity and lateral mobility', 'Anticipates opponent moves and enforces clean legal contact'] },
    { name: 'Game Sense & Tactical Decision Making', criteria: ['Understands spatial awareness, transition offense/defense', 'Demonstrates sportsmanship and adheres to official rules'] }
  ];

  if (lower.includes('football') || lower.includes('soccer')) {
    defaultSkills = [
      { name: 'Dribbling & Close Ball Control', criteria: ['Controlled touch with inside/outside of both feet', 'Shields ball effectively with low center of gravity'] },
      { name: 'Short & Long Passing Accuracy', criteria: ['Non-kicking foot planted firmly pointing toward target', 'Crisp ground push-pass and accurate lofted delivery'] },
      { name: 'Shooting Mechanics & Finishing', criteria: ['Strikes through center of ball with laces/instep', 'Controlled follow-through with torso leaning over ball'] },
      { name: 'Ball Trapping & Receiving', criteria: ['Cushions incoming ball with sole, inside foot, or chest', 'Immediately sets ball into space away from opponent'] }
    ];
  } else if (lower.includes('basket')) {
    defaultSkills = [
      { name: 'Dribbling & Crossover Footwork', criteria: ['Fingertip control below waist without looking down', 'Explosive crossover hesitation and protect-arm stance'] },
      { name: 'Passing Mechanics (Chest, Bounce, Overhead)', criteria: ['Steps into pass with two-handed outward thumb snap', 'Delivers crisp passes directly into teammate chest pocket'] },
      { name: 'Shooting Form (BEEF Principles & Layup)', criteria: ['Balance, Eyes, Elbow under ball, Follow-through wrist snap', 'Correct right/left knee lift and backboard angle on layups'] },
      { name: 'Defensive Stance & Rebounding Box-Out', criteria: ['Low athletic stance with active hands and rapid slide steps', 'Physical box-out and aggressive two-handed high-point rebound'] }
    ];
  } else if (lower.includes('badminton')) {
    defaultSkills = [
      { name: 'Grip Technique & Racket Handling', criteria: ['Seamless V-grip transition between forehand and backhand', 'Relaxed fingers tightening at the exact moment of shuttle impact'] },
      { name: 'Service (Low Doubles & High Singles)', criteria: ['Smooth underhand pendulum swing below waist height', 'Consistent trajectory grazing net tape or deep to rear line'] },
      { name: 'Overhead Clear & Drop Shot', criteria: ['Full shoulder rotation with high contact point and forearm pronation', 'Deceptive preparation with soft touch placement just over net'] },
      { name: 'Court Footwork & Shadow Movements', criteria: ['Split-step reaction and chassé recovery back to base center T', 'Lunge landing on heel with knee aligned over toes'] }
    ];
  } else if (lower.includes('cricket')) {
    defaultSkills = [
      { name: 'Batting Stance & Defense', criteria: ['Balanced shoulder-width base with high elbow and eyes level', 'Solid front-foot forward defensive smothering spin and swing'] },
      { name: 'Bowling Grip & Delivery Action', criteria: ['Upright seam grip with consistent smooth gather and release', 'High front-arm pull down and complete hip follow-through'] },
      { name: 'Ground Fielding & Catching', criteria: ['Soft cupped hands under eye line absorbing ball impact', 'Clean scoop pickup and fluent overhand throw to keeper'] },
      { name: 'Running Between Wickets', criteria: ['Loud clear calling (Yes/No/Wait) with bat grounded past crease', 'Sharp turn looking at the ball during the second run'] }
    ];
  } else if (lower.includes('volleyball')) {
    defaultSkills = [
      { name: 'Overhead Setting', criteria: ['Soft fingertip triangle window above forehead', 'Upward leg extension pushing ball cleanly to antenna target'] },
      { name: 'Underhand Forearm Passing (Bumping)', criteria: ['Flat platform with wrists locked together and thumbs parallel', 'Absorbs and redirects ball with knees, no swinging arms'] },
      { name: 'Serving Technique (Underhand / Float)', criteria: ['Consistent ball toss with firm open palm striking ball center', 'No wrist snap for float ball turbulence'] },
      { name: 'Spiking Approach & Block Jump', criteria: ['Dynamic 3-step explosive approach (left-right-left)', 'Straight vertical leap with dynamic arm swing and wrist snap'] }
    ];
  }

  const marksPerSkill = numSkills > 0 ? +(totalMarks / numSkills).toFixed(1) : 5;
  const count = Math.min(numSkills, defaultSkills.length);
  const selectedSkills = defaultSkills.slice(0, count).map(sk => ({
    name: sk.name,
    maxMarks: marksPerSkill,
    criteria: sk.criteria
  }));

  const addComps = components.map(c => ({
    name: c,
    marks: c.includes('Viva') ? 5 : c.includes('Record') ? 5 : 3,
    description: `CBSE-aligned Practical evaluation component for ${c}.`
  }));

  return {
    title: `${s} CBSE Practical Assessment Rubric`,
    overallSummary: `Standardized CBSE Subject Code 048 assessment rubric for ${s}, evaluating physical execution, motor mechanics, and tactical acumen across ${numSkills} core skills for ${totalMarks} total marks.`,
    skills: selectedSkills,
    additionalComponents: addComps
  };
};

/**
 * High-Yield Unit Plan Fallback
 */
export const buildUnitPlanFallback = (
  topic: string,
  grade: string,
  numberOfLessons: number,
  duration: string,
  curriculum: string = 'CBSE HPE'
) => {
  const t = topic || 'Physical Fitness & Motor Skills';
  const n = Math.max(3, Math.min(numberOfLessons || 6, 8));

  const lessons = [];
  for (let i = 1; i <= n; i++) {
    lessons.push({
      week: i,
      focus: `Lesson ${i}: Progressive Mechanics & Tactical Execution in ${t}`,
      keyLearning: `Understand biomechanical efficiency, safety boundaries, and skill coordination for lesson ${i}.`,
      starter: `Dynamic mobility warm-up: 5-minute jogging with high knees, butt kicks, arm rotations, and core activation.`,
      mainActivity: `Progressive skill circuit: Drill station 1 (isolated form), station 2 (partner execution with feedback), station 3 (conditioned small-sided game context).`,
      plenary: `Cool-down static stretching, breathing regulation, learning recap, and peer-assessment checklist review.`,
      suggestedDrills: [
        `Drill ${i}.1: Technical repetition ladder with coaching cue checkpoints`,
        `Drill ${i}.2: Conditioned 3v3 / 4v4 game enforcing target skill usage`,
        `Drill ${i}.3: Tactical problem-solving scenario under controlled defense`
      ],
      coachingCues: [
        'Maintain balanced athletic ready stance',
        'Head up scanning the field/court',
        'Follow through fully along the intended trajectory'
      ]
    });
  }

  return {
    unitTitle: `Comprehensive Unit Plan: ${t}`,
    grade: `Class ${grade}`,
    curriculum,
    duration: `${duration || '40'} Minutes`,
    numberOfLessons: n,
    overview: `A complete pedagogically scaffolded ${n}-lesson instructional unit on ${t} designed to maximize Active Learning Time (ALT-PE) and align with ${curriculum} standards.`,
    learningObjectives: [
      `Demonstrate proficient motor execution of core fundamentals in ${t}.`,
      `Apply tactical problem-solving and spatial awareness in game situations.`,
      `Exhibit personal safety discipline, peer respect, and fair play values.`,
      `Understand physiological response to vigorous physical activity.`
    ],
    assessmentStrategies: [
      'Teacher observational skill rubric (Formative)',
      'Peer-to-peer checklist verification during practice stations',
      'End-of-unit practical skills demonstration and gameplay evaluation'
    ],
    equipmentNeeded: [
      'Agility markers and boundary cones',
      'Sport-specific regulation balls / equipment',
      'Stopwatches and whistle',
      'Laminated coaching cue cards for stations'
    ],
    weeklyBreakdown: lessons,
    differentiation: {
      support: 'Provide larger target areas, reduced court boundaries, and modified equipment speed/size.',
      extension: 'Introduce passive to active defensive pressure, time limits, and non-dominant side execution.'
    },
    safetyGuidelines: [
      'Check playing surface for obstacles, moisture, or uneven turf before activity.',
      'Enforce mandatory hydration breaks every 15-20 minutes in hot conditions.',
      'Ensure standard personal protective equipment (shin guards, proper footwear) is worn.'
    ]
  };
};

/**
 * AI Tool Center Fallback Content
 */
export const buildAIToolContentFallback = (toolId: string, params: any) => {
  const sport = params?.sport || params?.topic || params?.skill || 'Physical Education';
  const grade = params?.grade || '10';

  const toolGenerators: Record<string, () => any> = {
    'rubric-maker': () => ({
      title: `${sport} 4-Tier Assessment Rubric (CBSE)`,
      content: `Standardized assessment framework for ${sport} evaluating technique, decision making, tactical execution, and sportsmanship.`,
      items: [
        'Beginning (1-2 Marks): Inconsistent body position, limited follow-through, requires constant instructor guidance.',
        'Developing (3-4 Marks): Executes fundamental movement with basic mechanics but struggles under game speed/pressure.',
        'Proficient (5-7 Marks): Fluid, repeatable biomechanical execution with sound spatial awareness and consistent accuracy.',
        'Mastery (8-10 Marks): Exemplary technique under high pressure, intuitive tactical decision making, and leadership on court.'
      ],
      summary: 'Use this 4-tier rubric for continuous formative checks and term practical grading.'
    }),
    'worksheet-maker': () => ({
      title: `${sport} Student Interactive Theory & Practice Worksheet`,
      content: `Curriculum-aligned student study and reflection sheet for Class ${grade} covering rules, terminology, and physical principles.`,
      items: [
        'Section A: Identify the official court/field dimensions and mark player starting positions.',
        'Section B (Match the Following): Match the 5 key referee signals with their corresponding rule violations.',
        'Section C (Short Answer): Explain how Newton\'s Third Law applies during the takeoff or striking phase in this activity.',
        'Section D (Self-Reflection): Document your heart rate immediately post-game and describe two tactical areas for improvement.'
      ],
      summary: 'Distribute during wet weather or classroom theory periods for student portfolio records.'
    }),
    'report-writer': () => ({
      title: 'Class Physical Education Report Card Comments',
      content: 'Exemplary, strength-focused teacher comments for student holistic progress reports.',
      items: [
        'High Achiever: Demonstrates outstanding athletic aptitude, advanced tactical maturity, and exemplary sportsmanship across competitive fixtures.',
        'Consistent Progress: Has made commendable strides in cardiovascular endurance and skill execution; actively participates in group drills.',
        'Developing Confidence: Shows great enthusiasm; with focused practice on footwork and tactical positioning, performance will further accelerate.',
        'Leadership & Teamwork: A natural leader on the field who motivates peers, follows safety protocols, and upholds fair play at all times.'
      ],
      summary: 'Copy and paste into school ERP or report cards with minor personalization.'
    }),
    'game-generator': () => ({
      title: `5 High-Activity PE Games for ${sport}`,
      content: 'Engaging, fast-paced modified games designed to maximize touches and physical activity.',
      items: [
        '1. Grid Tag Reaction: Players dribble inside a 20x20m box while taggers attempt to poke balls away; develops close shielding.',
        '2. 3-Color Continuous Relay: 3 teams compete in rapid transition passing to designated numbered colored cones.',
        '3. End-Zone Touchdown: Fast passing game without dribbling; encourages quick off-the-ball movements and lead cuts.',
        '4. Over-the-River Gauntlet: Defending pairs protect a central neutral zone while attackers try to pierce the line with ground passes.',
        '5. Lightning Tournament: 4v4 short 4-minute matches on micro-pitches with winner staying on.'
      ],
      summary: 'All games require minimal setup and ensure zero wait time for active student participation.'
    }),
    'adapted-pe': () => ({
      title: `Inclusive & Adaptive PE Framework (TREE) for ${sport}`,
      content: 'Concrete adaptations ensuring full inclusion for students with disabilities and diverse motor capabilities.',
      items: [
        'T - Teaching Style: Use multi-sensory demonstrations, peer buddy pairings, and short 2-word verbal cues with visual cue cards.',
        'R - Rules: Allow extra bounces, expanded scoring zones, and modified boundary restarts to promote sustained rallies.',
        'E - Equipment: Use lighter balls, bell-audible balls for visual impairment, lower nets/hoops, and brightly colored boundary markers.',
        'E - Environment: Reduce playing surface dimensions, eliminate high-contrast glare, and ensure smooth level access.'
      ],
      summary: 'Adheres to CBSE Inclusive Education Guidelines and NEP 2020 equitable participation mandates.'
    }),
    'differentiator': () => ({
      title: `Differentiated PE Instruction (Must, Should, Could) for ${sport}`,
      content: 'Three-tiered challenge system ensuring all students are appropriately challenged simultaneously.',
      items: [
        'Tier 1 (Must Do - Core Foundation): Execute 10 consecutive repetitions of the fundamental skill against a stationary target/wall.',
        'Tier 2 (Should Do - Dynamic Partner): Execute the skill dynamically with a partner while moving across a 10m grid.',
        'Tier 3 (Could Do - Tactical Pressure): Execute the skill within a 2v1 or 3v2 contested situation against an active defender.'
      ],
      summary: 'Allows students to progress autonomously based on competency while keeping the entire class unified.'
    }),
    'sports-science': () => ({
      title: `Sports Science Connection: Biomechanics & Physiology in ${sport}`,
      content: 'Bridging physical gameplay with foundational STEM, human biology, and physics concepts.',
      items: [
        'Biomechanics (Levers): Identify how the arm acts as a third-class lever (effort between fulcrum and load) to generate velocity.',
        'Physiology (Energy Systems): Differentiate between the immediate ATP-PC sprint bursts and the aerobic recovery between plays.',
        'Cardiovascular Measurement: Measure resting pulse vs immediate post-drill heart rate to calculate personal recovery rate.',
        'Kinematics: Analyze how altering launch angle (approx. 45 degrees) optimizes projectile distance in throwing and kicking.'
      ],
      summary: 'Ideal for CBSE Class 11 and 12 curriculum integration and experiential science projects.'
    }),
    'ask-advisor': () => ({
      title: 'SmartPE India Advisor: Best Practice Recommendation',
      content: 'Authoritative guidance tailored to Indian physical education standards and CBSE circulars.',
      items: [
        'Safety First: Always verify first aid availability, AED location, and heat hydration protocols before strenuous periods.',
        'Curriculum Alignment: Ensure every outdoor session maps directly to CBSE HPE strands or Khelo India assessment batteries.',
        'Maximum Engagement: Avoid line drills where students stand idle; utilize station circuits and small-sided games (3v3/4v4).',
        'Record Keeping: Maintain systematic student fitness cards (BMI, endurance, strength) accessible for parent consultations.'
      ],
      summary: 'Advisory guidance compiled by experienced senior Indian physical education directors.'
    }),
    'lesson-observer': () => ({
      title: 'PE Lesson Observation & Quality Assurance Rubric',
      content: 'Structured peer and administrative observation form for evaluating physical education lesson quality.',
      items: [
        'Active Learning Time (ALT-PE): Minimum 60% of total class duration spent in moderate-to-vigorous physical activity.',
        'Safety & Ground Setup: Boundaries clearly marked, equipment inspected, and clear emergency signals established.',
        'Instructional Clarity: Clear demonstrations under 90 seconds, followed by immediate student practice.',
        'Inclusive Engagement: Active participation of all students regardless of gender, body type, or athletic capability.'
      ],
      summary: 'Suitable for school inspection preparation and internal departmental teacher professional development.'
    }),
    'policy-writer': () => ({
      title: 'School Physical Education & Sports Safety Policy',
      content: 'Comprehensive institutional policy template for sports management and student safety.',
      items: [
        'Mandatory Attire: Regulation school sports uniform with non-marking athletic footwear required for participation.',
        'Extreme Weather Protocols: Outdoor activities transition indoors when Heat Index exceeds 38°C or AQI exceeds 200.',
        'Injury Management: Minor injuries receive on-ground PRICE treatment; concussions or fractures require immediate medical transfer and parent alert.',
        'Equipment Inspection: Weekly inventory checks and quarterly retirement of damaged sports assets.'
      ],
      summary: 'Ready for school principal ratification and management handbook inclusion.'
    })
  };

  const generator = toolGenerators[toolId] || toolGenerators['rubric-maker'];
  return generator();
};

/**
 * CBSE Board Pattern Question Paper Builder (Session 2026-27, Subject Code 048)
 * - 70 Marks Pattern (Class 11 & 12): Strictly 5 Sections, 37 Questions, 3 Hours
 * - 35 Marks Unit Test Pattern: Strictly 5 Sections, 15 Questions, 1.5 Hours (6+6+9+4+10 = 35M)
 */
export const buildTestPaperFallback = (
  grade: string,
  topic: string,
  testType: string,
  timeAllowed: string = '3 Hours',
  maxMarks: number = 70,
  _language: string = 'English'
): TestPaper => {
  const cleanGrade = (grade || '12').replace(/\D/g, '') || '12';
  const isClass11 = cleanGrade === '11';
  const isBoard70 = Number(maxMarks) >= 50;
  const topicLower = String(topic || '').toLowerCase();

  // Optional chapter weighting helper so selected units float first when fewer than all chapters are chosen
  const matchesTopic = (tags: string[]) => {
    if (!topicLower || topicLower.includes('all') || topicLower.split(',').length >= 7) return true;
    return tags.some(t => topicLower.includes(t));
  };

  if (isBoard70) {
    // --- CLASS 11 vs CLASS 12 CBSE 2026-27 (048) QUESTION BANKS ---
    const mcqs12 = [
      {
        tags: ['management', 'sporting', 'fixture', 'tournament'],
        question: 'In a single knock-out tournament of 19 teams, how many total byes will be awarded in the fixture?',
        options: ['11 Byes', '13 Byes', '14 Byes', '12 Byes'],
        answer: 'B) 13 Byes'
      },
      {
        tags: ['management', 'sporting', 'committee'],
        question: 'Given below are two statements labelled Assertion (A) and Reason (R):\nAssertion (A): Planning is the foremost function in sports event management to prevent last-minute delays.\nReason (R): Post-meet committees finalize financial audits before preparing the tournament fixture.',
        options: [
          'Both (A) and (R) are true and (R) is the correct explanation of (A).',
          'Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
          '(A) is true, but (R) is false.',
          '(A) is false, but (R) is true.'
        ],
        answer: 'C) (A) is true, but (R) is false.'
      },
      {
        tags: ['children', 'women', 'posture', 'deformities'],
        question: 'Which of the following spinal postural deformities is characterized by an exaggerated inward curvature of the lumbar spine ("Hollow Back")?',
        options: ['Kyphosis', 'Scoliosis', 'Lordosis', 'Bow Legs'],
        answer: 'C) Lordosis'
      },
      {
        tags: ['children', 'women', 'triad'],
        question: 'According to WHO physical activity guidelines, children and adolescents aged 5–17 years should accumulate an average of at least:',
        options: [
          '30 minutes of moderate activity weekly',
          '60 minutes of moderate-to-vigorous physical activity daily',
          '90 minutes of vigorous activity twice a week',
          '45 minutes of light walking daily'
        ],
        answer: 'B) 60 minutes of moderate-to-vigorous physical activity daily'
      },
      {
        tags: ['yoga', 'lifestyle', 'asana'],
        figureLabel: 'Yoga Posture Diagram: Backward Spinal Arch (Wheel Pose)',
        question: 'Identify the corrective yogic asana performed in supine position with palms beside the ears and abdomen arched upward, commonly used for asthma management:',
        visuallyImpairedAlternative: 'Which yogic asana requires arching the spine upward like a wheel while supporting weight on both palms and soles, and is contraindicated in acute hypertension?',
        options: ['Shavasana', 'Chakrasana', 'Sukhasana', 'Vajrasana'],
        answer: 'B) Chakrasana'
      },
      {
        tags: ['yoga', 'lifestyle', 'diabetes', 'hypertension'],
        question: 'Match List-I (Lifestyle Condition) with List-II (Recommended Preventive Asana):\nList-I: (a) Diabetes  (b) Hypertension  (c) Obesity  (d) Back Pain\nList-II: (i) Bhujangasana  (ii) Mandukasana  (iii) Shavasana  (iv) Trikonasana',
        options: [
          '(a)-(ii), (b)-(iii), (c)-(iv), (d)-(i)',
          '(a)-(i), (b)-(ii), (c)-(iii), (d)-(iv)',
          '(a)-(iii), (b)-(i), (c)-(ii), (d)-(iv)',
          '(a)-(iv), (b)-(iii), (c)-(i), (d)-(ii)'
        ],
        answer: 'A) (a)-(ii), (b)-(iii), (c)-(iv), (d)-(i)'
      },
      {
        tags: ['cwsn', 'special', 'paralympic', 'deaflympics'],
        question: 'Who is recognized as the founder of the Special Olympics movement for athletes with intellectual disabilities?',
        options: ['Dr. Ludwig Guttmann', 'Eunice Kennedy Shriver', 'Baron Pierre de Coubertin', 'G.D. Sondhi'],
        answer: 'B) Eunice Kennedy Shriver'
      },
      {
        tags: ['cwsn', 'special', 'divisioning'],
        question: 'Given below are two statements labelled Assertion (A) and Reason (R):\nAssertion (A): Special Olympics uses "Divisioning" to group athletes of similar age, gender, and ability.\nReason (R): Divisioning guarantees fair and meaningful competition for every participating CWSN athlete.',
        options: [
          'Both (A) and (R) are true and (R) is the correct explanation of (A).',
          'Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
          '(A) is true, but (R) is false.',
          '(A) is false, but (R) is true.'
        ],
        answer: 'A) Both (A) and (R) are true and (R) is the correct explanation of (A).'
      },
      {
        tags: ['nutrition', 'sports', 'vitamin', 'macro'],
        question: 'Which macronutrient serves as the primary immediate energy substrate during high-intensity aerobic and anaerobic sports activities?',
        options: ['Dietary Fiber', 'Carbohydrates', 'Vitamin D', 'Sodium'],
        answer: 'B) Carbohydrates'
      },
      {
        tags: ['nutrition', 'sports', 'mineral'],
        question: 'Deficiency of which mineral leads to anemia, reduced hemoglobin transport, and premature fatigue in endurance athletes?',
        options: ['Iron', 'Potassium', 'Iodine', 'Phosphorus'],
        answer: 'A) Iron'
      },
      {
        tags: ['test', 'measurement', 'senior', 'khelo'],
        question: 'What is the standard bench height used for male participants in the Harvard Step Test for cardiovascular fitness?',
        options: ['16 inches', '18 inches', '20 inches', '22 inches'],
        answer: 'C) 20 inches'
      },
      {
        tags: ['test', 'measurement', 'rikli', 'senior'],
        question: 'In the Rikli and Jones Senior Citizen Fitness Test, which test item assesses lower-body muscular strength?',
        options: ['Arm Curl Test', 'Chair Stand Test', 'Back Scratch Test', 'Eight-Foot Up-and-Go Test'],
        answer: 'B) Chair Stand Test'
      },
      {
        tags: ['physiology', 'injuries', 'price', 'sprain'],
        question: 'A stretching or tearing of ligament fibers connecting bone to bone around a joint is clinically termed a:',
        options: ['Strain', 'Sprain', 'Abrasion', 'Contusion'],
        answer: 'B) Sprain'
      },
      {
        tags: ['physiology', 'injuries', 'cardio', 'vital'],
        question: 'Match List-I (Sports Injury) with List-II (Tissue Involved):\nList-I: (a) Sprain  (b) Strain  (c) Greenstick Fracture  (d) Abrasion\nList-II: (i) Superficial Skin  (ii) Ligament  (iii) Tendon/Muscle  (iv) Soft Bone in Children',
        options: [
          '(a)-(ii), (b)-(iii), (c)-(iv), (d)-(i)',
          '(a)-(iii), (b)-(ii), (c)-(i), (d)-(iv)',
          '(a)-(i), (b)-(iv), (c)-(ii), (d)-(iii)',
          '(a)-(iv), (b)-(i), (c)-(iii), (d)-(ii)'
        ],
        answer: 'A) (a)-(ii), (b)-(iii), (c)-(iv), (d)-(i)'
      },
      {
        tags: ['biomechanics', 'newton', 'lever', 'projectile'],
        question: "Newton's Third Law of Motion (Action and Reaction) is most directly demonstrated during which phase of a 100m sprint?",
        options: [
          'Listening to the starter command',
          'Driving powerfully backward against starting blocks to propel forward',
          'Maintaining visual focus on the finish tape',
          'Slowing down beyond the finish line'
        ],
        answer: 'B) Driving powerfully backward against starting blocks to propel forward'
      },
      {
        tags: ['biomechanics', 'lever', 'equilibrium'],
        figureLabel: 'Biomechanical Lever Diagram: Calf Raise (Fulcrum at Toes, Load at Heel, Effort at Achilles)',
        question: 'Raising the body onto the toes (plantar flexion) during a basketball rebound jump represents which class of lever in the human body?',
        visuallyImpairedAlternative: 'During plantar flexion onto the ball of the foot, the fulcrum is at the toes, resistance (body weight) is in the middle, and effort acts at the heel. Which class of lever is this?',
        options: ['First Class Lever', 'Second Class Lever', 'Third Class Lever', 'Fourth Class Lever'],
        answer: 'B) Second Class Lever'
      },
      {
        tags: ['psychology', 'personality', 'big five', 'aggression'],
        question: 'According to the Big Five Personality Theory (OCEAN), an athlete who is disciplined, punctual, goal-oriented, and organized scores high on:',
        options: ['Neuroticism', 'Conscientiousness', 'Extraversion', 'Openness'],
        answer: 'B) Conscientiousness'
      },
      {
        tags: ['training', 'endurance', 'fartlek', 'strength'],
        question: 'Fartlek training was developed by Swedish coach Gösta Holmér in 1937. The term "Fartlek" literally translates to:',
        options: ['Hill Sprinting', 'Speed Play', 'Continuous Jogging', 'Circuit Resistance'],
        answer: 'B) Speed Play'
      }
    ];

    const mcqs11 = [
      {
        tags: ['trends', 'career', 'khelo', 'fit india'],
        question: 'In which year was the Fit India Movement launched by the Government of India to promote daily fitness among citizens and students?',
        options: ['2017', '2019', '2020', '2021'],
        answer: 'B) 2019'
      },
      {
        tags: ['olympic', 'coubertin', 'motto'],
        question: 'The updated Olympic Motto adopted by the IOC in 2021 ("Citius, Altius, Fortius — Communiter") translates to:',
        options: [
          'Faster, Higher, Stronger — Forever',
          'Faster, Higher, Stronger — Together',
          'Fair Play, Friendship, Excellence',
          'Peace, Harmony, Victory'
        ],
        answer: 'B) Faster, Higher, Stronger — Together'
      },
      {
        tags: ['yoga', 'ashtanga', 'pranayama'],
        question: 'In Patanjali’s Ashtanga Yoga, which limb refers to ethical restraint and non-violence (Ahimsa, Satya)?',
        options: ['Niyama', 'Yama', 'Pratyahara', 'Dharana'],
        answer: 'B) Yama'
      },
      {
        tags: ['yoga', 'pranayama', 'shatkriya'],
        question: 'Given below are two statements labelled Assertion (A) and Reason (R):\nAssertion (A): Kapalabhati is classified under Shatkarmas (Yogic cleansing techniques).\nReason (R): It involves forceful exhalation and passive inhalation to cleanse frontal sinuses and respiratory passages.',
        options: [
          'Both (A) and (R) are true and (R) is the correct explanation of (A).',
          'Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
          '(A) is true, but (R) is false.',
          '(A) is false, but (R) is true.'
        ],
        answer: 'A) Both (A) and (R) are true and (R) is the correct explanation of (A).'
      },
      {
        tags: ['cwsn', 'divyang', 'adaptive'],
        question: 'Which specialist focuses on developing fine motor control, sensory integration, and daily living independence for CWSN learners?',
        options: ['Occupational Therapist', 'Sports Statistician', 'Track Referee', 'Equipment Steward'],
        answer: 'A) Occupational Therapist'
      },
      {
        tags: ['fitness', 'wellness', 'lifestyle'],
        question: 'Which component of health-related physical fitness denotes the ability of muscles to sustain repeated contractions against sub-maximal resistance?',
        options: ['Muscular Endurance', 'Reaction Time', 'Agility', 'Body Composition'],
        answer: 'A) Muscular Endurance'
      },
      {
        tags: ['fitness', 'wellness', 'dimensions'],
        question: 'Match List-I (Skill-Related Fitness) with List-II (Sports Example):\nList-I: (a) Agility  (b) Power  (c) Reaction Time  (d) Balance\nList-II: (i) Sprint start at gun  (ii) Shuttle dodge in Kho-Kho  (iii) Standing Long Jump  (iv) Gymnastics beam hold',
        options: [
          '(a)-(ii), (b)-(iii), (c)-(i), (d)-(iv)',
          '(a)-(i), (b)-(ii), (c)-(iii), (d)-(iv)',
          '(a)-(iii), (b)-(iv), (c)-(ii), (d)-(i)',
          '(a)-(iv), (b)-(i), (c)-(iii), (d)-(ii)'
        ],
        answer: 'A) (a)-(ii), (b)-(iii), (c)-(i), (d)-(iv)'
      },
      {
        tags: ['test', 'measurement', 'bmi', 'somatotype'],
        question: 'According to Sheldon’s Somatotype classification, an athletic individual with broad shoulders, narrow waist, and high muscularity is classified as:',
        options: ['Endomorph', 'Mesomorph', 'Ectomorph', 'Somatopenia'],
        answer: 'B) Mesomorph'
      },
      {
        tags: ['test', 'measurement', 'bmi'],
        question: 'If an athlete has a body weight of 64 kg and a height of 1.60 m, what is their Body Mass Index (BMI)?',
        options: ['22.5 kg/m²', '25.0 kg/m²', '20.0 kg/m²', '27.5 kg/m²'],
        answer: 'B) 25.0 kg/m²'
      },
      {
        tags: ['anatomy', 'physiology', 'skeleton', 'heart'],
        figureLabel: 'Anatomical Joint Diagram: Ball and Socket Articulation',
        question: 'Which type of synovial joint allows movement in all three planes (flexion, extension, abduction, adduction, and circumduction) as seen at the shoulder and hip?',
        visuallyImpairedAlternative: 'Name the multi-axial synovial joint found at the shoulder and hip that permits circumduction in all three anatomical planes.',
        options: ['Hinge Joint', 'Pivot Joint', 'Ball and Socket Joint', 'Gliding Joint'],
        answer: 'C) Ball and Socket Joint'
      },
      {
        tags: ['anatomy', 'respiratory', 'tidal'],
        question: 'The volume of air inspired or expired during a single normal quiet breath at rest is known as:',
        options: ['Vital Capacity', 'Tidal Volume', 'Residual Volume', 'Inspiratory Reserve Volume'],
        answer: 'B) Tidal Volume'
      },
      {
        tags: ['anatomy', 'blood', 'circulation'],
        question: 'Which chamber of the human heart pumps oxygenated blood into the aorta for systemic circulation?',
        options: ['Right Atrium', 'Right Ventricle', 'Left Atrium', 'Left Ventricle'],
        answer: 'D) Left Ventricle'
      },
      {
        tags: ['kinesiology', 'biomechanics', 'flexion', 'planes'],
        question: 'Decreasing the angle between two articulating bones at the elbow during a bicep curl is termed:',
        options: ['Extension', 'Flexion', 'Abduction', 'Circumduction'],
        answer: 'B) Flexion'
      },
      {
        tags: ['kinesiology', 'biomechanics', 'axes'],
        question: 'Match List-I (Anatomical Plane) with List-II (Sample Sports Movement):\nList-I: (a) Sagittal Plane  (b) Frontal Plane  (c) Transverse Plane  (d) Abduction\nList-II: (i) Bowling spin rotation  (ii) Cartwheel side motion  (iii) Straight running stride  (iv) Raising arms sideways away from midline',
        options: [
          '(a)-(iii), (b)-(ii), (c)-(i), (d)-(iv)',
          '(a)-(i), (b)-(iii), (c)-(ii), (d)-(iv)',
          '(a)-(ii), (b)-(iv), (c)-(i), (d)-(iii)',
          '(a)-(iv), (b)-(i), (c)-(iii), (d)-(ii)'
        ],
        answer: 'A) (a)-(iii), (b)-(ii), (c)-(i), (d)-(iv)'
      },
      {
        tags: ['psychology', 'adolescence', 'cohesion'],
        question: 'Given below are two statements labelled Assertion (A) and Reason (R):\nAssertion (A): Adolescent athletes benefit from structured goal-setting and positive peer feedback.\nReason (R): Emotional sensitivity and identity formation peak during adolescence.',
        options: [
          'Both (A) and (R) are true and (R) is the correct explanation of (A).',
          'Both (A) and (R) are true, but (R) is not the correct explanation of (A).',
          '(A) is true, but (R) is false.',
          '(A) is false, but (R) is true.'
        ],
        answer: 'A) Both (A) and (R) are true and (R) is the correct explanation of (A).'
      },
      {
        tags: ['psychology', 'learning', 'plateau'],
        question: 'A temporary period during athletic skill acquisition where measurable performance shows no apparent progress is called:',
        options: ['Transfer of Learning', 'Learning Plateau', 'Overtraining Syndrome', 'Intrinsic Motivation'],
        answer: 'B) Learning Plateau'
      },
      {
        tags: ['training', 'doping', 'wada', 'warm'],
        question: 'Which global agency regulates anti-doping policies and publishes the annual Prohibited List in international sport?',
        options: ['IOC', 'WADA', 'FIFA', 'SAI'],
        answer: 'B) WADA'
      },
      {
        tags: ['training', 'doping', 'overload'],
        question: 'Gradually increasing training load only after the athlete adapts to the existing stimulus reflects the principle of:',
        options: ['Reversibility', 'Progressive Overload', 'Specificity', 'Individual Differences'],
        answer: 'B) Progressive Overload'
      }
    ];

    const vsa12 = [
      {
        question: 'State any two pre-meet responsibilities of the Technical Committee in a CBSE inter-school sports tournament.',
        internalChoice: 'Differentiate briefly between Extramural and Intramural competitions with one school example each.',
        answer: '1) Inspect playing courts, arenas, and equipment for standard compliance. 2) Finalize match fixtures, verify student eligibility, and appoint certified referees/officials. (1+1 Marks)'
      },
      {
        question: 'Differentiate between Sprain and Strain with one anatomical example of each.',
        answer: 'Sprain is an overstretching or tear of a ligament connecting bone to bone (e.g., ankle sprain). Strain is an injury to muscle fibers or tendons connecting muscle to bone (e.g., hamstring pull). (1+1 Marks)'
      },
      {
        question: 'Mention two corrective yogic asanas recommended for managing Kyphosis and explain how they help.',
        answer: '1) Bhujangasana (Cobra Pose) opens the anterior chest wall and strengthens thoracic extensors. 2) Dhanurasana (Bow Pose) retracts the shoulders backward and counters rounded upper back posture. (1+1 Marks)'
      },
      {
        question: 'List two key benefits of the "Eat Right" balanced pre-competition meal for track athletes.',
        answer: '1) Replenishes muscle and liver glycogen stores via complex carbohydrates 3–4 hours before the race. 2) Prevents gastrointestinal distress by keeping fat and heavy fiber low while maintaining hydration. (1+1 Marks)'
      },
      {
        question: 'State any two strategies a Physical Education teacher should adopt to include Children With Special Needs (CWSN) in regular PE periods.',
        answer: '1) Modify equipment size, color, or sound (e.g., bell balls for visually impaired students) and adjust court boundaries. 2) Pair learners in peer-buddy systems and simplify multi-step verbal instructions into visual cues. (1+1 Marks)'
      },
      {
        question: 'Distinguish between Static Equilibrium and Dynamic Equilibrium in sports biomechanics.',
        answer: 'Static equilibrium occurs when an athlete’s center of gravity remains stable at rest (e.g., holding a gymnastics handstand). Dynamic equilibrium occurs when balance is maintained while the body is in motion (e.g., sprinting around a curve). (1+1 Marks)'
      }
    ];

    const vsa11 = [
      {
        question: 'Mention two emerging career avenues in Physical Education beyond school teaching.',
        internalChoice: 'State two primary objectives of the Khelo India Programme.',
        answer: '1) Sports Biomechanist / Performance Analyst using video kinematics. 2) Sports Physiotherapy & Athletic Rehabilitation Specialist for club and school athletes. (1+1 Marks)'
      },
      {
        question: 'Explain the symbolic meaning of the five interlocked rings on the Olympic Flag.',
        answer: 'The five rings (blue, yellow, black, green, red) represent the union of the five inhabited continents and the meeting of athletes from across the world in Olympic solidarity. (2 Marks)'
      },
      {
        question: 'State two physiological benefits of practicing Anulom-Vilom (Alternate Nostril Pranayama).',
        answer: '1) Balances autonomic nervous system tone, lowering resting stress and heart rate. 2) Enhances vital lung capacity and efficient alveolar oxygen exchange. (1+1 Marks)'
      },
      {
        question: 'Differentiate between Health-Related Physical Fitness and Skill-Related Physical Fitness with one component each.',
        answer: 'Health-related fitness supports lifelong disease prevention (e.g., Cardiovascular Endurance). Skill-related fitness enhances athletic sport performance (e.g., Agility or Reaction Time). (1+1 Marks)'
      },
      {
        question: 'Define Tidal Volume and Residual Volume in respiratory physiology.',
        answer: 'Tidal Volume (~500 ml) is the air inhaled or exhaled in a normal resting breath. Residual Volume (~1100–1200 ml) is the air remaining in the lungs even after maximal forceful exhalation. (1+1 Marks)'
      },
      {
        question: 'List two harmful physiological side effects of Anabolic-Androgenic Steroid abuse in youth sports.',
        answer: '1) Premature closure of epiphyseal growth plates stunting height in adolescents. 2) Severe hepatic toxicity, hypertension, and endocrine hormone disruption. (1+1 Marks)'
      }
    ];

    const sa12 = [
      {
        question: 'Explain the step-by-step calculation and bye allocation procedure for a single knock-out fixture with 11 participating teams.',
        answer: 'Total Matches = N - 1 = 10. Next power of 2 = 16; Total Byes = 16 - 11 = 5 Byes. Upper Half = (11+1)/2 = 6 teams (2 Byes); Lower Half = (11-1)/2 = 5 teams (3 Byes). Bye distribution: 1st bottom of lower half, 2nd top of upper half, 3rd top of lower half, 4th bottom of upper half, 5th second from bottom of lower half. (1+1+1 Marks)'
      },
      {
        question: 'Describe the three interrelated conditions comprising the Female Athlete Triad.',
        internalChoice: 'Explain three physiological causes and corrective exercises for Knock Knees (Genu Valgum).',
        answer: '1) Low Energy Availability (with or without disordered eating): insufficient caloric fuel relative to training expenditure. 2) Amenorrhea: irregular or absent menstrual cycles due to hormonal suppression. 3) Osteoporosis: reduced bone mineral density increasing stress-fracture risk. (1+1+1 Marks)'
      },
      {
        question: 'Explain any three fat-soluble or water-soluble vitamins with their dietary sources and deficiency symptoms in athletes.',
        answer: '1) Vitamin D (sunlight, fortified milk): aids calcium absorption; deficiency causes osteomalacia/weak bones. 2) Vitamin C (citrus fruits, amla): collagen repair & immunity; deficiency causes scurvy. 3) Vitamin B12 (dairy, eggs): red blood cell synthesis; deficiency causes fatigue/anemia. (1+1+1 Marks)'
      },
      {
        question: 'Outline the administration and scoring of the Chair Sit and Reach Test in the Rikli and Jones Senior Citizen Fitness Battery.',
        answer: 'Purpose: lower-body flexibility. Procedure: Participant sits on chair edge with one leg bent flat and test leg extended straight with heel on floor and toes flexed up. Overlapping middle fingers reach slowly toward toes and hold for 2 seconds. Scoring: Distance short of toes (-) or past toes (+) measured to nearest 0.5 inch. (1+1+1 Marks)'
      },
      {
        question: 'Explain three immediate physiological effects of regular aerobic exercise on the muscular and cardiovascular systems.',
        answer: '1) Elevated heart rate and stroke volume increasing cardiac output to working muscles. 2) Vasodilation of skeletal muscle arterioles redistributing blood flow from viscera. 3) Increased respiratory rate and tidal volume boosting oxygen uptake (VO2). (1+1+1 Marks)'
      },
      {
        question: 'Differentiate between Hostile Aggression, Instrumental Aggression, and Assertive Behaviour in competitive sports.',
        answer: 'Hostile Aggression aims purely to inflict physical/psychological harm out of anger. Instrumental Aggression uses forceful contact as a tactic to gain competitive advantage within rules/strategy without anger. Assertive Behaviour uses legitimate high-effort verbal/physical play within rules without intent to injure. (1+1+1 Marks)'
      }
    ];

    const sa11 = [
      {
        question: 'Explain three core values of Olympism (Excellence, Friendship, and Respect) with practical sports examples.',
        answer: '1) Excellence: Giving 100% personal best effort regardless of medal outcome. 2) Friendship: Building camaraderie across cultures and opponents after matches. 3) Respect: Honoring officials’ decisions, anti-doping rules, and fair play. (1+1+1 Marks)'
      },
      {
        question: 'Describe the roles of three allied support professionals for CWSN learners: Physiotherapist, Speech Therapist, and Special Educator.',
        internalChoice: 'Explain three steps of implementing Adapted Physical Education effectively in a CBSE school.',
        answer: '1) Physiotherapist restores gross motor mobility, joint range, and posture. 2) Speech Therapist improves articulation, auditory comprehension, and communication skills. 3) Special Educator designs Individualized Education Plans (IEPs) tailored to cognitive needs. (1+1+1 Marks)'
      },
      {
        question: 'Explain the three body types proposed by W.H. Sheldon and identify suitable sports for each somatotype.',
        answer: '1) Endomorph (rounded physique, higher fat storage): shot put, heavyweight wrestling. 2) Mesomorph (muscular, broad shoulders, agile): sprinting, gymnastics, football. 3) Ectomorph (lean, long limbs, low body fat): marathon running, high jump. (1+1+1 Marks)'
      },
      {
        question: 'Describe three anatomical differences between Synarthroses (Immovable), Amphiarthroses (Slightly Movable), and Diarthroses (Freely Movable) joints.',
        answer: '1) Synarthroses (fibrous sutures of skull) allow zero motion for organ protection. 2) Amphiarthroses (cartilaginous intervertebral discs) allow slight cushioning motion. 3) Diarthroses (synovial knee/shoulder joints) contain synovial fluid and articular cartilage for wide range of motion. (1+1+1 Marks)'
      },
      {
        question: 'Define Center of Gravity and explain two biomechanical principles by which a wrestler or sprinter enhances stability.',
        answer: 'Center of Gravity is the imaginary point around which body mass is balanced evenly in all directions. Stability improves by: 1) Lowering the Center of Gravity (bending knees in wrestling stance). 2) Widening the Base of Support in the direction of anticipated force. (1+1+1 Marks)'
      },
      {
        question: 'Explain three psychological strategies coaches use to help adolescent athletes overcome pre-competition anxiety.',
        answer: '1) Progressive Muscular Relaxation and deep diaphragmatic breathing before warm-up. 2) Positive Self-Talk and process-focused cues instead of outcome fear. 3) Mental Imagery / Visualization rehearsing successful technical execution. (1+1+1 Marks)'
      }
    ];

    const caseStudies12 = [
      {
        question: 'Case Study I: Inter-School Knockout Fixture Planning (Management of Sporting Events)',
        caseStudyText: 'Kendriya Vidyalaya Sector 8 is organizing the CBSE Cluster Volleyball Championship. A total of 13 school teams have confirmed participation. The Organizing Secretary must draw a single knock-out fixture using proper Upper Half, Lower Half, and Bye distribution rules for fair scheduling over 3 days.',
        visuallyImpairedAlternative: 'For Visually Impaired Candidates: Instead of drawing a bracket diagram, list the formula steps for Upper Half teams, Lower Half teams, Total Matches, and Total Byes for 13 teams.',
        subQuestions: [
          {
            question: 'How many total matches will be played in this 13-team knock-out tournament?',
            options: ['11 matches', '12 matches', '13 matches', '14 matches'],
            answer: 'B) 12 matches'
          },
          {
            question: 'How many total byes will be awarded in Round 1?',
            options: ['2 Byes', '3 Byes', '4 Byes', '5 Byes'],
            answer: 'B) 3 Byes'
          },
          {
            question: 'How many teams will be placed in the Upper Half and Lower Half respectively?',
            options: ['Upper 6, Lower 7', 'Upper 7, Lower 6', 'Upper 8, Lower 5', 'Upper 5, Lower 8'],
            answer: 'B) Upper 7, Lower 6'
          },
          {
            question: 'Which team receives the very first Bye in standard CBSE knock-out fixture rules? (OR: How many rounds will the 13-team knock-out fixture require?)',
            options: ['Bottom-most team of Lower Half (OR 4 Rounds)', 'Top-most team of Upper Half', 'Top-most team of Lower Half', 'Bottom-most team of Upper Half'],
            answer: 'A) Bottom-most team of Lower Half (OR 4 Rounds since 2^4 = 16)'
          }
        ],
        internalChoice: 'OR (for sub-question iv): State the total number of rounds required to crown the champion in this 13-team knock-out tournament (Answer: 4 Rounds).'
      },
      {
        question: 'Case Study II: Lifestyle Disease & Preventive Yoga Prescription (Yoga as Preventive Measure)',
        caseStudyText: 'Mr. Arvind, a 42-year-old software engineer, was advised by his school medical officer to initiate daily yogic therapy after showing borderline fasting blood glucose (128 mg/dL) and mild cervical stiffness due to prolonged desk posture. His PE consultant designed a safe morning yoga sequence avoiding sudden inversions.',
        subQuestions: [
          {
            question: 'Which frog-like seated posture massages the pancreas and is widely prescribed for Diabetes management?',
            options: ['Mandukasana', 'Shavasana', 'Vrikshasana', 'Halasana'],
            answer: 'A) Mandukasana'
          },
          {
            question: 'Which supine relaxation posture calms sympathetic nervous arousal and stabilizes blood pressure?',
            options: ['Gomukhasana', 'Shavasana', 'Ustrasana', 'Matsyasana'],
            answer: 'B) Shavasana'
          },
          {
            question: 'Which prone spinal extension asana helps relieve upper-back stiffness while gently stimulating abdominal organs?',
            options: ['Bhujangasana', 'Paschimottanasana', 'Padahastasana', 'Kurmasana'],
            answer: 'A) Bhujangasana'
          },
          {
            question: 'Identify a key contraindication for practicing Bhujangasana or Dhanurasana. (OR: Which pranayama helps cool body temperature and lower mild hypertension?)',
            options: [
              'Recent abdominal surgery / peptic ulcer / hernia (OR Sheetali Pranayama)',
              'Mild myopia',
              'Normal resting pulse',
              'Flat foot'
            ],
            answer: 'A) Recent abdominal surgery / peptic ulcer / hernia (OR Sheetali Pranayama)'
          }
        ],
        internalChoice: 'OR (for sub-question iv): Name one cooling pranayama recommended for lowering mild hypertension (Answer: Sheetali / Anulom-Vilom Pranayama).'
      },
      {
        question: 'Case Study III: Projectile Mechanics & Khelo India Talent Screening (Biomechanics & Test Measurement)',
        caseStudyText: 'During the Regional Athletics Trials, Coach Meera recorded biomechanical data for two U-17 javelin throwers and administered the SAI Khelo India Fitness Battery across Class 11 students. Athlete A released the javelin at 41 degrees with high release velocity, whereas Athlete B released at 62 degrees.',
        visuallyImpairedAlternative: 'For Visually Impaired Candidates: Analyze how release angle (41° vs 62°) and release velocity affect horizontal projectile range without referencing a trajectory chart.',
        subQuestions: [
          {
            question: 'Which thrower achieved closer to the optimal biomechanical angle of release for maximum horizontal distance in level-ground throws?',
            options: ['Athlete A (41°)', 'Athlete B (62°)', 'Both identical', 'Neither above 30°'],
            answer: 'A) Athlete A (41°)'
          },
          {
            question: 'Which factor has the greatest mathematical influence on horizontal projectile range?',
            options: ['Uniform color', 'Initial Velocity of Release', 'Shoe brand', 'Wind whistle sound'],
            answer: 'B) Initial Velocity of Release'
          },
          {
            question: 'Which Khelo India test item evaluates aerobic cardiovascular endurance for ages 9–18 years?',
            options: ['50m Standing Start', '600m Run/Walk', 'Plate Tapping', 'Flamingo Balance'],
            answer: 'B) 600m Run/Walk'
          },
          {
            question: 'Which Khelo India test measures trunk and hamstring flexibility? (OR: How is abdominal muscular endurance assessed for ages 9–18?)',
            options: [
              'Sit and Reach Test (OR Partial Curl-Ups in 30 seconds)',
              '50m Dash',
              'BMI Index',
              'Standing Broad Jump'
            ],
            answer: 'A) Sit and Reach Test (OR Partial Curl-Ups in 30 seconds)'
          }
        ],
        internalChoice: 'OR (for sub-question iv): Name the Khelo India test item used to measure abdominal core muscular endurance in 30 seconds (Answer: Partial Curl-Ups).'
      }
    ];

    const caseStudies11 = [
      {
        question: 'Case Study I: Khelo India Fitness Screening & BMI Classification (Test & Measurement)',
        caseStudyText: 'During Annual Fitness Week at Sunrise Public School, Class 11 PE teachers recorded anthropometric and motor fitness scores for 16-year-old students. Student Aarav measured 1.70 m in height and 52 kg in weight, scored 7.2 s in the 50m dash, and reached 12 cm on the Sit & Reach box.',
        subQuestions: [
          {
            question: 'Calculate Aarav’s Body Mass Index (BMI) rounded to one decimal place (52 / 1.70²).',
            options: ['18.0 kg/m²', '21.4 kg/m²', '24.5 kg/m²', '15.2 kg/m²'],
            answer: 'A) 18.0 kg/m²'
          },
          {
            question: 'Under WHO / Khelo India BMI norms, how is a BMI of 18.0 kg/m² classified?',
            options: ['Normal Weight', 'Underweight (< 18.5)', 'Overweight', 'Obese'],
            answer: 'B) Underweight (< 18.5)'
          },
          {
            question: 'Which physical component is directly assessed by Aarav’s 50m standing start sprint?',
            options: ['Cardiovascular Endurance', 'Speed & Explosive Acceleration', 'Static Balance', 'Shoulder Flexibility'],
            answer: 'B) Speed & Explosive Acceleration'
          },
          {
            question: 'Which fitness test evaluates Aarav’s hamstring and lower-back flexibility? (OR: Suggest one wholesome dietary habit to help Aarav reach healthy weight.)',
            options: [
              'Sit and Reach Test (OR Calorie-dense nutritious complex carbs & proteins)',
              'Flamingo Balance Test',
              '600m Run/Walk',
              'Push-Ups'
            ],
            answer: 'A) Sit and Reach Test (OR Nutrient-rich complex carbohydrates, milk, nuts & lean protein)'
          }
        ],
        internalChoice: 'OR (for sub-question iv): Recommend one balanced dietary strategy to move Aarav from Underweight into the Normal BMI zone.'
      },
      {
        question: 'Case Study II: Cardiorespiratory Adaptation in Youth Football (Anatomy & Physiology)',
        caseStudyText: 'A Class 11 school football team completed an 8-week progressive aerobic conditioning block. Pre- and post-training physiological logs showed resting heart rate dropped from 74 bpm to 64 bpm, while maximal stroke volume and Vital Capacity increased measurably.',
        visuallyImpairedAlternative: 'For Visually Impaired Candidates: Explain the physiological relationship between resting heart rate drop (74 bpm to 64 bpm) and increased stroke volume after aerobic training.',
        subQuestions: [
          {
            question: 'What explains the decrease in resting heart rate from 74 bpm to 64 bpm after 8 weeks of aerobic conditioning?',
            options: ['Increased Stroke Volume of Left Ventricle', 'Decreased lung alveoli', 'Higher blood viscosity', 'Weakened myocardium'],
            answer: 'A) Increased Stroke Volume of Left Ventricle'
          },
          {
            question: 'Which formula expresses Cardiac Output?',
            options: [
              'Heart Rate × Stroke Volume',
              'Tidal Volume × Blood Pressure',
              'Vital Capacity / Age',
              'BMI × Hemoglobin'
            ],
            answer: 'A) Heart Rate × Stroke Volume'
          },
          {
            question: 'Which respiratory parameter measures the maximum volume of air forcefully exhaled after maximal inhalation?',
            options: ['Tidal Volume', 'Vital Capacity', 'Residual Volume', 'Dead Space'],
            answer: 'B) Vital Capacity'
          },
          {
            question: 'Which blood component transports oxygen to working leg muscles? (OR: State one vascular adaptation to regular endurance running.)',
            options: [
              'Hemoglobin in Red Blood Cells (OR Increased Capillarization)',
              'Platelets',
              'Bile salts',
              'Synovial fluid'
            ],
            answer: 'A) Hemoglobin in Red Blood Cells (OR Increased muscle capillarization)'
          }
        ],
        internalChoice: 'OR (for sub-question iv): State one structural adaptation occurring in skeletal muscle blood vessels after endurance training (Answer: Increased capillarization).'
      },
      {
        question: 'Case Study III: Adolescent Team Cohesion & Fair Play Ethics (Psychology & Sports + Training & Doping)',
        caseStudyText: 'Ahead of the State Inter-School Basketball Championship, a newly assembled U-17 squad faced communication breakdowns and high pre-match nervousness. One player asked whether unverified pre-workout stimulant pills could boost stamina overnight, prompting the coach to hold an anti-doping and mental skills workshop.',
        subQuestions: [
          {
            question: 'Which psychological process aligns individual athletes behind shared season milestones and roles?',
            options: ['Team Cohesion & Goal Setting', 'Social Loafing', 'Hostile Aggression', 'Doping'],
            answer: 'A) Team Cohesion & Goal Setting'
          },
          {
            question: 'Which international body sets the Prohibited List prohibiting stimulants and steroids in sport?',
            options: ['WADA (World Anti-Doping Agency)', 'NCERT', 'CBSE', 'AIFF'],
            answer: 'A) WADA (World Anti-Doping Agency)'
          },
          {
            question: 'Which warm-up phase prepares joints and reduces injury risk prior to basketball play?',
            options: ['Dynamic Stretching & Sport-Specific Drills', 'Ice Bath', 'Static Bed Rest', 'Heavy Weightlifting to Failure'],
            answer: 'A) Dynamic Stretching & Sport-Specific Drills'
          },
          {
            question: 'Why must athletes avoid unverified stimulant supplements? (OR: Name one natural mental technique to reduce pre-match anxiety.)',
            options: [
              'Risk of undeclared banned substances & cardiac arrhythmias (OR Box Breathing / Visualization)',
              'They improve sleep',
              'They guarantee fair play awards',
              'They eliminate warm-up needs'
            ],
            answer: 'A) Risk of banned substances & cardiac stress (OR Diaphragmatic breathing & visualization)'
          }
        ],
        internalChoice: 'OR (for sub-question iv): Suggest one legal psychological technique to calm pre-match anxiety before tip-off.'
      }
    ];

    const la12 = [
      {
        question: 'Elucidate the Continuous, Interval, and Fartlek training methods used to develop Cardiovascular Endurance, highlighting their work-rest ratios and physiological adaptations.',
        internalChoice: 'Define Strength and explain Isometric, Isotonic, and Isokinetic methods of strength development with two sports examples each.',
        answer: '1) Continuous Training (30–60+ min steady 140–160 bpm, no rest): boosts capillarization, mitochondrial density, and stroke volume. 2) Interval Training (high-intensity work bouts with incomplete recovery returning HR to ~120–130 bpm): develops both aerobic VO2max and anaerobic lactic tolerance. 3) Fartlek ("Speed Play" across varied natural terrains with self-paced surges): builds cardiovascular resilience and neuromuscular adaptability. (5 Marks)'
      },
      {
        question: "Define Biomechanics and explain Newton's Three Laws of Motion with two distinct sports applications for each law.",
        answer: 'Biomechanics applies mechanical principles to living human movement. Law 1 (Inertia): sprinter stationary in starting blocks; soccer ball staying motionless until kicked. Law 2 (Acceleration, F=ma): heavier shot put requires greater explosive force; greater bat swing force imparts higher ball velocity. Law 3 (Action-Reaction): swimmer pushing water backward moves forward; high jumper driving takeoff foot downward launches upward. (5 Marks)'
      },
      {
        question: 'Explain the meaning of Diabetes and Asthma, and describe two preventive/curative yogic asanas with procedure and contraindications for each condition.',
        answer: 'Diabetes (impaired glucose regulation): Mandukasana & Paschimottanasana stimulate pancreatic beta cells (avoid deep forward bends in severe slip-disc/hernia). Asthma (chronic airway constriction): Bhujangasana & Gomukhasana expand thoracic rib cage and improve vital lung capacity (avoid intense backbends during acute hypertension or recent abdominal surgery). (5 Marks)'
      },
      {
        question: 'Describe the purpose, equipment, procedure, and scoring of any two items of the SAI Khelo India Fitness Test Battery (Ages 9–18 Years) alongside the complete PRICE first-aid protocol for acute soft-tissue injuries.',
        internalChoice: 'Explain five long-term physiological effects of regular physical exercise on the Cardiovascular and Respiratory systems.',
        answer: 'Khelo India Items: e.g., 50m Standing Start (speed/acceleration timed to 0.1s) and Sit & Reach (flexibility measured in cm held 2s). PRICE Protocol: Protect injured joint, Rest from activity, Ice wrapped 15–20 min every 2–3 hrs, Compress with elastic bandage, Elevate above heart level. (5 Marks)'
      }
    ];

    const la11 = [
      {
        question: 'Explain five major functions of the Skeletal System and classify Synovial (Freely Movable) joints with one sports movement example for each type.',
        internalChoice: 'Describe the structure and working of the Human Heart and explain five immediate effects of vigorous exercise on the Circulatory System.',
        answer: 'Skeletal functions: Support, Organ Protection, Leverage for motion, Mineral Storage (Calcium/Phosphorus), Hematopoiesis (RBC formation). Synovial types: Ball & Socket (shoulder bowling), Hinge (elbow bicep curl/knee kick), Pivot (neck rotation in swimming), Gliding (wrist carpals), Saddle (thumb grip in badminton), Condyloid (wrist flexion). (5 Marks)'
      },
      {
        question: 'Define Physical Fitness and Wellness. Explain all five components of Health-Related Physical Fitness with suitable assessment tests.',
        answer: 'Physical Fitness is the capacity to carry out daily and athletic tasks efficiently without undue fatigue. Wellness is holistic physical, mental, social, and emotional balance. Components: 1) Cardiovascular Endurance (600m/12-min Cooper test), 2) Muscular Strength (Handgrip/1-RM), 3) Muscular Endurance (Push-Ups/Curl-Ups), 4) Flexibility (Sit & Reach), 5) Body Composition (BMI/Skinfold). (5 Marks)'
      },
      {
        question: 'Describe Patanjali’s Ashtanga Yoga (Eight Limbs of Yoga) and explain how Pranayama and Meditation benefit student mental health and concentration.',
        answer: 'Eight Limbs: 1) Yama (social ethics), 2) Niyama (personal discipline), 3) Asana (stable posture), 4) Pranayama (breath regulation), 5) Pratyahara (sensory withdrawal), 6) Dharana (focused concentration), 7) Dhyana (meditation), 8) Samadhi (absorption). Benefits: lowers cortisol/exam stress, improves emotional regulation, and sharpens classroom/sports focus. (5 Marks)'
      },
      {
        question: 'What is Doping? Classify Performance-Enhancing Substances (Stimulants, Anabolic Steroids, Peptide Hormones, Diuretics) under WADA and explain five ethical and health hazards of doping in youth sports.',
        internalChoice: 'Explain the Principles of Sports Training (Overload, Specificity, Progression, Reversibility, Continuity) with practical examples.',
        answer: 'Doping is the use of prohibited substances/methods to unfairly enhance performance. Classes: Stimulants (amphetamines), Anabolic Steroids (testosterone derivatives), Peptide Hormones (EPO/HGH), Diuretics (masking agents). Hazards: cardiac arrest, liver tumors, stunted adolescent bone growth, psychiatric aggression, and lifetime competitive bans. (5 Marks)'
      }
    ];

    const sortByTopic = <T extends { tags?: string[] }>(arr: T[]) => {
      const matched = arr.filter(item => !item.tags || matchesTopic(item.tags));
      const rest = arr.filter(item => item.tags && !matchesTopic(item.tags));
      return [...matched, ...rest];
    };

    const rawMcqs = isClass11 ? sortByTopic(mcqs11) : sortByTopic(mcqs12);
    const rawVsa = isClass11 ? vsa11 : vsa12;
    const rawSa = isClass11 ? sa11 : sa12;
    const rawCases = isClass11 ? caseStudies11 : caseStudies12;
    const rawLa = isClass11 ? la11 : la12;

    const sectionAQ = rawMcqs.slice(0, 18).map((q, idx) => ({
      questionNumber: idx + 1,
      question: q.question,
      marks: 1,
      options: q.options,
      answer: q.answer,
      ...(q.figureLabel ? { figureLabel: q.figureLabel } : {}),
      ...(q.visuallyImpairedAlternative ? { visuallyImpairedAlternative: q.visuallyImpairedAlternative } : {})
    }));

    const sectionBQ = rawVsa.slice(0, 6).map((q, idx) => ({
      questionNumber: 19 + idx,
      question: q.question,
      marks: 2,
      answer: q.answer,
      ...(q.internalChoice ? { internalChoice: q.internalChoice } : {})
    }));

    const sectionCQ = rawSa.slice(0, 6).map((q, idx) => ({
      questionNumber: 25 + idx,
      question: q.question,
      marks: 3,
      answer: q.answer,
      ...(q.internalChoice ? { internalChoice: q.internalChoice } : {})
    }));

    const sectionDQ = rawCases.slice(0, 3).map((q, idx) => ({
      questionNumber: 31 + idx,
      question: q.question,
      marks: 4,
      caseStudyText: q.caseStudyText,
      subQuestions: q.subQuestions,
      internalChoice: q.internalChoice,
      ...(q.visuallyImpairedAlternative ? { visuallyImpairedAlternative: q.visuallyImpairedAlternative } : {}),
      answer: q.subQuestions.map((sq, sIdx) => `(${String.fromCharCode(97 + sIdx)}) ${sq.answer}`).join(' | ')
    }));

    const sectionEQ = rawLa.slice(0, 4).map((q, idx) => ({
      questionNumber: 34 + idx,
      question: q.question,
      marks: 5,
      answer: q.answer,
      ...(q.internalChoice ? { internalChoice: q.internalChoice } : {})
    }));

    return {
      title: `CBSE Sample Pattern Examination — Class ${cleanGrade} Physical Education (048)`,
      grade: `Class ${cleanGrade}`,
      displayGrade: `Class ${cleanGrade}`,
      subjectCode: '048',
      sessionLabel: 'Session 2026-27',
      testType: testType || 'CBSE Sample Paper (2026-27)',
      timeAllowed: timeAllowed || '3 Hours',
      maxMarks: 70,
      generalInstructions: [
        'The question paper consists of 5 sections and 37 questions.',
        'Section A consists of questions 1–18 carrying 1 mark each and is multiple choice questions. All questions are compulsory.',
        'Section B consists of questions 19–24 carrying 2 marks each and are very short answer types and should not exceed 60–90 words. Attempt any 5.',
        'Section C consists of questions 25–30 carrying 3 marks each and are short answer types and should not exceed 100–150 words. Attempt any 5.',
        'Section D consists of questions 31–33 carrying 4 marks each and are case studies. There is internal choice available.',
        'Section E consists of questions 34–37 carrying 5 marks each and are long answer types and should not exceed 200–300 words. Attempt any 3.'
      ],
      sections: [
        {
          sectionId: 'Section A',
          heading: 'Multiple Choice Questions (18 × 1 = 18 Marks)',
          questionRange: 'Q.1 to Q.18',
          instructions: 'All 18 questions are compulsory. Select the most appropriate option.',
          questions: sectionAQ
        },
        {
          sectionId: 'Section B',
          heading: 'Very Short Answer Questions (5 × 2 = 10 Marks)',
          questionRange: 'Q.19 to Q.24',
          instructions: 'Attempt any 5 questions out of 6. Answer should not exceed 60–90 words.',
          questions: sectionBQ
        },
        {
          sectionId: 'Section C',
          heading: 'Short Answer Questions (5 × 3 = 15 Marks)',
          questionRange: 'Q.25 to Q.30',
          instructions: 'Attempt any 5 questions out of 6. Answer should not exceed 100–150 words.',
          questions: sectionCQ
        },
        {
          sectionId: 'Section D',
          heading: 'Case Study Questions (3 × 4 = 12 Marks)',
          questionRange: 'Q.31 to Q.33',
          instructions: 'Read each case study carefully and answer the 4 sub-questions. Internal choice is provided.',
          questions: sectionDQ
        },
        {
          sectionId: 'Section E',
          heading: 'Long Answer Questions (3 × 5 = 15 Marks)',
          questionRange: 'Q.34 to Q.37',
          instructions: 'Attempt any 3 questions out of 4. Answer should not exceed 200–300 words.',
          questions: sectionEQ
        }
      ],
      markingScheme: {
        header: `CBSE Class ${cleanGrade} Physical Education (048) Marking Scheme — Session 2026-27`,
        sections: [
          {
            sectionId: 'Section A (Q.1 – Q.18 | 1 Mark Each)',
            items: sectionAQ.map(q => ({
              qNo: String(q.questionNumber),
              answer: q.answer || '',
              marks: '1'
            }))
          },
          {
            sectionId: 'Section B (Q.19 – Q.24 | Attempt Any 5 | 2 Marks Each)',
            items: sectionBQ.map(q => ({
              qNo: String(q.questionNumber),
              answer: q.answer || '',
              marks: '2'
            }))
          },
          {
            sectionId: 'Section C (Q.25 – Q.30 | Attempt Any 5 | 3 Marks Each)',
            items: sectionCQ.map(q => ({
              qNo: String(q.questionNumber),
              answer: q.answer || '',
              marks: '3'
            }))
          },
          {
            sectionId: 'Section D (Q.31 – Q.33 | Case Studies | 4 Marks Each)',
            items: sectionDQ.map(q => ({
              qNo: String(q.questionNumber),
              answer: q.answer || '',
              marks: '4 (1×4)'
            }))
          },
          {
            sectionId: 'Section E (Q.34 – Q.37 | Attempt Any 3 | 5 Marks Each)',
            items: sectionEQ.map(q => ({
              qNo: String(q.questionNumber),
              answer: q.answer || '',
              marks: '5'
            }))
          }
        ]
      }
    };
  }

  // 35 Marks Unit Test (Mini-CBSE 5-Section Pattern: 6×1 + 3×2 + 3×3 + 1×4 + 2×5 = 35 Marks, 15 Questions)
  const unitA = [
    { questionNumber: 1, question: 'What is the standard formula to calculate Body Mass Index (BMI)?', marks: 1, options: ['Weight / Height', 'Weight (kg) / [Height (m)]²', 'Height / Weight', 'Weight × Height'], answer: 'B) Weight (kg) / [Height (m)]²' },
    { questionNumber: 2, question: 'Which Khelo India test measures upper-body muscular endurance for students aged 9–18 years?', marks: 1, options: ['50m Dash', 'Push-Ups (Boys) / Modified Push-Ups (Girls)', 'Sit and Reach', 'Flamingo Balance'], answer: 'B) Push-Ups (Boys) / Modified Push-Ups (Girls)' },
    { questionNumber: 3, question: 'Given below are two statements labelled Assertion (A) and Reason (R):\nAssertion (A): Ice compression should be applied immediately during acute ankle sprain management.\nReason (R): Cold application causes vasoconstriction and minimizes internal swelling.', marks: 1, options: ['Both (A) and (R) are true and (R) is the correct explanation of (A).', 'Both (A) and (R) are true, but (R) is not the correct explanation of (A).', '(A) is true, but (R) is false.', '(A) is false, but (R) is true.'], answer: 'A) Both (A) and (R) are true and (R) is the correct explanation of (A).' },
    { questionNumber: 4, question: 'Lateral "S" or "C" shaped curvature of the spine is termed:', marks: 1, options: ['Kyphosis', 'Lordosis', 'Scoliosis', 'Flat Foot'], answer: 'C) Scoliosis' },
    { questionNumber: 5, question: 'An adult or senior adolescent with a BMI of 27.4 kg/m² falls into which category?', marks: 1, options: ['Underweight', 'Normal Weight', 'Overweight', 'Obese Class II'], answer: 'C) Overweight' },
    { questionNumber: 6, question: 'Match List-I (Component) with List-II (Assessment):\nList-I: (a) Speed  (b) Endurance  (c) Flexibility  (d) Core Strength\nList-II: (i) Sit & Reach  (ii) Partial Curl-Ups  (iii) 50m Dash  (iv) 600m Run', marks: 1, options: ['(a)-(iii), (b)-(iv), (c)-(i), (d)-(ii)', '(a)-(i), (b)-(ii), (c)-(iii), (d)-(iv)', '(a)-(ii), (b)-(iii), (c)-(iv), (d)-(i)', '(a)-(iv), (b)-(i), (c)-(ii), (d)-(iii)'], answer: 'A) (a)-(iii), (b)-(iv), (c)-(i), (d)-(ii)' }
  ];

  const unitB = [
    { questionNumber: 7, question: 'List two physiological benefits of dynamic warm-up before vigorous sports participation.', marks: 2, answer: '1) Increases muscle temperature and contraction velocity while reducing joint stiffness. 2) Dilates capillaries and improves oxygen delivery to active muscle fibers. (1+1 Marks)' },
    { questionNumber: 8, question: 'Differentiate between Aerobic and Anaerobic exercise with one athletic example of each.', marks: 2, answer: 'Aerobic exercise relies on oxygen for sustained effort (e.g., 1500m run). Anaerobic exercise produces rapid ATP without oxygen for brief explosive bursts (e.g., 100m sprint). (1+1 Marks)' },
    { questionNumber: 9, question: 'Mention two corrective exercises or yogic asanas to remediate Flat Foot.', marks: 2, answer: '1) Walking on heels and outer edges of feet or skipping on toes. 2) Practicing Tadasana / Vajrasana and picking marbles with toes to strengthen plantar arches. (1+1 Marks)' }
  ];

  const unitC = [
    { questionNumber: 10, question: 'Explain the procedure and scoring of the Sit and Reach Test for lower-body flexibility.', marks: 3, answer: 'Student sits barefoot with legs fully extended and feet flat against test box, knees locked flat. Overlapping palms reach slowly forward along the ruler scale and hold for 2 seconds. Score recorded to nearest centimeter/half-inch. (3 Marks)' },
    { questionNumber: 11, question: 'Outline the five steps of the PRICE protocol for immediate soft-tissue sports injury care.', marks: 3, answer: 'Protect injured area, Rest immediately, Ice wrapped 15–20 min, Compress with elastic bandage, Elevate limb above heart level. (3 Marks)' },
    { questionNumber: 12, question: 'Explain the components of a Balanced Diet and the specific roles of Carbohydrates and Proteins in sports.', marks: 3, answer: 'Balanced diet provides optimal ratios of Carbohydrates (55–60% primary energy), Proteins (12–15% muscle tissue repair), Fats (20–25%), vitamins, minerals, water, and fiber. (3 Marks)' }
  ];

  const unitD = [
    {
      questionNumber: 13,
      question: 'Case Study: Applied Khelo India Fitness Screening',
      marks: 4,
      caseStudyText: 'Rohan, a 15-year-old athlete, completed the Khelo India test battery. His BMI was 16.8 kg/m², his 50m dash was 7.1 seconds (Top 10%), and his Sit and Reach score was 14 cm (Below Average).',
      subQuestions: [
        { question: 'State Rohan’s BMI classification.', options: ['Underweight', 'Normal', 'Overweight', 'Obese'], answer: 'A) Underweight (< 18.5)' },
        { question: 'Identify his primary athletic strength.', options: ['Sprint Speed & Explosive Power', 'Upper Body Endurance', 'Trunk Flexibility', 'Static Balance'], answer: 'A) Sprint Speed & Explosive Power' },
        { question: 'Identify the physical fitness component needing immediate improvement.', options: ['Hamstring & Lower-Back Flexibility', 'Sprint Speed', 'Grip Strength', 'Visual Acuity'], answer: 'A) Hamstring & Lower-Back Flexibility' },
        { question: 'Recommend a suitable corrective yogic asana (OR state one dietary tip for healthy weight gain).', options: ['Paschimottanasana (OR Balanced calorie-protein surplus)', 'Chakrasana', 'Ice bath', 'Heavy bench press'], answer: 'A) Paschimottanasana (OR Nutrient-dense complex carbs & protein)' }
      ],
      internalChoice: 'OR (for sub-question iv): State one balanced dietary recommendation to improve Rohan’s BMI safely.',
      answer: '(a) Underweight | (b) Sprint Speed | (c) Trunk Flexibility | (d) Paschimottanasana'
    }
  ];

  const unitE = [
    { questionNumber: 14, question: 'Explain the knock-out tournament fixture calculation for 11 teams, including total matches, upper/lower half split, and bye distribution order.', marks: 5, answer: 'Matches = 10; Byes = 16-11 = 5; Upper Half = 6, Lower Half = 5; Bye distribution follows standard bottom-lower, top-upper, top-lower, bottom-upper, second-bottom-lower sequence. (5 Marks)' },
    { questionNumber: 15, question: 'Define Biomechanics and explain Newton’s Three Laws of Motion with practical sports examples for each law.', marks: 5, answer: 'Law 1 (Inertia: stationary ball/starting blocks), Law 2 (F=ma: shot put acceleration), Law 3 (Action-Reaction: swimming stroke/sprint block push-off). (5 Marks)' }
  ];

  return {
    title: `CBSE Class ${cleanGrade} Physical Education (048) Unit Assessment`,
    grade: `Class ${cleanGrade}`,
    displayGrade: `Class ${cleanGrade}`,
    subjectCode: '048',
    sessionLabel: 'Session 2026-27',
    testType: testType || 'Unit Test',
    timeAllowed: timeAllowed || '1.5 Hours',
    maxMarks: 35,
    generalInstructions: [
      'The question paper consists of 5 sections and 15 questions totaling 35 marks (Mini-CBSE 2026-27 Pattern).',
      'Section A: Q.1 to Q.6 are MCQs carrying 1 mark each (All compulsory).',
      'Section B: Q.7 to Q.9 are Very Short Answer questions carrying 2 marks each (60–90 words).',
      'Section C: Q.10 to Q.12 are Short Answer questions carrying 3 marks each (100–150 words).',
      'Section D: Q.13 is a Case Study carrying 4 marks with 4 sub-questions and internal choice.',
      'Section E: Q.14 to Q.15 are Long Answer questions carrying 5 marks each (200–300 words).'
    ],
    sections: [
      { sectionId: 'Section A', heading: 'Multiple Choice Questions (6 × 1 = 6 Marks)', questionRange: 'Q.1 to Q.6', instructions: 'All 6 questions are compulsory.', questions: unitA },
      { sectionId: 'Section B', heading: 'Very Short Answer Questions (3 × 2 = 6 Marks)', questionRange: 'Q.7 to Q.9', instructions: 'Answer each question in 60–90 words.', questions: unitB },
      { sectionId: 'Section C', heading: 'Short Answer Questions (3 × 3 = 9 Marks)', questionRange: 'Q.10 to Q.12', instructions: 'Answer each question in 100–150 words.', questions: unitC },
      { sectionId: 'Section D', heading: 'Case Study Question (1 × 4 = 4 Marks)', questionRange: 'Q.13', instructions: 'Read the scenario and answer all 4 sub-questions.', questions: unitD },
      { sectionId: 'Section E', heading: 'Long Answer Questions (2 × 5 = 10 Marks)', questionRange: 'Q.14 to Q.15', instructions: 'Answer each question in 200–300 words.', questions: unitE }
    ],
    markingScheme: {
      header: `CBSE Class ${cleanGrade} Physical Education (048) Unit Test Marking Scheme (2026-27)`,
      sections: [
        { sectionId: 'Section A (Q.1 – Q.6)', items: unitA.map(q => ({ qNo: String(q.questionNumber), answer: q.answer, marks: '1' })) },
        { sectionId: 'Section B (Q.7 – Q.9)', items: unitB.map(q => ({ qNo: String(q.questionNumber), answer: q.answer, marks: '2' })) },
        { sectionId: 'Section C (Q.10 – Q.12)', items: unitC.map(q => ({ qNo: String(q.questionNumber), answer: q.answer, marks: '3' })) },
        { sectionId: 'Section D (Q.13)', items: unitD.map(q => ({ qNo: String(q.questionNumber), answer: q.answer, marks: '4' })) },
        { sectionId: 'Section E (Q.14 – Q.15)', items: unitE.map(q => ({ qNo: String(q.questionNumber), answer: q.answer, marks: '5' })) }
      ]
    }
  };
};

export const buildLessonPlanFallback = (
  board: string,
  grade: string,
  sport: string,
  topic: string,
  teacherName: string,
  duration: string,
  date: string,
  _language: string,
  equipment: string
) => {
  const cleanSport = (sport || 'Physical Education').trim();
  const cleanTopic = (topic || 'Core Movement & Game Skills').trim();
  const cleanGrade = (grade || '6').trim();
  const cleanDuration = (duration || '40 min').trim();
  const parsedMinutes = parseInt(cleanDuration, 10);
  const totalMins = Number.isFinite(parsedMinutes) && parsedMinutes >= 20 ? parsedMinutes : 40;
  const starterMins = Math.max(5, Math.round(totalMins * 0.2));
  const plenaryMins = Math.max(5, Math.round(totalMins * 0.15));
  const mainMins = Math.max(10, totalMins - starterMins - plenaryMins);

  const equipmentList = equipment && equipment !== 'None'
    ? equipment.split(',').map(e => e.trim()).filter(Boolean)
    : ['Cones / Markers', 'Whistle', 'Stopwatch'];

  const lowerSport = cleanSport.toLowerCase();
  const isTheory =
    lowerSport.includes('theory') ||
    cleanTopic.toLowerCase().includes('biomechanics') ||
    cleanTopic.toLowerCase().includes('yoga') ||
    cleanTopic.toLowerCase().includes('nutrition') ||
    cleanTopic.toLowerCase().includes('fixture');

  return {
    teacher: (teacherName || 'PE Educator').trim(),
    subject: `${board || 'CBSE'} Physical Education — ${cleanSport}`,
    grade: cleanGrade,
    date: date || new Date().toISOString().split('T')[0],
    topic: cleanTopic,
    period: '1',
    termWeek: 'Term 1 / Standard Unit',
    duration: cleanDuration,
    equipment: equipmentList,
    teachingAids: ['Whistle', 'Station Marker Cones', 'Visual Technique Cue Cards'],
    safety: [
      'Inspect playing surface for uneven patches, moisture, or loose objects prior to warm-up.',
      'Ensure safe spacing (minimum 2 meters) between active student station lanes.',
      'Enforce hydration water breaks after warm-up and before cool-down.'
    ],
    keyVocabulary: [
      cleanSport,
      cleanTopic.split(' ')[0] || 'Coordination',
      'Balance',
      'Spatial Awareness',
      'Fair Play'
    ],
    sen: {
      wave1: 'Use high-visibility cones, short verbal demonstrations, and structured water checkpoints.',
      wave2: 'Pair developing learners with confident peer partners and reduce target distance by 20%.',
      wave3: 'Provide modified stationary targets, larger soft equipment, and individual step-by-step prompts.'
    },
    objectives: {
      know: `Identify key technical cues, safety boundaries, and core rules for ${cleanTopic} in ${cleanSport}.`,
      understand: `Explain how body balance, timing, and teamwork improve ${cleanTopic} consistency during ${cleanSport}.`,
      beAbleTo: `Demonstrate controlled ${cleanTopic} execution across progressive station drills and a small-sided game.`
    },
    successCriteria: {
      all: `Actively participate in warm-up and execute foundational ${cleanTopic} actions safely with teacher prompts.`,
      most: `Demonstrate consistent posture, rhythm, and accurate ${cleanTopic} control across moving station drills.`,
      some: `Apply tactical decision-making, head-up scanning, and peer encouragement under game speed.`
    },
    starter: {
      time: `${starterMins} min`,
      title: isTheory ? 'Concept Hook & Dynamic Posture Mobility' : `Dynamic ${cleanSport} Warm-Up & Pulse Raiser`,
      description: isTheory
        ? `Begin with a 2-minute diagnostic recap question on ${cleanTopic}, followed by guided neck, shoulder, trunk, and ankle mobility sequences.`
        : `Two-minute perimeter jog progressing into high-knees, lateral side-shuffles, arm circles, and whistle reaction sprints across a 15m cone grid.`
    },
    mainActivity: {
      time: `${mainMins} min`,
      activities: [
        {
          title: `Stage 1: Foundational ${cleanTopic} Mechanics`,
          description: `Organize students into 4–5 balanced station lanes using ${equipmentList.slice(0, 2).join(' and ')}. Demonstrate ready stance, contact point, and follow-through before controlled partner repetitions.`,
          coachingPoints: [
            'Maintain balanced athletic knee bend and stable center of gravity',
            'Keep head up to scan teammates and open space rather than looking down',
            'Control speed first, then gradually build execution tempo'
          ]
        },
        {
          title: `Stage 2: Dynamic Movement & Transition Channels`,
          description: `Students move through marked cone channels combining ${cleanTopic} transitions, quick direction changes, and crisp communication cues in groups of 4.`,
          coachingPoints: [
            'Call teammate name clearly before initiating every transition or exchange',
            'Use short decelerating steps before turning around end cones',
            'Reset immediately to ready position after completing each repetition'
          ]
        },
        {
          title: `Stage 3: Conditioned Small-Sided Game (CBSE Strand 1 Application)`,
          description: `Divide class into mixed-house teams (4v4 or 5v5) in adjacent grids so every child maximizes active touches while practicing ${cleanTopic} under friendly competition.`,
          coachingPoints: [
            'Award bonus house points for clean technique and supportive teamwork',
            'Maintain safe court boundaries and zero body-contact discipline',
            'Rotate teams smoothly every 3 minutes to prevent idle queuing'
          ]
        }
      ]
    },
    plenary: {
      time: `${plenaryMins} min`,
      title: 'Cool-Down Stretching & CBSE Exit Check',
      description: `Lead slow walking recovery and 15-second static stretches for calves, quadriceps, hamstrings, and shoulders. Ask students 2 rapid-fire recap questions on ${cleanTopic} safety and technique.`
    },
    homework: `Practice 10 minutes of wall/shadow ${cleanTopic} footwork or core mobility and log hydration habits.`,
    collaboration: 'Paired peer coaching feedback inside station rotations and mixed-ability house squads.',
    differentiation: 'Adjusted grid spacing, varied target sizes, and tiered speed challenges for beginner to varsity students.',
    criticalThinking: `Ask students why spacing and timing improve ${cleanTopic} success more than rushing speed alone.`,
    warmupDiagramPrompt: `${cleanSport} 15m cone grid warm-up and mobility lanes for Class ${cleanGrade}`,
    explanationDiagramPrompt: `${cleanSport} ${cleanTopic} station mechanics with athlete demonstration markers`,
    gameDiagramPrompt: `${cleanSport} conditioned 4v4 small-sided pitch grid for Class ${cleanGrade}`,
    isFallbackPreview: true
  };
};

export const buildStateComplianceFallback = (state: string, board: string): string => {
  const cleanState = (state || 'India').trim();
  const cleanBoard = (board || 'CBSE').trim();
  const stateSpecificNotes: Record<string, string> = {
    Maharashtra:
      'Maharashtra State Education Dept & SCERT mandate 2–3 compulsory weekly PT/PE periods, annual school sports week participation, and Khelo India fitness data syncing.',
    Delhi:
      'Directorate of Education (DoE) Delhi mandates daily Morning Assembly physical drills, 1 compulsory PE period per day, and annual Zonal/State Athletic Championships.',
    Karnataka:
      'Karnataka DSERT & PU Board mandate mandatory Physical & Health Education periods, yoga integration, and annual Taluk/District level sports participation records.',
    'Tamil Nadu':
      'Tamil Nadu School Education Dept allocates dedicated PET hours, Republic Day / Bharathiyar Day Sports Meet tracking, and compulsory Yoga/PT records.',
    Kerala:
      'Kerala SCERT mandates Health & Physical Education modules, Sports Grace Marks documentation, and annual Sub-District School Kalolsavam/Sports Fest.',
    Gujarat:
      'Gujarat GCERT & Khel Mahakumbh require compulsory annual fitness registration, school sports house records, and structured daily PT sessions.',
    Punjab:
      'Punjab PSEB & State Sports Dept emphasize Khedan Watan Punjab Diyan participation, structured athletics periods, and physical literacy logs.',
    'Uttar Pradesh':
      'UP Madhyamik Shiksha Parishad & Basic Education Dept require daily PT/Yoga assemblies, district sports registers, and annual fitness evaluations.',
    'West Bengal':
      'WBBSE & WBCHSE align Health & Physical Education with compulsory hygiene, yoga, and co-curricular school sports participation logs.',
    'Andhra Pradesh':
      'AP SCERT prescribes structured PE & Yoga hours alongside Fit India School Week and annual inter-school tournament participation.'
  };

  const stateNote =
    stateSpecificNotes[cleanState] ||
    `${cleanState} schools must maintain dedicated weekly Health & Physical Education periods, safety equipment logs, and Fit India / Khelo India annual student screening.`;

  const isCbse = cleanBoard.toUpperCase().includes('CBSE');

  return [
    `${cleanState} — ${cleanBoard} Physical Education Compliance Guide`,
    ``,
    `1. Mandatory PE Hours & Daily Schedule:`,
    isCbse
      ? `• Under CBSE Mainstreaming Health & Physical Education (HPE), every school (Classes I to XII) must allocate 1 full period (40–45 minutes) of PE/Sports per day across all working days.`
      : `• Allocate a minimum of 3 to 5 structured Physical Education & Yoga periods per week (150–200+ minutes weekly) aligned with NEP-2020 Foundational, Preparatory, Middle, and Secondary stages.`,
    `• ${stateNote}`,
    ``,
    `2. CBSE HPE 4-Strand Distribution & SEWA (Classes IX–XII):`,
    `• Strand 1 (Games / Sports — 50% time): Athletics, Team Games, Indigenous Games, Martial Arts, or Gymnastics with active station rotation.`,
    `• Strand 2 (Health & Fitness — 25% time): Khelo India battery (50m/600m/Push-ups/Curl-ups/Sit & Reach), Yoga, and aerobic conditioning.`,
    `• Strand 3 (SEWA — 25% time): Social Empowerment through Work Education & Action (community hygiene, tree plantation, sports volunteering, mentor logs).`,
    `• Strand 4 (Health & Activity Card): Compulsory annual student record capturing BMI, posture checks, and fitness scores prior to board registration.`,
    ``,
    `3. Examination Marks Weightage & Assessment:`,
    `• Classes I–X: Continuous Internal Assessment & Grades (A–E) across HPE Strands 1–4; mandatory completion for Board Exam Admit Card clearance under CBSE.`,
    `• Classes XI–XII (CBSE Subject Code 048 — 100 Marks): 70 Marks Theory Exam + 30 Marks Practical (Physical Fitness Test 6 Marks, Proficiency in Games/Skill 7 Marks, Yogic Practices 7 Marks, Record File 5 Marks, Viva-Voce 5 Marks).`,
    ``,
    `4. Inspection-Ready Checklist for Principals & HODs:`,
    `• Maintain signed Weekly PE Timetable, Equipment Stock & Safety Inspection Register, First Aid / Hydration Log, and Student Health & Activity Cards.`,
    `• Register students annually for Fit India School Week and SAI Khelo India Fitness Assessment.`
  ].join('\n');
};

export const buildSkillProgressionFallback = (sport: string, skill: string) => {
  const cleanSport = (sport || 'General Sport').trim();
  const cleanSkill = (skill || 'Core Skill').trim();
  return {
    skillName: `${cleanSport}: ${cleanSkill}`,
    level: 'School Progressive Pathway (Beginner to Match-Ready)',
    phases: [
      {
        phaseName: 'Phase 1: Stance, Balance & Slow-Motion Form',
        drills: [
          `Shadow mirror drill: repeat ${cleanSkill} footwork and grip/stance slowly 10 times without ball/speed pressure.`,
          `Stationary target repetition: execute 12 controlled reps focusing on eye-target alignment and follow-through.`
        ],
        technicalFocus: 'Stable athletic base, balanced weight transfer, and relaxed breathing.',
        diagramPrompt: `${cleanSport} stationary stance and alignment diagram for ${cleanSkill}`
      },
      {
        phaseName: 'Phase 2: Rhythm, Movement & Partner Control',
        drills: [
          `10m shuttle channel: jog into position, execute ${cleanSkill}, and recover to starting cone.`,
          `Partner call-and-respond drill: react to audio/visual partner cue before performing ${cleanSkill}.`
        ],
        technicalFocus: 'Timing under light movement, smooth deceleration, and head-up scanning.',
        diagramPrompt: `${cleanSport} moving partner channel setup for ${cleanSkill}`
      },
      {
        phaseName: 'Phase 3: Conditioned Small-Sided Game Pressure',
        drills: [
          `3v3 / 4v4 modified pitch game awarding bonus points for clean ${cleanSkill} execution.`,
          `Timed 30-second high-tempo challenge tracking consistency and accuracy under fatigue.`
        ],
        technicalFocus: 'Tactical decision-making and repeatable execution at real match speed.',
        diagramPrompt: `${cleanSport} small-sided game pressure drill for ${cleanSkill}`
      }
    ]
  };
};

function mapSAITestType(name: string): SAITestType {
  const lower = (name || '').toLowerCase();
  if (lower.includes('flamingo') || lower.includes('balance')) return 'flamingo';
  if (lower.includes('plate') || lower.includes('tap')) return 'plate_tapping';
  if (lower.includes('push')) return 'pushups';
  if (lower.includes('curl') || lower.includes('sit-up') || lower.includes('sit up')) return 'curl_ups';
  if (lower.includes('50m') || lower.includes('sprint') || lower.includes('dash') || lower.includes('25m') || lower.includes('30m')) return 'dash_50m';
  if (lower.includes('600m') || lower.includes('run')) return 'run_600m';
  if (lower.includes('reach') || lower.includes('flex')) return 'sit_reach_bmi';
  return 'bmi';
}

function mapLevelToRating(
  level: string
): 'Needs Improvement' | 'Average' | 'Good' | 'Excellent' | 'Elite' {
  switch (level) {
    case 'L7':
      return 'Elite';
    case 'L6':
      return 'Excellent';
    case 'L4':
    case 'L5':
      return 'Good';
    case 'L3':
      return 'Average';
    default:
      return 'Needs Improvement';
  }
}

export const buildSingleFitnessTestFallback = (
  age: string,
  gender: string,
  _category: string,
  testName: string,
  value: string
): FitnessAssessment => {
  const numericAge = Number(age) > 0 ? Number(age) : 12;
  const cleanGender: 'Male' | 'Female' = String(gender).toLowerCase().startsWith('f') ? 'Female' : 'Male';
  const testType = mapSAITestType(testName);

  if (testType === 'bmi') {
    const bmiEval = calculateExactBMI(value);
    const rating: 'Needs Improvement' | 'Average' | 'Good' | 'Excellent' | 'Elite' =
      bmiEval.rating === 'Excellent'
        ? 'Excellent'
        : bmiEval.rating === 'Satisfactory'
        ? 'Average'
        : 'Needs Improvement';
    return {
      age: numericAge,
      gender: cleanGender,
      overallSummary: `Khelo India IAP Pediatric BMI screening completed: ${bmiEval.bmi > 0 ? `${bmiEval.bmi} kg/m² (${bmiEval.category})` : 'Enter height/weight or BMI value for exact category.'}`,
      tests: [
        {
          testName: testName || 'Body Mass Index (BMI)',
          score: bmiEval.bmi > 0 ? `${bmiEval.bmi} kg/m² (${bmiEval.category})` : value || 'Not Recorded',
          percentile: bmiEval.rating === 'Excellent' ? '75th Percentile' : '40th Percentile',
          rating,
          recommendation:
            bmiEval.category === 'Normal Weight'
              ? 'Maintain balanced nutrition, hydration, and 60 minutes of daily moderate-to-vigorous play.'
              : 'Follow age-appropriate active outdoor play, structured nutrition guidance, and periodic BMI tracking.'
        }
      ]
    };
  }

  const numericScore = parseFitnessValue(value);
  const evalRes = evaluateSAIScore({
    testType,
    age: numericAge,
    gender: cleanGender,
    rawScore: numericScore
  });
  const rating = evalRes.isUnmeasured ? 'Average' : mapLevelToRating(evalRes.saiLevel);

  return {
    age: numericAge,
    gender: cleanGender,
    overallSummary: `Evaluated ${testName} (${value}) against Sports Authority of India (SAI) Khelo India benchmarks for ${numericAge}-year-old ${cleanGender} students (${evalRes.percentileOrdinal} — ${rating}).`,
    tests: [
      {
        testName: testName || evalRes.testTitle,
        score: value || `${evalRes.rawScore} ${evalRes.unit}`,
        percentile: evalRes.isUnmeasured ? 'Estimated Benchmark' : evalRes.percentileOrdinal,
        rating,
        recommendation:
          rating === 'Elite' || rating === 'Excellent'
            ? 'Outstanding benchmark performance. Progress toward inter-school varsity conditioning and tactical agility drills.'
            : rating === 'Good' || rating === 'Average'
            ? 'Solid baseline fitness. Add 3 weekly sessions of progressive technique and pacing work to reach Excellent/L6.'
            : 'Focus on fundamental movement mechanics, daily 15-minute mobility/core work, and gradual endurance buildup.'
      }
    ]
  };
};

export const buildKheloIndiaFallback = (
  age: string,
  gender: string,
  tests: { name: string; value: string }[]
): FitnessAssessment => {
  const numericAge = Number(age) > 0 ? Number(age) : 12;
  const cleanGender: 'Male' | 'Female' = String(gender).toLowerCase().startsWith('f') ? 'Female' : 'Male';

  const evaluated = (Array.isArray(tests) ? tests : [])
    .filter((t) => String(t?.value || '').trim() !== '')
    .map((t) => {
      const single = buildSingleFitnessTestFallback(
        String(numericAge),
        cleanGender,
        'Khelo India',
        t.name,
        t.value
      );
      return single.tests[0];
    });

  const safeList =
    evaluated.length > 0
      ? evaluated
      : [
          buildSingleFitnessTestFallback(String(numericAge), cleanGender, 'Khelo India', '50m Dash', '8.2s').tests[0]
        ];

  return {
    age: numericAge,
    gender: cleanGender,
    overallSummary: `SAI Khelo India battery evaluated across ${safeList.length} test${safeList.length === 1 ? '' : 's'} for Age ${numericAge} (${cleanGender}) using SAI national percentile cutoffs.`,
    tests: safeList
  };
};

export const buildBiomechanicsFallback = (
  sport: string,
  concept: string,
  _language: string = 'English'
): BiomechanicsConcept => {
  const cleanSport = (sport || 'Cricket').trim();
  const cleanConcept = (concept || 'Projectile Motion & Levers').trim();
  return {
    concept: cleanConcept,
    sportApplication: `${cleanSport} — ${cleanConcept}`,
    explanation: `${cleanConcept} in ${cleanSport} governs how body segments transfer ground reaction force through sequential joint rotation (hips, trunk, shoulder, wrist/ankle) to maximize speed, balance, and directional control while minimizing joint strain.`,
    analogy: `Think of the body like a cracking whip in ${cleanSport}: big, slower muscles in the legs and hips start the motion, transferring energy step-by-step into the fast-moving hand or foot at release.`,
    diagramPrompt: `${cleanSport} biomechanical force vector, lever fulcrum, and trajectory diagram for ${cleanConcept}`
  };
};

export const buildSportsRuleFallback = (sport: string, query: string): string => {
  const cleanSport = (sport || 'General Sport').trim();
  const cleanQuery = (query || 'standard match rules').trim();
  return [
    `**${cleanSport} Rule Guide — Quick Match Reference**`,
    `Query: "${cleanQuery}"`,
    ``,
    `1. Fair Play & Restart Protocol: When a minor boundary or handling infringement occurs in ${cleanSport}, play restarts cleanly from the spot of infringement or designated sideline/service box with opponents maintaining mandatory clearance distance.`,
    `2. Scoring & Timekeeping: Standard school & federation matches follow structured period/set scoring, mandatory substitution windows at dead balls, and referee whistle signals for fouls, timeouts, and safety stoppages.`,
    `3. School Competition Tip: Verify any age-group local modification (such as reduced court dimensions, ball size, or match duration) in the SGFI / CBSE Cluster technical handbook before kick-off.`
  ].join('\n');
};

export const buildParentLetterFallback = (
  studentName: string,
  teacherName: string,
  purpose: string,
  details: string
): string => {
  const student = (studentName || 'Student').trim();
  const teacher = (teacherName || 'Physical Education Teacher').trim();
  const cleanPurpose = (purpose || 'Physical Education Progress Update').trim();
  const cleanDetails = (details || 'regular participation in CBSE HPE classes and Khelo India fitness activities').trim();
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });

  return [
    `Date: ${today}`,
    ``,
    `Subject: ${cleanPurpose} — ${student}`,
    ``,
    `Dear Parent / Guardian of ${student},`,
    ``,
    `Greetings from the Department of Physical Education.`,
    ``,
    `We are writing to share an update regarding ${student} concerning ${cleanPurpose}. Specifically: ${cleanDetails}.`,
    ``,
    `Regular physical activity, proper hydration, supportive sports footwear, and consistent attendance in PE periods play a vital role in building student stamina, posture, teamwork, and academic focus.`,
    ``,
    `Kindly acknowledge this notice and encourage ${student} to continue participating actively in school sports and fitness programs. Feel free to reach out through the school office for any questions.`,
    ``,
    `Warm regards,`,
    `${teacher}`,
    `Physical Education Department`
  ].join('\n');
};

export const buildWeeklyAcademicPlanFallback = (
  classLabel: string,
  section: string,
  weekNo: string,
  weekOf: string,
  topic: string
) => {
  const cleanTopic = (topic || 'Basketball Dribbling & Ball Control').trim();
  return {
    classLabel: classLabel || 'Grade 7',
    section: section || 'A',
    weekNo: weekNo || 'Week 1',
    weekOf: weekOf || new Date().toISOString().split('T')[0],
    rows: [
      {
        subject: 'Physical Education',
        concept: `${cleanTopic} — Stance, Grip & Foundational Mechanics`,
        learningObjective: `Demonstrate balanced ready posture and controlled basic ${cleanTopic} execution.`,
        studentPrep: '5-minute joint mobility warm-up and proper sports shoes/kit check.',
        homework: 'Practice 3 sets of 20 stationary form repetitions against a safe home wall/floor space.',
        deadline: 'Next PE Period',
        test: 'Teacher observation checklist on posture and eye-up balance.',
        additionalRemarks: 'Inspect playing grid boundary; enforce 2m partner safety clearance.'
      },
      {
        subject: 'Physical Education',
        concept: `${cleanTopic} — Dynamic Movement & Cone Channel Transitions`,
        learningObjective: `Combine footwork agility with accurate ${cleanTopic} while moving across 10m cones.`,
        studentPrep: 'Dynamic high-knees, lateral shuffles, and hydration pause.',
        homework: 'Log 15 minutes of agility ladder/cone footwork and post-exercise water intake.',
        deadline: 'End of Week',
        test: 'Timed 10m shuttle execution with zero boundary faults.',
        additionalRemarks: 'Use peer buddy cues; modify grid distance for learners needing support.'
      },
      {
        subject: 'Physical Education',
        concept: `${cleanTopic} — Small-Sided Game Application & Fair Play`,
        learningObjective: `Apply ${cleanTopic} under friendly 4v4 game pressure with teamwork communication.`,
        studentPrep: 'Review 3 core match rules and sportsmanship handshake protocol.',
        homework: 'Write 3 sentences in PE notebook reflecting on tactical spacing during the match.',
        deadline: 'Monday Assembly',
        test: 'Formative CBSE Strand 1 rubric score (Technique + Teamwork + Safety).',
        additionalRemarks: 'Cool-down static stretches and Health & Activity Card attendance mark.'
      }
    ]
  };
};

