import type {
  RecordFileSpread,
  YogaAsanaDefinition,
  YogaDiseaseDefinition,
  YogaDiseaseId
} from './recordFileTypes.ts';

/**
 * Full CBSE Class 12 Unit 3 lifestyle diseases and asanas drawn strictly
 * from the existing SmartPE India syllabus data (services/cbseTheoryDatabase.ts,
 * components/PracticalAssessmentHub.tsx, services/toolFallbacks.ts,
 * components/practical/PracticalVivaAssistantModal.tsx, services/coachingSkillsDatabase.ts).
 * Default selection picks the first 2 asanas per disease (12 distinct asanas by default).
 */
export const YOGA_DISEASES: YogaDiseaseDefinition[] = [
  {
    id: 'obesity',
    name: 'Obesity',
    shortSummary: 'Excess accumulation of body fat (adult BMI ≥ 30 kg/m²) linked to low activity and high calorie intake.',
    asanaIds: [
      'tadasana',
      'katichakrasana',
      'pavanmuktasana',
      'matsyasana',
      'halasana',
      'paschimottanasana',
      'ardha_matsyendrasana',
      'dhanurasana',
      'ushtrasana',
      'trikonasana',
      'ardha_chakrasana'
    ]
  },
  {
    id: 'diabetes',
    name: 'Diabetes',
    shortSummary: 'Chronic condition where blood sugar stays high because the pancreas makes too little insulin or the body cannot use it well.',
    asanaIds: [
      'bhujangasana',
      'paschimottanasana',
      'pavanmuktasana',
      'ardha_matsyendrasana',
      'mandukasana',
      'gomukhasana',
      'tadasana',
      'katichakrasana',
      'shalabhasana',
      'dhanurasana',
      'ushtrasana',
      'kapalbhati'
    ]
  },
  {
    id: 'asthma',
    name: 'Asthma',
    shortSummary: 'Long-term airway condition causing narrowing and swelling of breathing passages, leading to wheezing and shortness of breath.',
    asanaIds: [
      'sukhasana',
      'gomukhasana',
      'chakrasana',
      'matsyasana',
      'bhujangasana',
      'tadasana',
      'ushtrasana',
      'dhanurasana',
      'vakrasana',
      'anulom_vilom',
      'kapalbhati'
    ]
  },
  {
    id: 'hypertension',
    name: 'Hypertension',
    shortSummary: 'Persistently high blood pressure inside the arteries (140/90 mmHg or above), increasing strain on the heart.',
    asanaIds: [
      'vajrasana',
      'shavasana',
      'tadasana',
      'katichakrasana',
      'uttanpadasana',
      'ardha_halasana',
      'ardha_chakrasana',
      'gomukhasana',
      'makarasana',
      'pavanmuktasana',
      'anulom_vilom'
    ]
  },
  {
    id: 'back-pain',
    name: 'Back Pain',
    shortSummary: 'Stiffness, ache, or strain along the spine and lower back caused by poor posture, long sitting, or weak core muscles.',
    asanaIds: [
      'vakrasana',
      'shalabhasana',
      'tadasana',
      'bhujangasana',
      'makarasana',
      'shavasana',
      'ardha_chakrasana',
      'ushtrasana',
      'gomukhasana',
      'ardha_matsyendrasana'
    ]
  },
  {
    id: 'arthritis',
    name: 'Arthritis',
    shortSummary: 'Swelling, tenderness, and stiffness in one or more joints that makes daily movement painful or restricted.',
    asanaIds: [
      'makarasana',
      'ardha_chakrasana',
      'tadasana',
      'vakrasana',
      'ushtrasana',
      'bhujangasana',
      'gomukhasana',
      'pavanmuktasana',
      'vajrasana',
      'anulom_vilom'
    ]
  }
];

export const YOGA_DISEASE_MAP: Record<YogaDiseaseId, YogaDiseaseDefinition> = YOGA_DISEASES.reduce(
  (acc, d) => {
    acc[d.id] = d;
    return acc;
  },
  {} as Record<YogaDiseaseId, YogaDiseaseDefinition>
);

export const YOGA_ASANAS: Record<string, YogaAsanaDefinition> = {
  tadasana: {
    id: 'tadasana',
    name: 'Tadasana',
    englishName: 'Mountain / Palm Tree Pose',
    diagramKey: 'yoga-tadasana',
    aimBase: 'To practice Tadasana with steady breathing and full upward spinal stretch',
    equipment: ['Clean non-slip yoga mat', 'Loose, comfortable clothing', 'Flat, well-ventilated space'],
    procedure: [
      'Start Position: Stand straight on the yoga mat with feet close together (or slightly apart for balance) and arms by your sides.',
      'Interlock your fingers in front of the waist and turn the palms outward.',
      'Inhale slowly and raise both arms straight above the head with palms facing upward.',
      'Lift both heels gently off the mat and balance steadily on your toes.',
      'Stretch the whole body upward from toes to fingertips while fixing your gaze on one calm point ahead. Hold for 10 to 15 seconds with normal breathing.',
      'Exhale slowly, lower your heels back to the mat, release your fingers, and bring arms down to the starting position.'
    ],
    safetyAndContraindications: [
      'Avoid if suffering from severe headache, dizziness, or low blood pressure.',
      'People with knee or ankle injury should keep heels flat on the mat instead of lifting onto toes.',
      'Avoid during severe insomnia or active vertigo.'
    ],
    drawInstructions: [
      'Draw two standing figures side by side: Start Position (feet flat, arms down) and Final Position (on toes, arms raised overhead).',
      'Add an upward arrow showing spine stretch and label Interlocked Fingers, Raised Heels, and Straight Spine.'
    ],
    diagramLabels: ['Start: Feet Flat', 'Final: On Toes', 'Arms Stretched Up', 'Straight Spine', 'Yoga Mat'],
    benefitsByDisease: {
      obesity: [
        'Stretches the abdominal region and tones thigh, hip, and waist muscles.',
        'Activates full-body circulation and improves digestion and daily metabolism.',
        'Builds overall balance and supports an active weight-management routine.'
      ],
      diabetes: [
        'Improves blood circulation throughout the body and limbs.',
        'Supports gentle abdominal toning and keeps the nervous system calm.',
        'Helps regulate daily posture and energy balance alongside active yoga.'
      ],
      asthma: [
        'Lifts and expands the rib cage, giving the lungs more space to breathe deeply.',
        'Encourages slow, steady breathing and reduces chest tightness.',
        'Improves upright posture so airways remain open.'
      ],
      hypertension: [
        'Relieves mild physical and mental tension when practiced with slow breathing.',
        'Improves calm focus and balanced blood circulation.',
        'Helps lower daily stress stiffness in shoulders and neck.'
      ],
      'back-pain': [
        'Gently lengthens and decompresses the vertebral column (spine).',
        'Corrects slouching, round shoulders, and poor standing posture.',
        'Strengthens the back, ankles, and supporting leg muscles.'
      ],
      arthritis: [
        'Gently stretches ankles, knees, hips, and shoulder joints without harsh impact.',
        'Strengthens muscles around the leg joints for better joint support.',
        'Reduces morning stiffness when performed slowly with heels flat if needed.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Tadasana?', a: 'Mountain Pose or Palm Tree Pose.' },
      { q: 'Which direction do the palms face in the final pose?', a: 'Upward toward the ceiling.' },
      { q: 'When should you inhale while entering Tadasana?', a: 'Inhale while raising the arms and lifting the heels.' },
      { q: 'Name one contraindication of Tadasana.', a: 'Avoid in dizziness, low blood pressure, or severe headache.' },
      { q: 'Which postural deformity is helped by Tadasana?', a: 'Flat foot and round shoulders / poor standing posture.' }
    ]
  },
  katichakrasana: {
    id: 'katichakrasana',
    name: 'Katichakrasana',
    englishName: 'Standing Spinal Twist',
    diagramKey: 'yoga-katichakrasana',
    aimBase: 'To perform Katichakrasana smoothly to rotate the waist and mobilise the spine',
    equipment: ['Yoga mat', 'Loose, comfortable clothes', 'Open space equal to arm span'],
    procedure: [
      'Start Position: Stand straight on the mat with feet shoulder-width apart and arms relaxed at your sides.',
      'Inhale deeply and raise both arms sideways to shoulder level, palms facing inward or down.',
      'Exhale slowly and twist your waist gently to the right side.',
      'Bring the left hand across to rest on the right shoulder and wrap the right arm behind the back around the waist.',
      'Turn your head to look calmly over your right shoulder while keeping both feet firmly planted. Hold for 5 to 10 seconds.',
      'Inhale to return to the centre, then repeat on the left side. Complete 5 to 8 smooth rounds.'
    ],
    safetyAndContraindications: [
      'Avoid during pregnancy or immediately after abdominal or spinal surgery.',
      'Do not practice if suffering from hernia, severe slip disc, or acute back injury.',
      'Twist slowly without jerky or swinging movements.'
    ],
    drawInstructions: [
      'Draw Start Position (standing, feet apart, arms at shoulder height) and Final Position (waist twisted, one hand on opposite shoulder).',
      'Add a curved rotation arrow around the waist and label Feet Fixed, Waist Twist, and Look Over Shoulder.'
    ],
    diagramLabels: ['Start: Arms at Shoulder Level', 'Final: Waist Twist', 'Hand on Opposite Shoulder', 'Feet Planted Flat'],
    benefitsByDisease: {
      obesity: [
        'Tones the waist, hips, and side abdominal muscles (obliques).',
        'Helps trim excess fat around the midsection with regular daily practice.',
        'Stimulates digestion and relieves constipation.'
      ],
      diabetes: [
        'Gently squeezes and massages abdominal organs including the pancreas and liver.',
        'Improves abdominal blood flow and supports healthy digestion.',
        'Reduces stiffness from prolonged sitting.'
      ],
      hypertension: [
        'Releases stress held in the neck, shoulders, and upper back.',
        'Promotes smooth breathing and relaxed nervous-system tone.',
        'Improves mild circulation without upside-down pressure on the head.'
      ]
    },
    vivaPoints: [
      { q: 'What does “Kati” mean in Katichakrasana?', a: 'Kati means waist, and Chakra means wheel or rotation.' },
      { q: 'Should your feet move during the twist?', a: 'No, both feet stay firmly planted shoulder-width apart.' },
      { q: 'When do you exhale in Katichakrasana?', a: 'Exhale while twisting the waist to the side.' },
      { q: 'Who should avoid Katichakrasana?', a: 'People with hernia, slip disc, or recent abdominal surgery.' },
      { q: 'How does Katichakrasana help obesity?', a: 'It tones the waist and improves digestion and abdominal fat burning.' }
    ]
  },
  pavanmuktasana: {
    id: 'pavanmuktasana',
    name: 'Pavanmuktasana',
    englishName: 'Wind-Relieving Pose',
    diagramKey: 'yoga-pavanmuktasana',
    aimBase: 'To practice Pavanmuktasana (Wind-Relieving Pose) to gently massage the abdominal region',
    equipment: ['Cushioned yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your back (supine) with legs together, straight, and arms resting beside the body.',
      'Inhale deeply. Exhale and bend both knees, bringing the thighs gently toward the chest.',
      'Wrap both arms around your legs and interlock your fingers just below the knees.',
      'Press the thighs softly onto the abdomen to feel gentle abdominal compression.',
      'Inhale again; while exhaling, lift your head and shoulders slightly so the chin or nose moves toward the knees (keep neck relaxed if stiff). Hold for 10 to 15 seconds.',
      'Exhale, lower the head first, release the arms, and slowly straighten the legs back to the mat.'
    ],
    safetyAndContraindications: [
      'Avoid lifting the head if you have severe neck pain, cervical spondylitis, or high blood pressure.',
      'Avoid during pregnancy, hernia, piles, or after recent abdominal surgery.',
      'People with heart problems or slip disc should avoid or perform only under medical advice.'
    ],
    drawInstructions: [
      'Draw Start Position (lying flat on back) and Final Position (both knees hugged tightly to chest, chin near knees).',
      'Label Knees to Chest, Interlocked Hands, Lifted Chin, and Yoga Mat.'
    ],
    diagramLabels: ['Start: Supine Flat', 'Final: Knees to Chest', 'Hands Clasped on Shins', 'Abdominal Compression'],
    benefitsByDisease: {
      obesity: [
        'Tones abdominal muscles and helps reduce fat stored around the tummy and thighs.',
        'Stimulates metabolism and eases trapped gas, bloating, and sluggish digestion.',
        'Improves flexibility of hips and lower spine.'
      ],
      diabetes: [
        'Directly massages the pancreas and digestive organs through steady thigh pressure.',
        'Improves blood circulation in the pelvic and abdominal region.',
        'Supports digestive comfort and regular bowel movement.'
      ],
      hypertension: [
        'Calms the lower back and releases nervous tension when done with the head resting flat on the mat.',
        'Eases abdominal bloating and encourages slow exhalations.',
        'Note: Keep the head down on the mat for high blood pressure.'
      ],
      arthritis: [
        'Gently moves and lubricates the hip, knee, and lower spinal joints while lying down with zero body weight on the knees.',
        'Reduces lower back and hip stiffness.',
        'Improves blood flow around resting leg joints.'
      ]
    },
    vivaPoints: [
      { q: 'What does Pavanmuktasana mean?', a: 'Pavan means wind/air and Mukta means release — Wind-Relieving Pose.' },
      { q: 'Which body position is used to start this asana?', a: 'Supine position (lying flat on the back).' },
      { q: 'What should a person with neck pain avoid in this pose?', a: 'Avoid lifting the head toward the knees; keep the head resting on the mat.' },
      { q: 'Name two digestive benefits of Pavanmuktasana.', a: 'Relieves trapped gas/acidity and improves constipation and digestion.' },
      { q: 'Which organs are massaged in Pavanmuktasana?', a: 'Abdominal organs including the intestines, stomach, and pancreas.' }
    ]
  },
  matsyasana: {
    id: 'matsyasana',
    name: 'Matsyasana',
    englishName: 'Fish Pose',
    diagramKey: 'yoga-matsyasana',
    aimBase: 'To practice Matsyasana (Fish Pose) to open the chest cavity and stretch the throat and upper back',
    equipment: ['Cushioned yoga mat', 'Comfortable clothes'],
    procedure: [
      'Start Position: Sit in Padmasana (lotus pose) or lie flat on your back with legs straight together (easier variation).',
      'Gently recline backward onto the mat using your elbows and forearms for support.',
      'Inhale, press your elbows into the mat, and lift your chest and upper back into a smooth arch.',
      'Tilt your head backward carefully so the top (crown) of the head rests lightly on the mat (weight stays on elbows, not the neck).',
      'Hold the toes (in Padmasana) or rest palms lightly under the hips/thighs. Breathe deeply and slowly into the open chest for 10 to 20 seconds.',
      'To release, press the elbows down, lift the head slightly to tuck the chin, lower the back gently, and straighten the legs.'
    ],
    safetyAndContraindications: [
      'Avoid in severe high or low blood pressure, migraine, or insomnia.',
      'Do not perform if you have neck, cervical spine, or serious lower back injury.',
      'Avoid during peptic ulcer, hernia, or pregnancy.'
    ],
    drawInstructions: [
      'Draw Start Position (lying flat on back) and Final Position (chest arched upward, crown of head lightly on mat, elbows supporting).',
      'Label Arched Chest, Crown of Head (Light Touch), Supporting Elbows, and Yoga Mat.'
    ],
    diagramLabels: ['Start: Supine Flat', 'Final: Arched Chest', 'Elbows Support Weight', 'Crown on Mat'],
    benefitsByDisease: {
      obesity: [
        'Stretches the throat region (thyroid and parathyroid glands), helping support healthy metabolism.',
        'Stretches the belly and hip flexors while toning the back.',
        'Improves digestion and reduces mild constipation.'
      ],
      asthma: [
        'Expands the chest and rib cage, encouraging deeper, fuller breathing.',
        'Opens the upper airways and eases congestion in the throat and bronchi.',
        'Relieves tension in the intercostal (rib) muscles.'
      ]
    },
    vivaPoints: [
      { q: 'What is the meaning of Matsyasana?', a: 'Fish Pose (Matsya means fish).' },
      { q: 'Which body part should support most of the weight?', a: 'The elbows and forearms — not the crown of the head or neck.' },
      { q: 'How does Matsyasana help asthma?', a: 'It lifts and expands the rib cage so the lungs can take in more air.' },
      { q: 'Which gland in the neck is gently stimulated?', a: 'The thyroid gland (and parathyroid glands).' },
      { q: 'Who must avoid Matsyasana?', a: 'People with neck/back injury, migraine, or uncontrolled blood pressure.' }
    ]
  },
  halasana: {
    id: 'halasana',
    name: 'Halasana',
    englishName: 'Plow Pose',
    diagramKey: 'yoga-halasana',
    aimBase: 'To perform Halasana (Plow Pose) for deep spinal stretching and abdominal stimulation',
    equipment: ['Thick, folded yoga mat for shoulder support', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your back with legs together, straight, and arms beside the body, palms facing down.',
      'Inhale, press your palms into the mat, and lift both straight legs slowly up to a 90° angle.',
      'Exhale and gently lift your hips off the mat, supporting your lower back with your hands.',
      'Continue bringing both straight legs slowly over your head until your toes touch the floor behind you (keep neck strictly straight — never turn head sideways).',
      'Once steady, you may keep hands on your back or rest arms flat on the mat behind you. Hold for 10 to 15 seconds with calm breathing.',
      'Exhale and roll the spine down slowly one vertebra at a time, then lower straight legs gently back to the mat.'
    ],
    safetyAndContraindications: [
      'Strictly avoid in neck injury, cervical spondylitis, slip disc, or high blood pressure.',
      'Avoid during menstruation, pregnancy, hernia, glaucoma, or ear infection.',
      'Never turn your head left or right while in the final posture.'
    ],
    drawInstructions: [
      'Draw Start Position (lying flat on back) and Final Position (hips raised, legs over head, toes touching mat behind head).',
      'Label Toes on Floor, Straight Legs, Shoulders Support, and Arms Flat on Mat.'
    ],
    diagramLabels: ['Start: Supine Flat', 'Final: Legs Over Head', 'Toes Touch Floor', 'Keep Neck Straight'],
    benefitsByDisease: {
      obesity: [
        'Stimulates the thyroid gland and abdominal organs to support healthy metabolism.',
        'Compresses and tones the abdomen while burning stiffness across the back and waist.',
        'Reduces fatigue and promotes better digestion.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Halasana?', a: 'Plow Pose (the body resembles a farmer’s plow).' },
      { q: 'Should you turn your head sideways in Halasana?', a: 'No, never turn the head as it can injure the neck.' },
      { q: 'Name two contraindications of Halasana.', a: 'High blood pressure and neck/cervical spine injury.' },
      { q: 'Which direction do the legs move in Halasana?', a: 'Upward and backward over the head until toes touch the floor.' },
      { q: 'Which organ system gets strong compression in Halasana?', a: 'The digestive system and thyroid region.' }
    ]
  },
  paschimottanasana: {
    id: 'paschimottanasana',
    name: 'Paschimottanasana',
    englishName: 'Seated Forward Bend',
    diagramKey: 'yoga-paschimottanasana',
    aimBase: 'To practice Paschimottanasana to stretch the spine and hamstrings and compress the abdomen',
    equipment: ['Yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Sit on the mat with both legs stretched straight in front, feet together, and toes pointing upward.',
      'Keep your spine tall and hands resting gently on your thighs.',
      'Inhale slowly and raise both arms straight up overhead, lengthening your back.',
      'Exhale and bend forward smoothly from the hips (not just rounding the neck), keeping the back as long as possible.',
      'Reach forward to hold your big toes, ankles, or shins (wherever comfortable without straining) and bring the forehead toward the knees. Hold for 10 to 20 seconds.',
      'Inhale, raise the arms and torso slowly back up, then exhale and lower the arms to the sides.'
    ],
    safetyAndContraindications: [
      'Avoid if suffering from severe slip disc, sciatica, or acute lower back pain.',
      'Avoid during pregnancy, asthma flare-up, diarrhea, or abdominal ulcer.',
      'Do not force the forehead to touch the knees by jerking.'
    ],
    drawInstructions: [
      'Draw Start Position (sitting tall, legs straight) and Final Position (bending forward from hips, hands holding toes/ankles).',
      'Label Bend from Hips, Straight Legs, Hands Holding Toes, and Spine Stretch.'
    ],
    diagramLabels: ['Start: Seated Tall', 'Final: Forward Fold', 'Knees Straight', 'Hands Hold Toes'],
    benefitsByDisease: {
      obesity: [
        'Compresses the abdomen and helps reduce belly and thigh fat with regular practice.',
        'Stimulates digestion, liver, and kidney function.',
        'Reduces laziness and improves overall flexibility.'
      ],
      diabetes: [
        'Gently massages and stimulates the pancreas to support insulin secretion.',
        'Improves blood circulation to abdominal organs.',
        'Calms the mind and lowers stress that can raise blood sugar.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Paschimottanasana?', a: 'Seated Forward Bend.' },
      { q: 'Where should the forward bend begin?', a: 'From the hip joints, not by hunching the neck.' },
      { q: 'When should you exhale during this asana?', a: 'Exhale while bending forward toward the legs.' },
      { q: 'Which lifestyle disease benefits strongly from its pancreatic massage?', a: 'Diabetes (and also Obesity).' },
      { q: 'Who must avoid deep Paschimottanasana?', a: 'People with slip disc, sciatica, hernia, or pregnancy.' }
    ]
  },
  ardha_matsyendrasana: {
    id: 'ardha_matsyendrasana',
    name: 'Ardha Matsyendrasana',
    englishName: 'Half Lord of the Fishes / Half Spinal Twist',
    diagramKey: 'yoga-ardha-matsyendrasana',
    aimBase: 'To practice Ardha Matsyendrasana to twist the spine gently and massage the abdominal organs',
    equipment: ['Yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Sit on the mat with both legs stretched straight ahead and spine upright.',
      'Bend the left leg and place the left heel gently beside the right hip (do not sit directly on the heel).',
      'Bend the right knee and place the right foot flat on the floor outside the left knee.',
      'Inhale to lengthen your spine. Exhale and twist the upper body toward the right side.',
      'Bring the left arm outside the right knee to hold the right ankle or knee, and place the right palm on the floor behind your back for support. Look over the right shoulder for 10 to 15 seconds.',
      'Inhale, unwind slowly back to centre, straighten both legs, and repeat on the opposite side.'
    ],
    safetyAndContraindications: [
      'Avoid during pregnancy and menstruation.',
      'People with recent abdominal, heart, or brain surgery, peptic ulcer, or hernia should avoid it.',
      'Avoid severe twisting in slip disc or acute spinal injury.'
    ],
    drawInstructions: [
      'Draw Start Position (sitting, legs straight) and Final Position (one knee bent across, torso twisted, opposite arm outside knee).',
      'Label Straight Spine, Twist Direction, Support Hand Behind, and Foot Outside Knee.'
    ],
    diagramLabels: ['Start: Seated Straight', 'Final: Seated Twist', 'Arm Outside Knee', 'Support Hand Behind'],
    benefitsByDisease: {
      obesity: [
        'Tones waist, hips, and abdominal muscles through deep twisting.',
        'Stimulates liver and digestive system to support healthy weight control.',
        'Relieves constipation and sluggish digestion.'
      ],
      diabetes: [
        'Squeezes and refreshes the pancreas, helping stimulate insulin secretion.',
        'Improves blood flow to the liver, kidneys, and stomach.',
        'One of the most effective seated twists for diabetes care in CBSE PE.'
      ],
      'back-pain': [
        'Increases side-to-side flexibility of the vertebral column.',
        'Relieves mild stiffness in the middle and lower back.',
        'Opens tight shoulders and hip joints when done gently.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Ardha Matsyendrasana?', a: 'Half Lord of the Fishes Pose (Half Spinal Twist).' },
      { q: 'Why is this pose especially useful for diabetes?', a: 'The seated twist massages the pancreas and stimulates insulin secretion.' },
      { q: 'Should it be practiced on one side or both sides?', a: 'Always practice on both right and left sides equally.' },
      { q: 'Name two contraindications.', a: 'Pregnancy, hernia, peptic ulcer, or recent abdominal surgery.' },
      { q: 'What does “Ardha” mean?', a: 'Ardha means half.' }
    ]
  },
  dhanurasana: {
    id: 'dhanurasana',
    name: 'Dhanurasana',
    englishName: 'Bow Pose',
    diagramKey: 'yoga-dhanurasana',
    aimBase: 'To perform Dhanurasana (Bow Pose) to stretch the chest and abdomen and strengthen the back',
    equipment: ['Cushioned yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your stomach (prone) with feet hip-width apart, chin on the mat, and arms by your sides.',
      'Bend both knees and bring your heels close toward your buttocks.',
      'Reach backward with both hands and hold your ankles firmly (not the toes).',
      'Inhale deeply, kick your legs backward gently into your hands, and lift your chest and thighs off the mat.',
      'Balance on your abdomen so your body curves like a stretched bow. Look slightly forward and hold for 10 to 15 seconds.',
      'Exhale slowly, lower your thighs and chest down, release the ankles, and relax in the prone position.'
    ],
    safetyAndContraindications: [
      'Avoid in high or low blood pressure, hernia, neck injury, or severe lower back pain.',
      'Avoid during pregnancy, migraine, peptic ulcer, or recent abdominal surgery.',
      'Practice only on an empty stomach (at least 3–4 hours after a full meal).'
    ],
    drawInstructions: [
      'Draw Start Position (lying flat on stomach) and Final Position (body arched like a bow, hands holding ankles).',
      'Label Hands Hold Ankles, Chest Lifted, Thighs Lifted, and Balance on Abdomen.'
    ],
    diagramLabels: ['Start: Prone Flat', 'Final: Bow Shape', 'Hands Hold Ankles', 'Chest & Thighs Lifted'],
    benefitsByDisease: {
      obesity: [
        'Tones the abdomen, thighs, hips, and arms while helping reduce belly fat.',
        'Stimulates digestive organs and improves metabolic activity.',
        'Fights fatigue and strengthens the entire posterior chain.'
      ],
      diabetes: [
        'Gently compresses and activates the pancreas and abdominal organs.',
        'Improves blood circulation in the trunk.',
        'Supports healthy blood sugar balance as part of daily yoga.'
      ],
      asthma: [
        'Pulls shoulders backward and opens the chest wall wide.',
        'Expands lung capacity and eases chest tightness.',
        'Improves breathing posture and counters rounded shoulders.'
      ]
    },
    vivaPoints: [
      { q: 'Why is this pose called Dhanurasana?', a: 'Dhanur means bow; the arched body looks like a strung bow.' },
      { q: 'Which part of the leg do the hands hold?', a: 'The ankles (not the toes).' },
      { q: 'Which starting position is used?', a: 'Prone position (lying on the stomach).' },
      { q: 'Name two contraindications of Dhanurasana.', a: 'High blood pressure, hernia, or severe lower back pain.' },
      { q: 'Which postural deformity does Dhanurasana help correct?', a: 'Kyphosis (round upper back) and round shoulders.' }
    ]
  },
  ushtrasana: {
    id: 'ushtrasana',
    name: 'Ushtrasana',
    englishName: 'Camel Pose',
    diagramKey: 'yoga-ushtrasana',
    aimBase: 'To practice Ushtrasana (Camel Pose) to open the chest, stretch the front body, and strengthen the spine',
    equipment: ['Cushioned yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Kneel on the yoga mat with knees and feet hip-width apart and thighs straight upward.',
      'Place both palms on your lower back / hips for support, fingers pointing downward.',
      'Inhale, lift your chest upward, and gently push your hips slightly forward.',
      'Lean backward slowly and place your right palm on the right heel and left palm on the left heel (keep hands on lower back if stiff).',
      'Let the neck tilt back gently only if comfortable (do not drop it harshly). Keep thighs vertical and hold for 10 to 15 seconds.',
      'Inhale, bring hands back to the lower back one by one, lift the torso slowly upright, and sit back to rest in Vajrasana.'
    ],
    safetyAndContraindications: [
      'Avoid in severe high or low blood pressure, migraine, or neck/back injury.',
      'Avoid after recent abdominal surgery, hernia, or if you have painful knee joints.',
      'Keep thighs straight over the knees instead of pushing hips backward.'
    ],
    drawInstructions: [
      'Draw Start Position (kneeling tall, hands on hips) and Final Position (arching back, hands resting on heels).',
      'Label Thighs Vertical, Chest Open, Hands on Heels, and Knees on Mat.'
    ],
    diagramLabels: ['Start: Kneeling Tall', 'Final: Backward Arch', 'Hands on Heels', 'Thighs Vertical'],
    benefitsByDisease: {
      obesity: [
        'Stretches the abdominal muscles, thighs, and hips.',
        'Stimulates digestion and thyroid function, supporting fat reduction.',
        'Reduces stiffness around the midsection.'
      ],
      diabetes: [
        'Stretches the front of the abdomen and stimulates internal organs.',
        'Boosts circulation to the pancreas and digestive tract.',
        'Helps energise the body and reduce fatigue.'
      ],
      asthma: [
        'Opens the chest and rib cage deeply for greater air intake.',
        'Stretches throat and bronchial passages.',
        'Helps counter hunched chest posture in asthma.'
      ],
      'back-pain': [
        'Strengthens back muscles and increases gentle spinal flexibility.',
        'Relieves mild slouching and desk-sitting stiffness.',
        'Note: Keep hands on hips for a milder stretch if back is tender.'
      ],
      arthritis: [
        'Gently mobilises shoulders, hips, and thoracic spine (use padded mat under knees).',
        'Strengthens back and thigh support muscles.',
        'Avoid deep knee load if knee arthritis is active.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Ushtrasana?', a: 'Camel Pose.' },
      { q: 'What is the starting position for Ushtrasana?', a: 'Kneeling upright on the mat with knees hip-width apart.' },
      { q: 'How should beginners modify Ushtrasana?', a: 'Keep hands on the lower back instead of reaching all the way to the heels.' },
      { q: 'How does Ushtrasana help breathing in asthma?', a: 'It lifts and expands the chest and stretches the airways.' },
      { q: 'Which pose is good to rest in right after Ushtrasana?', a: 'Vajrasana or a gentle forward child’s rest pose.' }
    ]
  },
  trikonasana: {
    id: 'trikonasana',
    name: 'Trikonasana',
    englishName: 'Triangle Pose',
    diagramKey: 'yoga-trikonasana',
    aimBase: 'To perform Trikonasana (Triangle Pose) to stretch the sides of the body, spine, and legs',
    equipment: ['Non-slip yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Stand straight on the mat and step your feet wide apart (about 90 to 100 cm / 3 to 3.5 feet).',
      'Turn the right foot outward at 90° and turn the left foot slightly inward.',
      'Inhale and raise both arms sideways to shoulder height, palms facing downward.',
      'Exhale and bend sideways from the right hip (not forward), lowering the right hand toward the right shin, ankle, or mat.',
      'Extend the left arm straight up toward the ceiling so both arms form one vertical line. Look up at the left fingertips if the neck is comfortable. Hold for 10 to 15 seconds.',
      'Inhale to come back upright, turn the feet, and repeat on the left side.'
    ],
    safetyAndContraindications: [
      'Avoid if suffering from severe neck pain (look straight ahead instead of up), low blood pressure, or migraine.',
      'Avoid in diarrhea, acute knee injury, or severe back injury.',
      'Do not twist the chest toward the floor; keep the body in one side plane.'
    ],
    drawInstructions: [
      'Draw Start Position (wide stance, arms at shoulder level) and Final Position (side bend forming triangles with legs and torso).',
      'Label Wide Stance (~1 m), Straight Knees, Lower Hand on Ankle, and Upper Arm Vertical.'
    ],
    diagramLabels: ['Start: Wide Stance', 'Final: Side Bend', 'Arms in One Line', 'Feet ~90–100 cm Apart'],
    benefitsByDisease: {
      obesity: [
        'Tones the waist, hips, thighs, and side abdominal muscles.',
        'Helps reduce side-waist fat (love handles) and strengthens legs.',
        'Improves digestion and stimulates metabolic activity.'
      ]
    },
    vivaPoints: [
      { q: 'What does Trikonasana mean?', a: 'Triangle Pose (Trikona means triangle).' },
      { q: 'How far apart should the feet be placed?', a: 'About 3 to 3.5 feet (90 to 100 cm) apart.' },
      { q: 'Which direction do you bend in Trikonasana?', a: 'Sideways from the hip — not forward.' },
      { q: 'Which spinal deformity can Trikonasana help improve?', a: 'Scoliosis (sideways curve of the spine).' },
      { q: 'Where should you look if you have mild neck pain?', a: 'Look straight ahead or down instead of looking up.' }
    ]
  },
  ardha_chakrasana: {
    id: 'ardha_chakrasana',
    name: 'Ardha Chakrasana',
    englishName: 'Half Wheel Pose',
    diagramKey: 'yoga-ardha-chakrasana',
    aimBase: 'To practice Ardha Chakrasana (Half Wheel Pose) for gentle standing backward bending and chest opening',
    equipment: ['Non-slip yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Stand straight on the mat with feet shoulder-width apart and weight balanced evenly on both feet.',
      'Place both hands firmly on your lower back / waist, fingers pointing downward or inward and elbows close together behind you.',
      'Inhale deeply, lift your chest upward, and keep your knees straight.',
      'Exhale gently and bend backward slowly from the waist, supporting the lower back with your hands and tilting the head slightly back.',
      'Hold the comfortable backward arch for 10 to 15 seconds while breathing smoothly (do not hold your breath).',
      'Inhale and slowly return upright to the standing start position. Release the hands and relax.'
    ],
    safetyAndContraindications: [
      'Avoid in dizziness, vertigo, severe hypertension, or brain/heart ailments.',
      'Avoid in severe slip disc, hernia, peptic ulcer, or pregnancy.',
      'Keep movements slow so you do not lose balance backward.'
    ],
    drawInstructions: [
      'Draw Start Position (standing straight, hands on lower back) and Final Position (gentle backward bend from waist).',
      'Label Hands Support Lower Back, Gentle Backward Arch, Knees Straight, and Feet Flat.'
    ],
    diagramLabels: ['Start: Standing Tall', 'Final: Half-Wheel Arch', 'Hands on Lower Back', 'Knees Straight'],
    benefitsByDisease: {
      obesity: [
        'Stretches the front abdominal wall and helps tone the waist and thighs.',
        'Stimulates digestion and improves daily calorie-burning flexibility.',
        'Boosts blood flow and relieves sluggishness.'
      ],
      hypertension: [
        'Gently opens the chest and lowers shoulder tension when performed softly (avoid in severe uncontrolled BP).',
        'Encourages slow, steady breathing and reduces mild stress.',
        'Improves posture without lying upside down.'
      ],
      'back-pain': [
        'Counters forward hunching from long sitting at desks.',
        'Strengthens the lower back extensors and increases spinal flexibility.',
        'Relieves mild stiffness in the neck, shoulders, and upper back.'
      ],
      arthritis: [
        'Gently moves the spine, shoulders, and hip joints within a safe standing range.',
        'Strengthens back and leg muscles that protect stiff joints.',
        'Improves balance and reduces everyday stiffness.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Ardha Chakrasana?', a: 'Half Wheel Pose.' },
      { q: 'Where are the hands placed in Ardha Chakrasana?', a: 'Supporting the lower back / waist.' },
      { q: 'Should the knees stay straight or bent?', a: 'Keep both knees straight and steady.' },
      { q: 'Who should avoid Ardha Chakrasana?', a: 'People with vertigo, dizziness, hernia, or severe slip disc.' },
      { q: 'How does it help students who sit long hours?', a: 'It opens the chest and counters forward slouching of the back.' }
    ]
  },
  bhujangasana: {
    id: 'bhujangasana',
    name: 'Bhujangasana',
    englishName: 'Cobra Pose',
    diagramKey: 'yoga-bhujangasana',
    aimBase: 'To practice Bhujangasana (Cobra Pose) to gently arch the spine, open the chest, and tone abdominal organs',
    equipment: ['Yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your stomach (prone) with legs straight together, tops of feet flat on the mat, and forehead resting down.',
      'Place both palms flat on the mat directly beside your chest/shoulders, keeping elbows tucked close to your ribs.',
      'Inhale slowly and press gently through your palms to lift the head, shoulders, and chest off the mat up to the navel.',
      'Keep your navel (pelvis) touching the mat and keep a slight soft bend in the elbows with shoulders relaxed away from ears.',
      'Look gently forward or slightly upward (like a raised cobra hood). Hold for 10 to 20 seconds with steady breathing.',
      'Exhale slowly and lower the chest, shoulders, and forehead back down onto the mat.'
    ],
    safetyAndContraindications: [
      'Avoid during pregnancy, hernia, peptic ulcer, or recent abdominal surgery.',
      'Avoid in severe back injury, slip disc, carpal tunnel / wrist injury, or acute high blood pressure.',
      'Do not lock the elbows straight or lift the pelvis off the mat.'
    ],
    drawInstructions: [
      'Draw Start Position (lying flat on stomach, palms by chest) and Final Position (chest lifted like a cobra, navel on mat).',
      'Label Elbows Close to Ribs, Chest Lifted, Navel on Mat, and Legs Together.'
    ],
    diagramLabels: ['Start: Prone Flat', 'Final: Cobra Lift', 'Elbows Close to Body', 'Navel on Mat'],
    benefitsByDisease: {
      diabetes: [
        'Gently stretches and massages the pancreas and abdominal organs.',
        'Improves blood circulation to the digestive tract and supports metabolic balance.',
        'Relieves stress and fatigue linked with diabetes.'
      ],
      asthma: [
        'Expands the chest cavity and strengthens the breathing muscles.',
        'Clears congestion from lungs and airways.',
        'Improves posture to support deeper inhalation.'
      ],
      'back-pain': [
        'Strengthens the spinal muscles and increases gentle back flexibility.',
        'Relieves stiffness in the lower back and shoulders from long sitting.',
        'Note: Lift only slightly (baby cobra) if back is sensitive.'
      ],
      arthritis: [
        'Gently mobilises the spine and shoulder joints with light, controlled effort.',
        'Strengthens back and arm muscles supporting the upper body.',
        'Reduces stiffness in the back and chest.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Bhujangasana?', a: 'Cobra Pose (Bhujanga means snake/cobra).' },
      { q: 'Up to which part of the body do you lift?', a: 'Up to the navel; the lower abdomen and pelvis stay on the mat.' },
      { q: 'When do you inhale in Bhujangasana?', a: 'Inhale while lifting the head and chest upward.' },
      { q: 'Name two diseases where Bhujangasana is prescribed.', a: 'Diabetes and Asthma (also Back Pain and Arthritis).' },
      { q: 'Name two contraindications of Bhujangasana.', a: 'Hernia, peptic ulcer, pregnancy, or recent abdominal surgery.' }
    ]
  },
  mandukasana: {
    id: 'mandukasana',
    name: 'Mandukasana',
    englishName: 'Frog Pose',
    diagramKey: 'yoga-mandukasana',
    aimBase: 'To practice Mandukasana (Frog Pose) to apply gentle pressure on the abdomen and stimulate pancreatic function',
    equipment: ['Cushioned yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Sit comfortably in Vajrasana (kneeling with hips resting on heels) and keep your spine straight.',
      'Close both hands into soft fists with the thumbs tucked inside the fingers.',
      'Place both fists gently on either side of the navel against the abdomen, knuckles facing inward.',
      'Inhale deeply. While exhaling, bend forward slowly from the hips, pressing the fists lightly into the belly.',
      'Bring your chest close toward your thighs and keep looking gently forward (do not drop the head down sharply). Hold for 10 to 20 seconds with steady breathing.',
      'Inhale, slowly rise back up to Vajrasana, release the fists, and relax.'
    ],
    safetyAndContraindications: [
      'Avoid during pregnancy, severe knee pain, ankle injury, or recent abdominal surgery.',
      'Avoid in peptic ulcer, hernia, high blood pressure, or severe back pain.',
      'Practice only on an empty stomach (or 3–4 hours after meals).'
    ],
    drawInstructions: [
      'Draw Start Position (sitting in Vajrasana, fists beside navel) and Final Position (folded forward over thighs, head looking ahead).',
      'Label Fists Beside Navel, Forward Fold, Look Straight Ahead, and Seated on Heels.'
    ],
    diagramLabels: ['Start: Vajrasana + Fists', 'Final: Forward Fold', 'Fists at Navel', 'Look Ahead'],
    benefitsByDisease: {
      diabetes: [
        'Applies direct, gentle pressure on the pancreas to support natural insulin release.',
        'Stimulates abdominal blood circulation and helps lower stress.',
        'Improves digestion and tones the stomach region.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Mandukasana?', a: 'Frog Pose (Manduka means frog).' },
      { q: 'From which base pose is Mandukasana performed?', a: 'Vajrasana (Diamond Pose).' },
      { q: 'Where are the fists placed?', a: 'On either side of the navel with thumbs tucked inside.' },
      { q: 'Why is Mandukasana famous for diabetes?', a: 'Gentle fist pressure stimulates the pancreas to secrete insulin.' },
      { q: 'Who should avoid Mandukasana?', a: 'People with severe knee pain, hernia, ulcer, or pregnancy.' }
    ]
  },
  gomukhasana: {
    id: 'gomukhasana',
    name: 'Gomukhasana',
    englishName: 'Cow Face Pose',
    diagramKey: 'yoga-gomukhasana',
    aimBase: 'To practice Gomukhasana (Cow Face Pose) to open the chest, shoulders, and hips with upright posture',
    equipment: ['Yoga mat', 'Optional strap/towel if fingers cannot clasp behind the back'],
    procedure: [
      'Start Position: Sit on the mat with both legs stretched straight ahead and spine upright.',
      'Bend the left knee and slide the left foot under the right thigh so the heel sits near the right hip.',
      'Bend the right knee and stack it gently on top of the left knee, placing the right foot beside the left hip.',
      'Inhale, raise the right arm straight up, bend the elbow, and reach the right hand down between the shoulder blades.',
      'Bring the left arm behind your lower back, bend the elbow, and reach upward to clasp the right fingers behind your back (or hold a towel). Sit tall and hold for 10 to 20 seconds.',
      'Exhale, release hands and legs gently, and repeat switching the top leg and top arm.'
    ],
    safetyAndContraindications: [
      'Avoid if suffering from severe shoulder, rotator cuff, neck, or knee injury.',
      'Avoid forcing the fingers together — use a cloth strap if shoulders are tight.',
      'Skip if you have bleeding piles or severe thigh/hip injury.'
    ],
    drawInstructions: [
      'Draw Start Position (sitting tall, legs straight) and Final Position (knees stacked, one arm overhead and one behind back clasping fingers).',
      'Label Clasp Behind Back, Open Chest, Stacked Knees, and Upright Spine.'
    ],
    diagramLabels: ['Start: Seated Straight', 'Final: Stacked Knees', 'Hands Clasped Behind', 'Open Chest'],
    benefitsByDisease: {
      diabetes: [
        'Stimulates kidneys and abdominal organs while supporting good seated posture.',
        'Reduces stress and calms the nervous system.',
        'Encourages regular steady breathing and gentle metabolic support.'
      ],
      asthma: [
        'Expands the chest and stretches the rib muscles, boosting lung vital capacity.',
        'Opens tight shoulders so breathing feels easier and deeper.',
        'Helpful for students who slouch during wheezing.'
      ],
      hypertension: [
        'Relieves tension held in the shoulders, neck, and upper back.',
        'Promotes slow, calm breathing that helps relax blood vessels.',
        'Reduces daily mental anxiety and fatigue.'
      ],
      'back-pain': [
        'Strengthens upper and middle back muscles and straightens the spine.',
        'Releases stiffness in shoulders, neck, and lower back.',
        'Corrects round shoulders and poor desk posture.'
      ],
      arthritis: [
        'Improves range of motion in shoulder, elbow, hip, and knee joints (use gentle version if knees hurt).',
        'Relieves shoulder stiffness and frozen-shoulder tightness.',
        'Note: Sit in Sukhasana or on a chair and do only the arm clasp if knees are painful.'
      ]
    },
    vivaPoints: [
      { q: 'What does Gomukhasana mean?', a: 'Cow Face Pose (stacked knees and feet look like a cow’s face).' },
      { q: 'What can a student hold if fingers do not touch behind the back?', a: 'A yoga strap, belt, or folded towel.' },
      { q: 'How does Gomukhasana help asthma?', a: 'It widens the chest and stretches rib muscles for fuller breathing.' },
      { q: 'Which joints get the strongest stretch in Gomukhasana?', a: 'Shoulders, hips, and knees.' },
      { q: 'Name one contraindication.', a: 'Severe shoulder injury or painful knee injury.' }
    ]
  },
  shalabhasana: {
    id: 'shalabhasana',
    name: 'Shalabhasana',
    englishName: 'Locust Pose',
    diagramKey: 'yoga-shalabhasana',
    aimBase: 'To perform Shalabhasana (Locust Pose) to strengthen the lower back, glutes, and abdominal organs',
    equipment: ['Yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your stomach (prone) with legs straight together and chin resting gently on the mat.',
      'Place both arms straight beside your body or tuck palms lightly underneath your thighs for support.',
      'Inhale deeply and tighten your lower back and buttock muscles.',
      'Keeping both knees straight, slowly lift both legs upward off the mat as high as comfortable (beginners may lift one leg at a time).',
      'Keep your chin, shoulders, and chest resting comfortably on the mat. Hold for 5 to 15 seconds while breathing softly.',
      'Exhale and lower both legs slowly back down to the mat. Rest your head to one side.'
    ],
    safetyAndContraindications: [
      'Avoid during pregnancy, severe slip disc, hernia, or peptic ulcer.',
      'Avoid in high blood pressure, heart conditions, or recent abdominal surgery.',
      'Do not bend the knees or jerk the legs upward.'
    ],
    drawInstructions: [
      'Draw Start Position (lying flat on stomach) and Final Position (straight legs raised upward, hands under thighs, chin on mat).',
      'Label Straight Raised Legs, Hands Under Thighs, Chin on Mat, and Yoga Mat.'
    ],
    diagramLabels: ['Start: Prone Flat', 'Final: Legs Lifted', 'Knees Straight', 'Hands Under Thighs'],
    benefitsByDisease: {
      diabetes: [
        'Tones abdominal muscles and gently massages the pancreas, liver, and intestines.',
        'Improves digestion and lowers abdominal sluggishness.',
        'Boosts blood circulation across the lower trunk.'
      ],
      'back-pain': [
        'Directly strengthens the lower back (lumbar) and spinal support muscles.',
        'Relieves mild chronic backache and sciatica discomfort.',
        'Improves posture and spinal stability.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Shalabhasana?', a: 'Locust Pose (Shalabha means locust).' },
      { q: 'Should knees be straight or bent while lifting the legs?', a: 'Straight (do not bend the knees).' },
      { q: 'Which easy step can beginners try first?', a: 'Lift one leg at a time (Ardha Shalabhasana).' },
      { q: 'Which back muscles are strengthened most?', a: 'The lower back (lumbar) muscles and glutes.' },
      { q: 'Name two contraindications.', a: 'High blood pressure, hernia, pregnancy, or peptic ulcer.' }
    ]
  },
  vajrasana: {
    id: 'vajrasana',
    name: 'Vajrasana',
    englishName: 'Diamond / Thunderbolt Pose',
    diagramKey: 'yoga-vajrasana',
    aimBase: 'To practice Vajrasana (Diamond Pose) for calm seated posture, steady breathing, and improved digestion',
    equipment: ['Cushioned yoga mat (or folded blanket under ankles if stiff)', 'Comfortable clothing'],
    procedure: [
      'Start Position: Kneel on the yoga mat with knees close together, big toes touching behind you, and heels slightly apart.',
      'Exhale and slowly sit back so your buttocks rest comfortably in the hollow between your heels.',
      'Keep your back, neck, and head completely straight and relaxed (do not slouch).',
      'Place both palms gently facing downward on your thighs or knees, elbows relaxed.',
      'Close your eyes softly and breathe slowly and deeply in and out through the nose. Hold for 2 to 5 minutes (or as comfortable).',
      'To release, lean slightly forward, lift the hips, and gently stretch your legs straight in front.'
    ],
    safetyAndContraindications: [
      'Avoid if suffering from severe knee pain, recent knee surgery, or ankle injury.',
      'Place a soft folded towel under the ankles or shins if you feel pressure.',
      'People with severe lower-spinal nerve pain or intestinal ulcer should check with a doctor.'
    ],
    drawInstructions: [
      'Draw Start Position (kneeling upright) and Final Position (side view: sitting on heels, spine straight, palms on knees).',
      'Label Straight Spine, Palms on Knees, Hips on Heels, and Folded Mat.'
    ],
    diagramLabels: ['Start: Kneeling', 'Final: Seated on Heels', 'Spine Straight', 'Palms on Thighs'],
    benefitsByDisease: {
      hypertension: [
        'Calms the mind, slows rapid thoughts, and reduces emotional stress.',
        'Supports slow, deep breathing that helps steady blood pressure.',
        'Improves posture and creates a peaceful base for pranayama.'
      ],
      arthritis: [
        'Strengthens pelvic and lower leg muscles and keeps ankle joints gently flexible (only when knees are pain-free).',
        'Supports upright spine alignment without straining the back.',
        'Note: Skip if knee arthritis causes sharp pain while bending.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Vajrasana?', a: 'Diamond Pose or Thunderbolt Pose.' },
      { q: 'Which is the only asana safe to practice right after a meal?', a: 'Vajrasana (it aids digestion).' },
      { q: 'Where should the big toes be in Vajrasana?', a: 'Touching each other behind you with heels slightly apart.' },
      { q: 'Who should avoid Vajrasana?', a: 'People with severe knee pain or recent knee/ankle injury.' },
      { q: 'How does Vajrasana help hypertension?', a: 'It calms the nervous system and supports slow, steady breathing.' }
    ]
  },
  sukhasana: {
    id: 'sukhasana',
    name: 'Sukhasana',
    englishName: 'Easy Pose',
    diagramKey: 'yoga-sukhasana',
    aimBase: 'To sit calmly in Sukhasana (Easy Pose) with an upright spine for relaxed, deep breathing',
    equipment: ['Yoga mat', 'Optional folded cushion under hips', 'Comfortable clothing'],
    procedure: [
      'Start Position: Sit on the yoga mat with both legs stretched straight in front.',
      'Bend your right knee and tuck the right foot comfortably under the left thigh.',
      'Bend your left knee and tuck the left foot comfortably under the right shin or thigh (simple cross-legged seat).',
      'Keep your spine, neck, and head upright and relaxed, with shoulders dropped away from the ears.',
      'Rest both palms gently on your knees (palms down or upward in Gyan Mudra).',
      'Close your eyes softly and take slow, deep, even breaths for 1 to 3 minutes. Slowly stretch the legs out to release.'
    ],
    safetyAndContraindications: [
      'Avoid if suffering from severe knee injury, recent hip surgery, or acute sciatica.',
      'Sit on a folded cushion if knees rise very high or the lower back rounds.',
      'Switch which leg is in front from time to time for balanced flexibility.'
    ],
    drawInstructions: [
      'Draw Start Position (sitting, legs straight) and Final Position (front view: cross-legged seat, straight spine, hands resting on knees).',
      'Label Straight Spine, Relaxed Shoulders, Hands on Knees, and Crossed Legs.'
    ],
    diagramLabels: ['Start: Legs Straight', 'Final: Cross-Legged', 'Spine Upright', 'Palms on Knees'],
    benefitsByDisease: {
      asthma: [
        'Opens the chest and keeps the breathing passage straight and unobstructed.',
        'Calms anxiety and stress, which often trigger asthma tightness.',
        'Encourages slow, deep diaphragmatic breathing.'
      ]
    },
    vivaPoints: [
      { q: 'What does “Sukha” mean in Sukhasana?', a: 'Sukha means ease, comfort, or happiness — Easy Pose.' },
      { q: 'How should the spine be held in Sukhasana?', a: 'Straight, upright, and relaxed without slouching.' },
      { q: 'How does Sukhasana help asthma?', a: 'It calms stress and supports deep, steady belly breathing.' },
      { q: 'Who should modify or avoid Sukhasana?', a: 'People with severe knee or hip injury or acute sciatica.' },
      { q: 'What prop helps if the hips feel tight?', a: 'A folded blanket or small cushion under the hips.' }
    ]
  },
  chakrasana: {
    id: 'chakrasana',
    name: 'Chakrasana',
    englishName: 'Wheel Pose',
    diagramKey: 'yoga-chakrasana',
    aimBase: 'To perform Chakrasana (Wheel Pose) to arch the spine deeply and fully expand the chest and lungs',
    equipment: ['Non-slip yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your back with knees bent, feet flat and hip-width apart, heels pulled close to the buttocks.',
      'Bend your elbows and place both palms flat on the mat beside your ears, fingers pointing toward your shoulders.',
      'Inhale deeply, press firmly into both feet and both palms, and lift your hips and lower back off the mat.',
      'Continue pushing through the hands to raise your shoulders and head off the mat, forming a smooth wheel-like arch.',
      'Keep your head relaxed between your arms and breathe steadily. Hold for 5 to 15 seconds.',
      'Exhale, bend the elbows and knees slowly, tuck the chin, and lower the back of the head, shoulders, and hips gently to the mat.'
    ],
    safetyAndContraindications: [
      'Avoid in high or low blood pressure, heart disease, hernia, or severe back/spinal injury.',
      'Avoid in wrist pain, headache, migraine, diarrhea, vertigo, or pregnancy.',
      'Always warm up the shoulders, wrists, and spine before trying Chakrasana.'
    ],
    drawInstructions: [
      'Draw Start Position (lying on back, knees bent, palms beside ears) and Final Position (full arched wheel on palms and feet).',
      'Label Full Spinal Arch, Expanded Chest, Palms Flat, and Feet Flat.'
    ],
    diagramLabels: ['Start: Supine Bent Knees', 'Final: Wheel Arch', 'Palms Beside Ears', 'Feet Flat on Mat'],
    benefitsByDisease: {
      asthma: [
        'Creates maximum chest and rib-cage expansion so the lungs receive more oxygen.',
        'Strengthens the diaphragm, chest, and intercostal breathing muscles.',
        'Reduces stiffness across the upper back and shoulders.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Chakrasana?', a: 'Wheel Pose (Chakra means wheel).' },
      { q: 'Which direction do the fingers point when placing palms beside the ears?', a: 'Toward the shoulders.' },
      { q: 'How does Chakrasana benefit asthma?', a: 'It opens the chest wide and increases lung oxygen intake.' },
      { q: 'Name two contraindications of Chakrasana.', a: 'High blood pressure and wrist/back injury (or hernia/pregnancy).' },
      { q: 'How should you come down from Chakrasana?', a: 'Slowly bend elbows, tuck chin, and lower shoulders then hips safely.' }
    ]
  },
  uttanpadasana: {
    id: 'uttanpadasana',
    name: 'Uttanpadasana',
    englishName: 'Raised Leg Pose',
    diagramKey: 'yoga-uttanpadasana',
    aimBase: 'To practice Uttanpadasana (Raised Leg Pose) to tone the abdomen and improve leg and core blood circulation',
    equipment: ['Yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your back (supine) with legs straight together and arms resting beside the body, palms facing down.',
      'Keep your lower back pressed gently toward the mat and relax the shoulders.',
      'Inhale slowly and raise both straight legs together to an angle of about 30° to 45° above the floor (beginners may raise one leg at a time).',
      'Keep the knees straight and head, shoulders, and arms resting flat on the mat.',
      'Hold for 5 to 15 seconds with calm, natural breathing (do not hold your breath).',
      'Exhale and lower both straight legs slowly back down to the mat without dropping them. Relax in Shavasana.'
    ],
    safetyAndContraindications: [
      'Avoid raising both legs together if you have severe lower back pain or slip disc (raise one leg at a time instead).',
      'Avoid in severe uncontrolled hypertension, hernia, pregnancy, or recent abdominal surgery.',
      'Never hold your breath while holding the legs up.'
    ],
    drawInstructions: [
      'Draw Start Position (lying flat on back) and Final Position (straight legs raised at 30°–45° angle).',
      'Label 30°–45° Angle, Knees Straight, Head & Back Flat, and Palms Down.'
    ],
    diagramLabels: ['Start: Supine Flat', 'Final: Legs at 30°–45°', 'Head & Arms Flat', 'Angle Line'],
    benefitsByDisease: {
      hypertension: [
        'Improves steady venous blood flow from the legs back toward the heart.',
        'Builds calm breath control and strengthens the core without heavy strain (do one-leg version for mild BP).',
        'Relieves tiredness and heaviness in the legs.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Uttanpadasana?', a: 'Raised Leg Pose.' },
      { q: 'At what angle are the legs normally raised?', a: 'Around 30 to 45 degrees above the floor.' },
      { q: 'What is the safer option for beginners or mild back pain?', a: 'Raise one leg at a time instead of both together.' },
      { q: 'Should you hold your breath in this pose?', a: 'No, keep breathing smoothly and evenly.' },
      { q: 'Name two contraindications.', a: 'Severe lower back pain, hernia, or pregnancy.' }
    ]
  },
  ardha_halasana: {
    id: 'ardha_halasana',
    name: 'Ardha Halasana',
    englishName: 'Half Plow Pose',
    diagramKey: 'yoga-ardha-halasana',
    aimBase: 'To perform Ardha Halasana (Half Plow Pose) by lifting straight legs to 90° for circulation and core strength',
    equipment: ['Yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your back with legs straight together and arms by your sides, palms facing down.',
      'Inhale smoothly and raise both straight legs upward together until they reach a 90° angle (perpendicular to the floor).',
      'Keep the buttocks, lower back, shoulders, arms, and head resting comfortably flat on the mat.',
      'Keep knees straight and toes gently relaxed or pointed toward the ceiling.',
      'Hold for 10 to 20 seconds while taking slow, steady breaths.',
      'Exhale and lower the legs slowly and gently back down to the mat.'
    ],
    safetyAndContraindications: [
      'Avoid lifting both legs in severe lower back pain, slip disc, or sciatica.',
      'Avoid in hernia, pregnancy, recent abdominal surgery, or uncontrolled high blood pressure.',
      'Lower the legs slowly with control instead of letting them drop.'
    ],
    drawInstructions: [
      'Draw Start Position (lying flat) and Final Position (L-shape: legs vertical at 90°, torso flat on mat).',
      'Label 90° Angle, Legs Vertical, Back Flat on Mat, and Palms Down.'
    ],
    diagramLabels: ['Start: Supine Flat', 'Final: Legs at 90°', '90° Right Angle', 'Hips & Back Flat'],
    benefitsByDisease: {
      hypertension: [
        'Assists gentle return of blood from the legs to the heart without compressing the neck.',
        'Calms tired legs and reduces mild stress when practiced with slow breathing.',
        'Tones abdominal muscles and supports healthy digestion.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Ardha Halasana?', a: 'Half Plow Pose.' },
      { q: 'What angle do the legs make with the floor?', a: '90 degrees (straight upright).' },
      { q: 'How is it different from full Halasana?', a: 'Hips stay on the mat and legs stop at 90° instead of going over the head.' },
      { q: 'Who should avoid Ardha Halasana?', a: 'People with severe back injury, hernia, or pregnancy.' },
      { q: 'Does the head lift off the mat?', a: 'No, the head and shoulders stay relaxed on the mat.' }
    ]
  },
  shavasana: {
    id: 'shavasana',
    name: 'Shavasana',
    englishName: 'Corpse Pose',
    diagramKey: 'yoga-shavasana',
    aimBase: 'To practice Shavasana (Corpse Pose) for complete physical stillness, mental relaxation, and stress relief',
    equipment: ['Yoga mat', 'Quiet, calm room', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your back in the centre of the yoga mat.',
      'Separate your feet slightly (about 30 to 45 cm apart) and let your toes fall naturally outward.',
      'Place your arms a short distance away from your body with palms facing upward and fingers gently curled.',
      'Keep your head centred, close your eyes softly, and unclench your jaw and forehead.',
      'Focus on slow, gentle natural breathing. Consciously relax every body part from toes to legs, belly, chest, arms, shoulders, neck, and face. Stay still for 3 to 5 minutes.',
      'To end, gently wiggle fingers and toes, roll slowly onto your right side, pause for a few seconds, and sit up calmly.'
    ],
    safetyAndContraindications: [
      'Safe for almost everyone; no major contraindications.',
      'If you have lower back discomfort, place a small folded cushion under your knees.',
      'Never jump up suddenly after Shavasana — always roll to one side first.'
    ],
    drawInstructions: [
      'Draw a top-or-side view of a person lying completely flat and relaxed on a mat.',
      'Label Eyes Closed, Head Centred, Arms Slightly Away (Palms Up), and Feet Slightly Apart (30–45 cm).'
    ],
    diagramLabels: ['Start & Final: Flat Relaxed', 'Palms Facing Up', 'Feet 30–45 cm Apart', 'Slow Deep Breathing'],
    benefitsByDisease: {
      hypertension: [
        'Deeply calms the nervous system and helps lower stress-related high blood pressure.',
        'Slows the heart rate and reduces headache, anxiety, and insomnia.',
        'Restores energy and leaves the mind peaceful.'
      ],
      'back-pain': [
        'Allows tense spinal and lower-back muscles to release completely.',
        'Reduces fatigue and soreness after standing, sitting, or active yoga.',
        'Placing a soft cushion under knees eases lower-back arch.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Shavasana?', a: 'Corpse Pose (Shava means still body/corpse).' },
      { q: 'Which direction should the palms face?', a: 'Upward toward the ceiling.' },
      { q: 'How should you get up from Shavasana?', a: 'First wiggle fingers and toes, roll gently to one side, then sit up slowly.' },
      { q: 'Why is Shavasana best for hypertension?', a: 'It removes stress, slows breathing and heart rate, and relaxes blood vessels.' },
      { q: 'When is Shavasana normally done in a yoga session?', a: 'At the end of the session (and briefly between strenuous poses) for relaxation.' }
    ]
  },
  vakrasana: {
    id: 'vakrasana',
    name: 'Vakrasana',
    englishName: 'Twisted Pose (Simplified Half Spinal Twist)',
    diagramKey: 'yoga-vakrasana',
    aimBase: 'To practice Vakrasana (Twisted Pose) for gentle spinal rotation and relief from back and joint stiffness',
    equipment: ['Yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Sit straight on the mat with both legs stretched out in front and palms resting beside the hips.',
      'Bend your right knee and place the right foot flat on the mat beside the left knee (keep the left leg straight).',
      'Place the right palm flat on the floor behind your back for support, keeping the spine tall.',
      'Inhale, raise the left arm, then exhale and bring it around the outside of the bent right knee to hold the right ankle or rest beside the foot.',
      'Twist your waist and shoulders gently to the right and look calmly over the right shoulder. Hold for 10 to 15 seconds.',
      'Inhale, return gently to the centre, straighten the right leg, and repeat on the left side.'
    ],
    safetyAndContraindications: [
      'Avoid after recent abdominal or spinal surgery, or in severe hernia and peptic ulcer.',
      'Avoid during pregnancy and severe slip disc.',
      'Do not twist with force or hunch the back.'
    ],
    drawInstructions: [
      'Draw Start Position (sitting, both legs straight) and Final Position (one leg straight, one knee bent, torso twisted gently).',
      'Label Straight Extended Leg, Bent Knee, Support Hand Behind, and Gentle Spine Twist.'
    ],
    diagramLabels: ['Start: Seated Straight', 'Final: Gentle Twist', 'One Leg Straight', 'Look Over Shoulder'],
    benefitsByDisease: {
      asthma: [
        'Opens the chest gently and helps free stiff upper-back and rib muscles.',
        'Encourages calm, controlled breathing.',
        'Easier alternative to deeper spinal twists.'
      ],
      'back-pain': [
        'Improves flexibility of the spine and eases mild lower and middle back stiffness.',
        'Relieves tension built up from long sitting or studying.',
        'Strengthens back and neck muscles safely.'
      ],
      arthritis: [
        'Gently mobilises spinal, shoulder, and hip joints without heavy weight-bearing.',
        'Keeps the straight leg relaxed for people who find full Ardha Matsyendrasana hard on the knees.',
        'Improves circulation around stiff back and waist joints.'
      ]
    },
    vivaPoints: [
      { q: 'What does “Vakra” mean?', a: 'Vakra means twisted or curved.' },
      { q: 'How is Vakrasana easier than Ardha Matsyendrasana?', a: 'The bottom leg stays straight instead of folding underneath the hip.' },
      { q: 'Should Vakrasana be done on both sides?', a: 'Yes, always repeat equally on both right and left sides.' },
      { q: 'When do you exhale in Vakrasana?', a: 'Exhale while twisting the trunk to the side.' },
      { q: 'Name two contraindications.', a: 'Recent abdominal surgery, hernia, ulcer, or severe slip disc.' }
    ]
  },
  makarasana: {
    id: 'makarasana',
    name: 'Makarasana',
    englishName: 'Crocodile Pose',
    diagramKey: 'yoga-makarasana',
    aimBase: 'To practice Makarasana (Crocodile Pose) for gentle prone relaxation of the spine, back, and joints',
    equipment: ['Yoga mat', 'Comfortable clothing'],
    procedure: [
      'Start Position: Lie flat on your stomach (prone) on the yoga mat.',
      'Spread your legs comfortably apart with heels facing inward and toes pointing outward.',
      'Fold both arms in front of you and rest one hand gently on top of the other (or rest chin in cupped palms with elbows forward).',
      'Place your forehead or one cheek calmly on your folded hands and keep your neck relaxed.',
      'Close your eyes and breathe slowly and deeply into your abdomen. Feel the belly press softly into the mat on each inhale. Hold for 2 to 5 minutes.',
      'To finish, slowly bring the legs together, place palms beside the chest, and push gently up to sitting.'
    ],
    safetyAndContraindications: [
      'Avoid during pregnancy or if you have severe obesity causing discomfort lying on the stomach.',
      'Keep head resting flat on folded hands (do not lift chin high) if you have neck pain.',
      'Avoid in serious heart condition if lying prone feels uncomfortable.'
    ],
    drawInstructions: [
      'Draw a relaxed person lying on the stomach with arms folded under the forehead and feet wide apart.',
      'Label Forehead on Folded Hands, Relaxed Spine, Heels Inward, and Toes Outward.'
    ],
    diagramLabels: ['Prone Relaxation', 'Head on Folded Hands', 'Spine Relaxed', 'Heels In, Toes Out'],
    benefitsByDisease: {
      hypertension: [
        'Relaxes the whole nervous system and promotes slow, steady belly breathing.',
        'Reduces stress, tension, and tiredness.',
        'Calms rapid breathing safely.'
      ],
      'back-pain': [
        'One of the best restorative poses for relieving lower back pain and slip-disc tension.',
        'Relaxes tight shoulders, neck, and lumbar spine muscles.',
        'Gives gentle natural support to the lower back arch.'
      ],
      arthritis: [
        'Rests all weight-bearing joints (knees, hips, ankles, and spine) with zero impact.',
        'Relieves joint fatigue, muscle tightness, and discomfort.',
        'Encourages calm breathing that helps manage everyday stiffness.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Makarasana?', a: 'Crocodile Pose (Makara means crocodile).' },
      { q: 'Which direction do the toes and heels point?', a: 'Heels face inward and toes point outward.' },
      { q: 'How does Makarasana differ from Shavasana?', a: 'Makarasana is done lying on the stomach (prone); Shavasana is done lying on the back (supine).' },
      { q: 'Who benefits most from Makarasana?', a: 'People with lower back pain, joint fatigue, or stress.' },
      { q: 'Where should the forehead rest if the neck is stiff?', a: 'Flat and relaxed on top of the folded hands.' }
    ]
  },
  anulom_vilom: {
    id: 'anulom_vilom',
    name: 'Anulom Vilom Pranayama',
    englishName: 'Alternate Nostril Breathing',
    diagramKey: 'yoga-anulom-vilom',
    aimBase: 'To practice Anulom Vilom (Alternate Nostril Breathing) to balance breathing, calm the mind, and support lung health',
    equipment: ['Yoga mat or chair', 'Quiet, clean, well-ventilated space'],
    procedure: [
      'Start Position: Sit upright in Sukhasana, Vajrasana, or on a straight chair with spine tall and left palm resting on the left knee.',
      'Raise your right hand gently to your nose. Fold index and middle fingers (or rest them lightly between the eyebrows).',
      'Close the right nostril softly with your right thumb and inhale slowly, silently, and deeply through the left nostril (about 4 seconds).',
      'Close the left nostril softly with your ring finger, release the thumb, and exhale smoothly and fully through the right nostril (about 6 seconds).',
      'Now inhale slowly through the right nostril, close it with the thumb, and exhale smoothly through the left nostril. This completes 1 full round.',
      'Continue calmly for 5 to 10 minutes without forcing the breath or making noise.'
    ],
    safetyAndContraindications: [
      'Safe for almost all ages when done slowly without breath-holding.',
      'Do not hold the breath if you have high blood pressure, heart disease, or pregnancy.',
      'Practice in fresh air; stop if you feel dizzy or light-headed.'
    ],
    drawInstructions: [
      'Draw a seated person with spine straight and right hand at the nose.',
      'Draw two gentle curved arrows showing Inhale Left → Exhale Right → Inhale Right → Exhale Left.',
      'Label Thumb (Right Nostril), Ring Finger (Left Nostril), and Straight Spine.'
    ],
    diagramLabels: ['Seated Upright', 'Inhale Left Nostril', 'Exhale Right Nostril', 'Slow Silent Breath'],
    benefitsByDisease: {
      asthma: [
        'Clears and balances nasal passages and improves lung oxygen efficiency.',
        'Reduces breathing anxiety and strengthens respiratory rhythm.',
        'Safe, gentle daily breathing practice for asthma care.'
      ],
      hypertension: [
        'Calms the sympathetic nervous system and helps lower stress-driven blood pressure.',
        'Slows the heart rate and reduces mental tension and anxiety.',
        'Improves sleep quality and focus.'
      ],
      arthritis: [
        'Lowers stress and improves oxygen supply to resting tissues and joints.',
        'Helps calm discomfort during joint stiffness.',
        'Can be performed easily seated on a chair with zero joint strain.'
      ]
    },
    vivaPoints: [
      { q: 'What is the English name of Anulom Vilom?', a: 'Alternate Nostril Breathing.' },
      { q: 'Which nostril do you start inhaling from?', a: 'The left nostril.' },
      { q: 'Should students with high BP hold their breath?', a: 'No, breathe slowly and smoothly without holding the breath.' },
      { q: 'Which hand is normally used to close the nostrils?', a: 'The right hand (thumb for right nostril, ring finger for left).' },
      { q: 'What makes 1 complete round of Anulom Vilom?', a: 'Inhale left, exhale right, inhale right, exhale left.' }
    ]
  },
  kapalbhati: {
    id: 'kapalbhati',
    name: 'Kapalbhati',
    englishName: 'Frontal Brain Cleansing Breath',
    diagramKey: 'yoga-kapalbhati',
    aimBase: 'To practice Kapalbhati with active gentle exhalations and passive inhalations to energise breathing and abdominal organs',
    equipment: ['Yoga mat', 'Clean, airy room'],
    procedure: [
      'Start Position: Sit upright in Sukhasana or Vajrasana with spine straight, shoulders relaxed, and palms resting on knees.',
      'Take one normal, comfortable breath in through the nose.',
      'Exhale briskly through both nostrils while pulling the lower abdomen gently inward toward the spine.',
      'Let the inhalation happen naturally and passively as your belly relaxes outward (do not pull air in forcefully).',
      'Keep the face, jaw, and shoulders completely relaxed. Perform 20 to 30 steady strokes (about 1 stroke per second) for 1 round.',
      'Rest with normal slow breathing for 20–30 seconds. Practice 2 to 3 gentle rounds.'
    ],
    safetyAndContraindications: [
      'Strictly avoid in high blood pressure, heart disease, hernia, epilepsy, stroke, or pregnancy.',
      'Avoid during menstruation, gastric ulcer, slip disc, or active severe asthma attack.',
      'Practice only on an empty stomach (at least 4 hours after eating).'
    ],
    drawInstructions: [
      'Draw a seated person with spine upright and add arrows at the nose (short active exhale) and abdomen (belly pulls in on exhale).',
      'Label Straight Spine, Active Exhale, Passive Inhale, and Belly Pulls In.'
    ],
    diagramLabels: ['Seated Upright', 'Active Exhale (Nose)', 'Belly Inward', 'Passive Inhale'],
    benefitsByDisease: {
      diabetes: [
        'Rhythmically massages the pancreas and abdominal organs through gentle belly strokes.',
        'Stimulates metabolism and digestion.',
        'Reduces fatigue and sharpens mental focus.'
      ],
      asthma: [
        'Helps clear stale air from the lungs and strengthens the diaphragm (only when NOT having an active attack).',
        'Improves nasal passage cleanliness and lung endurance.',
        'Keep strokes gentle and stop immediately if breathless.'
      ]
    },
    vivaPoints: [
      { q: 'What is active and what is passive in Kapalbhati?', a: 'Exhalation is active (with gentle belly pull-in) and inhalation is passive.' },
      { q: 'What does Kapalbhati literally mean?', a: 'Kapal means forehead/skull and Bhati means shining or cleansing.' },
      { q: 'Should Kapalbhati be done after eating?', a: 'No, always on an empty stomach.' },
      { q: 'Who must strictly avoid Kapalbhati?', a: 'People with high blood pressure, heart disease, hernia, or pregnancy.' },
      { q: 'Should the shoulders bounce during Kapalbhati?', a: 'No, only the abdomen moves gently; shoulders and face stay relaxed.' }
    ]
  }
};

export function getDefaultSelectedAsanas(): Record<YogaDiseaseId, string[]> {
  const result = {} as Record<YogaDiseaseId, string[]>;
  YOGA_DISEASES.forEach((d) => {
    result[d.id] = d.asanaIds.slice(0, 2);
  });
  return result;
}

export const PRACTICAL_2_INTRO_SPREAD: RecordFileSpread = {
  id: 'p2-intro',
  sectionId: 'practical-2',
  shortTitle: 'Intro: Lifestyle Diseases',
  title: 'Practical 2: Yoga Asanas for Lifestyle Diseases',
  subtitle: 'Practical 2 · Meaning of Lifestyle Diseases & 6 Prescribed Conditions (Select 2 Asanas Each)',
  groupTag: 'Introduction',
  showBenefits: true,
  aim: 'To understand lifestyle diseases and record the procedure, benefits, contraindications, and posture diagrams of two preventive yoga asanas for each of the six lifestyle diseases.',
  equipment: [
    'Clean, non-slip yoga mat',
    'Loose, comfortable sports/yoga clothing',
    'Quiet, well-ventilated open area',
    'Blank record file sheet, pencil, ruler, and pen'
  ],
  procedure: [
    'A lifestyle disease is a long-term health problem mainly linked to daily habits such as lack of physical exercise, unhealthy diet, long sitting hours, poor sleep, or constant stress.',
    'Review the 6 lifestyle diseases covered in Class 12 PE Unit 3: Obesity, Diabetes, Asthma, Hypertension, Back Pain, and Arthritis.',
    'Choose any 2 prescribed asanas for each disease from the selector above (the first 2 are pre-selected by default; teachers may change them).',
    'For every selected asana, write the Aim, Equipment, Procedure, Disease-Specific Benefits, Contraindications, and Viva Points on the ruled page.',
    'Draw or paste a neat, labelled posture diagram showing the Start Position and Final Position on the opposite blank page.',
    'Note: If the same asana is chosen for two diseases, this tool reuses the same diagram and merges both diseases’ benefits onto one clean print sheet so there are no duplicate pages.'
  ],
  scoringHeading: 'Six Lifestyle Diseases & Prescribed Asanas',
  normsTables: [
    {
      title: 'CBSE Unit 3 Lifestyle Diseases Overview (From SmartPE India Syllabus Data)',
      headers: ['S.No', 'Lifestyle Disease', 'Simple Meaning', 'Default 2 Asanas Selected'],
      rows: YOGA_DISEASES.map((d, idx) => [
        String(idx + 1),
        d.name,
        d.shortSummary,
        d.asanaIds
          .slice(0, 2)
          .map((id) => YOGA_ASANAS[id]?.name || id)
          .join(', ')
      ]),
      footnote: 'Tap “View All” beside any disease above to see and select from the full prescribed asana list.'
    }
  ],
  observationTable: {
    title: 'Selected Asanas Summary (Fill by Hand or Tick Above)',
    columns: [
      { key: 'disease', label: 'Lifestyle Disease' },
      { key: 'a1', label: 'Asana 1 Chosen' },
      { key: 'a2', label: 'Asana 2 Chosen' },
      { key: 'done', label: 'Diagram Done? (Y/N)' }
    ],
    rowLabels: YOGA_DISEASES.map((d) => d.name)
  },
  resultLines: [
    'Total lifestyle diseases covered = 6. Total asanas selected for the record file = ________ (2 per disease).',
    'Regular, safe practice of these asanas supports prevention and management of lifestyle diseases.'
  ],
  benefits: [
    'Improves daily flexibility, strength, posture, and joint comfort.',
    'Helps regulate body weight, blood sugar, breathing, and blood pressure naturally.',
    'Lowers daily stress, calms the mind, and improves sleep and concentration.'
  ],
  safetyAndContraindications: [
    'Always practice yoga on an empty stomach (at least 3–4 hours after a heavy meal) except Vajrasana.',
    'Never force any stretch or hold your breath during a posture.',
    'Consult a doctor or PE teacher if you have any injury, surgery, fever, or serious medical condition.'
  ],
  vivaPoints: [
    { q: 'What is a lifestyle disease?', a: 'A health condition mainly caused by daily habits like poor diet, inactivity, stress, and bad posture.' },
    { q: 'Name the 6 lifestyle diseases listed in this practical.', a: 'Obesity, Diabetes, Asthma, Hypertension, Back Pain, and Arthritis.' },
    { q: 'How many asanas should you write for each disease in the record file?', a: 'Any two prescribed asanas per disease (12 selections total).' },
    { q: 'Are lifestyle diseases spread from person to person?', a: 'No, they are non-communicable (not infectious).' },
    { q: 'What is the best time to practice yoga asanas?', a: 'Early morning on an empty stomach in a fresh, airy place.' }
  ],
  diagram: {
    diagramKey: 'p2-intro',
    figNumber: 'Fig. 2.0',
    caption: 'Fig. 2.0 Six Lifestyle Diseases Prevented and Managed Through Yoga',
    alt: 'Hub-and-spoke diagram with Yoga for Wellness in the centre connected to six branches: Obesity, Diabetes, Asthma, Hypertension, Back Pain, and Arthritis, each noting 2 selected asanas.',
    drawInstructions: [
      'Draw a centre circle labelled “Yoga for Lifestyle Diseases” and connect 6 neat boxes around it.',
      'Write the 6 disease names inside the boxes and list your 2 selected asanas below each.',
      'Keep borders clean using navy/dark pencil and neatly underlined headings.'
    ],
    labels: ['Yoga for Lifestyle Diseases', 'Obesity', 'Diabetes', 'Asthma', 'Hypertension', 'Back Pain', 'Arthritis']
  }
};

export interface Practical2BuildResult {
  browseSpreads: RecordFileSpread[];
  printableSpreads: RecordFileSpread[];
  mergedDuplicateCount: number;
}

export function buildPractical2Spreads(
  selectedAsanasByDisease: Record<YogaDiseaseId, string[]>
): Practical2BuildResult {
  // Count which diseases selected each asanaId
  const diseasesPerAsana = new Map<string, YogaDiseaseId[]>();
  for (const disease of YOGA_DISEASES) {
    const picked = (selectedAsanasByDisease[disease.id] || []).filter((id) => Boolean(YOGA_ASANAS[id]));
    for (const asanaId of picked) {
      const list = diseasesPerAsana.get(asanaId) || [];
      if (!list.includes(disease.id)) {
        list.push(disease.id);
        diseasesPerAsana.set(asanaId, list);
      }
    }
  }

  const browseSpreads: RecordFileSpread[] = [PRACTICAL_2_INTRO_SPREAD];
  let figCounter = 1;

  for (const disease of YOGA_DISEASES) {
    const picked = (selectedAsanasByDisease[disease.id] || []).filter((id) => Boolean(YOGA_ASANAS[id]));
    for (const asanaId of picked) {
      const asana = YOGA_ASANAS[asanaId];
      const allDiseaseIds = diseasesPerAsana.get(asanaId) || [disease.id];
      const otherDiseaseNames = allDiseaseIds
        .filter((dId) => dId !== disease.id)
        .map((dId) => YOGA_DISEASE_MAP[dId].name);

      const benefits =
        asana.benefitsByDisease[disease.id] ||
        Object.values(asana.benefitsByDisease)[0] ||
        ['Supports overall physical fitness, posture, and steady breathing.'];

      const figNumber = `Fig. 2.${figCounter}`;
      figCounter += 1;

      browseSpreads.push({
        id: `p2-${disease.id}-${asana.id}`,
        sectionId: 'practical-2',
        shortTitle: `${asana.name} (${disease.name})`,
        title: `${asana.name} (${asana.englishName})`,
        subtitle: `Practical 2 · Yoga for ${disease.name}`,
        groupTag: disease.name,
        showBenefits: true,
        asanaId: asana.id,
        diseaseId: disease.id,
        diseaseName: disease.name,
        sharedWithDiseases: otherDiseaseNames.length > 0 ? otherDiseaseNames : undefined,
        aim: `${asana.aimBase} as a preventive and supportive posture for ${disease.name}.`,
        equipment: asana.equipment,
        procedure: asana.procedure,
        observationTable: {
          title: 'Practice Log (Blank — Fill by Hand or Type)',
          columns: [
            { key: 'day', label: 'Session' },
            { key: 'hold', label: 'Hold Time', unit: 'seconds', numeric: true, validationKind: 'seconds' },
            { key: 'rounds', label: 'Rounds', unit: 'repetitions', numeric: true, validationKind: 'reps_30s' },
            { key: 'comfort', label: 'Comfort / Posture Note' }
          ],
          rowLabels: ['Practice 1', 'Practice 2', 'Final Demo']
        },
        resultLines: [
          `${asana.name} (${asana.englishName}) was practiced safely for ${disease.name} and held for ________ seconds.`,
          'Posture alignment and breathing check: ________.'
        ],
        benefits,
        safetyAndContraindications: asana.safetyAndContraindications,
        vivaPoints: asana.vivaPoints,
        diagram: {
          diagramKey: asana.diagramKey,
          figNumber,
          caption: `${figNumber} ${asana.name} (${asana.englishName}) — Start & Final Position`,
          alt: `Labelled posture diagram of ${asana.name} (${asana.englishName}) showing Start Position and Final Position for ${disease.name}.`,
          drawInstructions: asana.drawInstructions,
          labels: asana.diagramLabels
        }
      });
    }
  }

  // Build deduplicated printable spreads: if the same asana is picked under 2+ diseases,
  // merge them into ONE sheet with the single shared diagram and separate disease-specific benefits.
  const printableSpreads: RecordFileSpread[] = [PRACTICAL_2_INTRO_SPREAD];
  const seenAsanas = new Set<string>();
  let mergedDuplicateCount = 0;

  for (const spread of browseSpreads.slice(1)) {
    if (!spread.asanaId) {
      printableSpreads.push(spread);
      continue;
    }
    if (seenAsanas.has(spread.asanaId)) {
      mergedDuplicateCount += 1;
      continue;
    }
    seenAsanas.add(spread.asanaId);
    const diseaseIds = diseasesPerAsana.get(spread.asanaId) || [];
    if (diseaseIds.length > 1) {
      const asana = YOGA_ASANAS[spread.asanaId];
      const names = diseaseIds.map((dId) => YOGA_DISEASE_MAP[dId].name);
      const mergedBenefits = diseaseIds.map((dId) => ({
        diseaseName: YOGA_DISEASE_MAP[dId].name,
        benefits:
          asana.benefitsByDisease[dId] ||
          Object.values(asana.benefitsByDisease)[0] ||
          []
      }));
      printableSpreads.push({
        ...spread,
        subtitle: `Practical 2 · Yoga for ${names.join(' & ')} (Combined — No Duplicate Page)`,
        aim: `${asana.aimBase} as a preventive and supportive posture for ${names.join(' and ')}.`,
        mergedDiseaseBenefits: mergedBenefits,
        resultLines: [
          `${asana.name} (${asana.englishName}) was practiced safely for ${names.join(' & ')} and held for ________ seconds.`,
          'Posture alignment and breathing check: ________.'
        ]
      });
    } else {
      printableSpreads.push(spread);
    }
  }

  return { browseSpreads, printableSpreads, mergedDuplicateCount };
}
