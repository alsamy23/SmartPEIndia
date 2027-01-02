/**
 * Pure, zero-Firebase data catalog for the 8 public indexable SmartPE India SEO pages.
 * Shared across React (SeoToolLandingPage, SEOHead), Express SSR (api/ssrPages.ts),
 * and build-time static prerendering (scripts/prerenderSeo.ts).
 */

export const SEO_CANONICAL_ORIGIN = 'https://smartpeindia.app';
export const SEO_SHARE_IMAGE_URL = `${SEO_CANONICAL_ORIGIN}/og-image.png`;
export const SEO_SHARE_IMAGE_WIDTH = 1200;
export const SEO_SHARE_IMAGE_HEIGHT = 630;

export const STRICT_PORTAL_DISCLAIMER =
  'Independent platform. Not endorsed by CBSE, SAI, or Khelo India. Metrics and reports only. School must register and upload on government portal itself.';

export const GENERAL_INDEPENDENT_DISCLAIMER =
  'Independent platform built by a PE teacher. Not endorsed by CBSE, SAI, or Khelo India. Planning, scoring, and reporting tools only.';

export type SeoToolPageSlug =
  | 'cbse-class-12-pe-practical'
  | 'khelo-india-fitness-test-calculator'
  | 'cbse-pe-lesson-planner'
  | 'cbse-pe-record-file'
  | 'school-tournament-fixture-generator'
  | 'coaching-academy'
  | 'coaching-assessment'
  | 'theory';

export interface SeoFaqEntry {
  question: string;
  answer: string;
}

export interface SeoTableColumn {
  key: 'col1' | 'col2' | 'col3';
  label: string;
}

export interface SeoTableRow {
  col1: string;
  col2: string;
  col3?: string;
}

export interface SeoInternalLinkItem {
  slug: SeoToolPageSlug;
  href: string;
  tabId: string;
  label: string;
  summary: string;
}

export interface SeoToolPageData {
  slug: SeoToolPageSlug;
  tabId: string;
  path: `/${SeoToolPageSlug}`;
  navLabel: string;
  cardTitle: string;
  cardSubtitle: string;
  cardButtonText: string;
  title: string;
  description: string;
  keywords: string;
  shareImage: string;
  shareImageAlt: string;
  h1: string;
  subtitle: string;
  freeToolButtonLabel: string;
  freeToolTargetTab: string;
  freeToolTargetHref: string;
  toolSectionHeading: string;
  toolSectionHint: string;
  whatsappPrefill: string;
  /** Readable prose rendered BEFORE the interactive tool (strictly 150–300 words total). */
  introParagraphs: string[];
  structuredKind: 'table' | 'checklist';
  structuredHeading: string;
  structuredCaption: string;
  tableHeaders?: [string, string, string];
  tableRows?: SeoTableRow[];
  checklistItems?: { title: string; detail: string }[];
  extraSection?: {
    badge: string;
    heading: string;
    note: string;
    toggleLabel: string;
    topics: { title: string; detail: string }[];
  };
  disclaimer: string;
  applicationCategory: string;
  /** Exactly 5 FAQs — all rendered visibly without requiring a click. */
  faqs: [SeoFaqEntry, SeoFaqEntry, SeoFaqEntry, SeoFaqEntry, SeoFaqEntry];
}

export const SEO_TOOL_PAGES: SeoToolPageData[] = [
  {
    slug: 'cbse-class-12-pe-practical',
    tabId: 'cbse-class-12-pe-practical',
    path: '/cbse-class-12-pe-practical',
    navLabel: 'CBSE Class 12 PE Practical',
    cardTitle: 'CBSE Class 12 PE Practical',
    cardSubtitle: '30-mark format & award sheet',
    cardButtonText: 'Open Practical',
    title: 'CBSE Class 12 PE Practical 2026-27: 30 Marks, Record File, Viva & Sample PDF | SmartPE India',
    description:
      'Free CBSE Class 12 PE practical 30-mark breakup, SAI fitness norms, yoga rubric, viva topics, and printable award sheet tools for Indian PE teachers.',
    keywords:
      'CBSE Class 12 PE practical, 30 marks practical format, Physical Education code 048, SAI Khelo India practical test, PE viva questions, SmartPE India',
    shareImage: SEO_SHARE_IMAGE_URL,
    shareImageAlt: 'SmartPE India - CBSE Class 12 PE Practical 30 Marks Format and Award Sheet',
    h1: 'CBSE Class 12 PE Practical (30 Marks) Format & Award Sheet',
    subtitle:
      'Structured 30-mark breakup, fitness scoring, yoga and game proficiency rubrics, viva guidance, and printable award sheets for Subject Code 048.',
    freeToolButtonLabel: 'Open Free Practical Tool',
    freeToolTargetTab: 'cbse-class-12-pe-practical',
    freeToolTargetHref: '#interactive-tool',
    toolSectionHeading: 'Free Class 11–12 Practical Assessment Tool',
    toolSectionHint: 'Enter scores, review totals out of 30, and prepare printable award sheets below.',
    whatsappPrefill:
      'Hello SmartPE India, I would like help with the CBSE Class 12 PE Practical 30-mark award sheet for our school.',
    introParagraphs: [
      'Conducting the CBSE Class 12 Physical Education practical examination smoothly requires clear marking sheets before the external examiner arrives on campus. For Subject Code 048, the total practical weightage is 30 marks, divided across five clear components: physical fitness testing, proficiency in one chosen game or sport, yogic practices, the handwritten record file, and the viva voce interview. When teachers calculate every student total by hand across multiple sections, arithmetic slips and missing remarks slow down final verification.',
      'SmartPE India gives PE teachers, heads of department, and principals a straightforward workspace to organize Class 11 and Class 12 practical marks in one place. You can enter student battery timings for the 50-meter dash, 600-meter run or walk, sit and reach flexibility, partial curl-ups, and push-ups or modified push-ups, then record skill demonstration marks, yoga posture scores, record file completion, and viva performance cleanly.',
      'Every section totals automatically out of 30 so staff can print neat, sign-ready internal award sheets for examiner review and school inspection folders. Schools use these prepared sheets for internal verification before entering final marks on the required board portal themselves.'
    ],
    structuredKind: 'table',
    structuredHeading: 'CBSE Class 12 PE Practical — 30 Marks Breakup Table',
    structuredCaption: 'Standard marking structure for Physical Education (Subject Code 048) practical assessment.',
    tableHeaders: ['Practical Component', 'Maximum Marks', 'What Examiners Evaluate'],
    tableRows: [
      {
        col1: 'Physical Fitness Test (SAI Battery)',
        col2: '06 Marks',
        col3: 'BMI, 50m dash, 600m run/walk, sit & reach, partial curl-ups, push-ups / modified push-ups.'
      },
      {
        col1: 'Proficiency in Games & Sports',
        col2: '07 Marks',
        col3: 'Skill execution and rules knowledge in any one recognized IOA/CBSE sport chosen by the student.'
      },
      {
        col1: 'Yogic Practices',
        col2: '07 Marks',
        col3: 'Correct procedure, alignment, breathing control, and benefits of selected asanas.'
      },
      {
        col1: 'Record File (Practical File)',
        col2: '05 Marks',
        col3: 'Neat fitness battery write-up, lifestyle disease yoga asanas, and labelled sport diagram.'
      },
      {
        col1: 'Viva Voce',
        col2: '05 Marks',
        col3: 'Oral questions covering health, games rules, yoga benefits, and submitted record file entries.'
      }
    ],
    disclaimer: STRICT_PORTAL_DISCLAIMER,
    applicationCategory: 'EducationalApplication',
    faqs: [
      {
        question: 'How are the 30 marks divided in CBSE Class 12 PE practical?',
        answer:
          'The 30 marks are split into 6 marks for the physical fitness test, 7 marks for proficiency in a chosen game or sport, 7 marks for yogic practices, 5 marks for the practical record file, and 5 marks for the viva voce.'
      },
      {
        question: 'Which fitness tests are included in the 6-mark Class 12 battery?',
        answer:
          'For ages 9 to 18 (Classes 4 to 12), the battery covers Body Mass Index (BMI), 50-meter speed dash, 600-meter run or walk, sit and reach flexibility test, partial curl-ups, and push-ups for boys or modified push-ups for girls.'
      },
      {
        question: 'Can I use this practical tool for Class 11 as well as Class 12?',
        answer:
          'Yes. Both Class 11 and Class 12 Physical Education follow the 30-mark practical framework under Subject Code 048, so teachers can record scores and prepare printable sheets for both grades.'
      },
      {
        question: 'Does SmartPE India upload practical marks directly to the CBSE portal?',
        answer:
          'No. SmartPE India is an independent platform for scoring, metrics, and printable reports only. Each school must register and upload final marks on the government board portal itself.'
      },
      {
        question: 'Do I need to sign in before checking the practical format and tool?',
        answer:
          'No. The complete 30-mark format table, FAQs, and public practical workspace open directly on this page without login. Signing in is only needed when saving a private multi-teacher school roster to the cloud.'
      }
    ]
  },
  {
    slug: 'khelo-india-fitness-test-calculator',
    tabId: 'khelo-india-fitness-test-calculator',
    path: '/khelo-india-fitness-test-calculator',
    navLabel: 'Khelo India Calculator',
    cardTitle: 'Khelo India Fitness Calculator',
    cardSubtitle: 'BMI, 50m & 600m test norms',
    cardButtonText: 'Open Calculator',
    title: 'Khelo India Fitness Test Calculator Free | SmartPE India',
    description:
      'Free Khelo India fitness test calculator for ages 5 to 18. Check BMI, 50m dash, 600m run, sit and reach, and push-up norms with instant score cards.',
    keywords:
      'Khelo India fitness test calculator, BMI 50m 600m calculator, SAI fitness battery norms, school fitness test ages 5 to 18, PE fitness calculator, SmartPE India',
    shareImage: SEO_SHARE_IMAGE_URL,
    shareImageAlt: 'SmartPE India - Free Khelo India Fitness Test Calculator for Ages 5 to 18',
    h1: 'Khelo India Fitness Test Calculator for Classes 1 to 12',
    subtitle:
      'Calculate BMI, speed, endurance, flexibility, and strength levels instantly for Classes 1 to 12 using age- and gender-specific fitness norms.',
    freeToolButtonLabel: 'Open Free Fitness Calculator',
    freeToolTargetTab: 'khelo-india-fitness-test-calculator',
    freeToolTargetHref: '#interactive-tool',
    toolSectionHeading: 'Free Khelo India Fitness Test Calculator',
    toolSectionHint: 'Enter student age, gender, and measured test readings to view instant fitness metrics.',
    whatsappPrefill:
      'Hello SmartPE India, I would like to learn about the Khelo India Fitness Test Calculator and school reports.',
    introParagraphs: [
      'Measuring student fitness across an entire school is fast on the ground, yet looking up age- and gender-wise norm charts for hundreds of students takes hours in the staffroom. The Khelo India battery divides school children into two clear age bands: ages 5 to 8 (Classes 1 to 3) focus on foundational body composition, balance, and limb coordination, while ages 9 to 18 (Classes 4 to 12) measure BMI alongside speed, cardiovascular endurance, flexibility, core strength, and upper-body strength.',
      'This free Khelo India fitness test calculator helps PE teachers turn raw field readings into clear, readable student metrics within seconds. Simply enter height and weight for BMI along with the 50-meter dash time, 600-meter run or walk duration, sit and reach score in centimeters, partial curl-up repetitions, and push-up or modified push-up counts. The tool automatically flags level bands and gives practical coaching takeaways without requiring complex spreadsheet formulas.',
      'Teachers can use the calculator on a phone directly beside the track or inside the PE office to prepare neat fitness cards for students, parents, and principals. Once metrics are verified, the school records and uploads data on the required government portal itself.'
    ],
    structuredKind: 'table',
    structuredHeading: 'Khelo India Fitness Battery Overview (Ages 5–18)',
    structuredCaption: 'Standard field tests grouped by age bracket and fitness component measured.',
    tableHeaders: ['Age Group / Classes', 'Battery Test Item', 'Component Measured & Unit'],
    tableRows: [
      {
        col1: 'Ages 5–8 (Classes 1–3)',
        col2: 'Body Mass Index (BMI)',
        col3: 'Body composition — height (cm) and weight (kg).'
      },
      {
        col1: 'Ages 5–8 (Classes 1–3)',
        col2: 'Flamingo Balance Test',
        col3: 'Static balance — number of falls in 60 seconds.'
      },
      {
        col1: 'Ages 5–8 (Classes 1–3)',
        col2: 'Plate Tapping Test',
        col3: 'Speed and coordination of limb movement — seconds.'
      },
      {
        col1: 'Ages 9–18 (Classes 4–12)',
        col2: '50m Standing Start & 600m Run/Walk',
        col3: 'Speed and acceleration (seconds); endurance (minutes/seconds).'
      },
      {
        col1: 'Ages 9–18 (Classes 4–12)',
        col2: 'Sit & Reach, Curl-Ups & Push-Ups',
        col3: 'Flexibility (cm), abdominal strength (reps/30s), upper-body strength (reps).'
      }
    ],
    disclaimer: STRICT_PORTAL_DISCLAIMER,
    applicationCategory: 'UtilitiesApplication',
    faqs: [
      {
        question: 'Which age groups are supported by this fitness test calculator?',
        answer:
          'It covers the complete school age range from 5 to 18 years, covering both the Classes 1 to 3 foundational tests (ages 5–8) and the Classes 4 to 12 battery (ages 9–18).'
      },
      {
        question: 'What units should I enter for height, weight, and sprint timings?',
        answer:
          'Enter height in centimeters, weight in kilograms, sprint timings in seconds (such as 8.4), sit and reach distance in centimeters, and curl-ups or push-ups as completed repetition counts.'
      },
      {
        question: 'What is the difference between push-ups for boys and girls?',
        answer:
          'Boys perform standard straight-body push-ups supported on hands and toes, while girls perform modified knee push-ups with the knees resting on a mat and a straight line from knees to shoulders.'
      },
      {
        question: 'Does this calculator submit student scores to SAI or Khelo India?',
        answer:
          'No. SmartPE India is an independent platform providing metrics and reports only. Each school must register and upload student fitness data on the government portal itself.'
      },
      {
        question: 'Can teachers open the calculator on a mobile phone without logging in?',
        answer:
          'Yes. The calculator runs directly in your mobile or desktop browser with no login needed, making it convenient for quick checks during outdoor track and ground periods.'
      }
    ]
  },
  {
    slug: 'cbse-pe-lesson-planner',
    tabId: 'cbse-pe-lesson-planner',
    path: '/cbse-pe-lesson-planner',
    navLabel: 'CBSE PE Lesson Planner',
    cardTitle: 'CBSE PE Lesson Planner',
    cardSubtitle: 'Make a PE plan in 60 seconds',
    cardButtonText: 'Open Planner',
    title: 'CBSE PE Lesson Planner in 60 Seconds | SmartPE India',
    description:
      'Create structured CBSE PE lesson plans in 60 seconds for Classes 1 to 12. Includes warm-ups, skill drills, safety notes, HPE strand mapping, and PDF.',
    keywords:
      'CBSE PE lesson planner, PE lesson plan in 60 seconds, physical education lesson plan format, HPE Strands 1 to 4, Class 1 to 12 PE plan, SmartPE India',
    shareImage: SEO_SHARE_IMAGE_URL,
    shareImageAlt: 'SmartPE India - CBSE PE Lesson Planner for Classes 1 to 12',
    h1: 'CBSE PE Lesson Planner — Build 40-Minute Plans in 60 Seconds',
    subtitle:
      'Generate clear, ground-ready physical education lesson plans with warm-ups, progressive drills, lead-up games, safety rules, and HPE strand links.',
    freeToolButtonLabel: 'Open Free Lesson Planner',
    freeToolTargetTab: 'cbse-pe-lesson-planner',
    freeToolTargetHref: '#interactive-tool',
    toolSectionHeading: 'Free CBSE PE Lesson Plan Generator',
    toolSectionHint: 'Choose class grade, sport or topic, duration, and ground size to draft your lesson plan.',
    whatsappPrefill:
      'Hello SmartPE India, I would like a quick demo of the CBSE PE Lesson Planner for our school.',
    introParagraphs: [
      'A well-paced 40-minute physical education period keeps every student active, safe, and progressing toward clear learning outcomes. Yet PE teachers across Indian schools often handle six or seven back-to-back periods across different grades, leaving very little desk time to write structured lesson registers, equipment checklists, warm-up sequences, and safety instructions for inspection folders.',
      'The SmartPE India CBSE PE Lesson Planner turns a few simple inputs into a ready-to-teach lesson plan in about 60 seconds. Pick the grade from Class 1 to Class 12, choose a sport, fitness theme, or yoga topic, set the period duration, and note your available space or equipment. The planner organizes the session into an energetic warm-up, progressive skill drills with clear coaching cues, a fun lead-up game, cool-down stretches, and a concise wrap-up reflection.',
      'Each generated plan aligns with CBSE Health and Physical Education (HPE) Strands 1 to 4 and includes practical safety tips and differentiation ideas so beginners and confident players stay engaged together. Teachers can review, edit, and print clean PDF copies for daily clipboard use or principal supervision.'
    ],
    structuredKind: 'table',
    structuredHeading: 'Standard 40-Minute CBSE PE Lesson Plan Structure',
    structuredCaption: 'Recommended time split for safe, high-activity school physical education periods.',
    tableHeaders: ['Lesson Phase', 'Suggested Time', 'Key Classroom / Ground Focus'],
    tableRows: [
      {
        col1: 'Assembly & General Warm-Up',
        col2: '06 Minutes',
        col3: 'Attendance check, safety briefing, light pulse-raiser jog, and dynamic joint mobility.'
      },
      {
        col1: 'Skill Introduction & Drills',
        col2: '14 Minutes',
        col3: 'Teacher demonstration, progressive partner or station drills, and 3 clear coaching cues.'
      },
      {
        col1: 'Lead-Up / Modified Game',
        col2: '12 Minutes',
        col3: 'Small-sided activity applying the focus skill with maximum student touches and inclusion.'
      },
      {
        col1: 'Cool-Down & Stretching',
        col2: '05 Minutes',
        col3: 'Slow walking, breathing reset, and static stretches targeting the major muscle groups used.'
      },
      {
        col1: 'Recap, Equipment & Dismissal',
        col2: '03 Minutes',
        col3: 'Quick check-for-understanding question, kit count, hydration reminder, and orderly return.'
      }
    ],
    disclaimer: GENERAL_INDEPENDENT_DISCLAIMER,
    applicationCategory: 'EducationalApplication',
    faqs: [
      {
        question: 'Which grades are supported in the CBSE PE Lesson Planner?',
        answer:
          'You can generate age-appropriate lesson plans for every grade from Class 1 through Class 12, covering foundational movement games in primary classes up to structured sports tactics and fitness in senior grades.'
      },
      {
        question: 'Does each lesson plan include warm-up, drills, and safety instructions?',
        answer:
          'Yes. Every plan is structured into clear phases with warm-up routines, progressive drills, a lead-up game, cool-down stretches, required equipment, and ground safety reminders.'
      },
      {
        question: 'Can I print the lesson plan for my school teacher diary or inspection file?',
        answer:
          'Yes. After generating or customizing a plan, you can print or save a clean PDF layout ready for staffroom registers, HOD review, and school inspection folders.'
      },
      {
        question: 'Are indoor or rainy-day PE lessons also supported?',
        answer:
          'Yes. You can select yoga, indoor fitness circuits, or limited-space topics so students stay active safely inside a classroom, hall, or covered courtyard during rain or extreme heat.'
      },
      {
        question: 'Is this lesson planner an endorsed CBSE portal?',
        answer:
          'No. SmartPE India is an independent platform built by a PE teacher. It aligns with general CBSE HPE structure for convenience and is not endorsed by CBSE, SAI, or Khelo India.'
      }
    ]
  },
  {
    slug: 'cbse-pe-record-file',
    tabId: 'cbse-pe-record-file',
    path: '/cbse-pe-record-file',
    navLabel: 'CBSE PE Record File',
    cardTitle: 'CBSE PE Record File',
    cardSubtitle: 'Practical file & viva checklist',
    cardButtonText: 'Open Checklist',
    title: 'CBSE Class 12 PE Practical File Sample Pages, Index & PDF (Code 048) | SmartPE India',
    description:
      'Complete CBSE Class 12 PE practical file with sample pages: cover, index, fitness tests, yoga asanas, labelled game diagram, viva checklist and free sample PDF download.',
    keywords:
      'CBSE PE record file, Class 12 Physical Education practical file, PE practical file index, yoga asanas record file, labelled court diagram, SmartPE India',
    shareImage: SEO_SHARE_IMAGE_URL,
    shareImageAlt: 'SmartPE India - CBSE PE Record File Format and Submission Checklist',
    h1: 'CBSE PE Record File Format, Index & Submission Checklist',
    subtitle:
      'Verify every mandatory page of the Class 11 and Class 12 Physical Education practical file — fitness tests, yoga asanas, and labelled sport diagrams.',
    freeToolButtonLabel: 'Open Free Practical & File Tool',
    freeToolTargetTab: 'cbse-pe-record-file',
    freeToolTargetHref: '#interactive-tool',
    toolSectionHeading: 'Free Practical Record & Assessment Workspace',
    toolSectionHint: 'Track student record file marks out of 5 alongside the full 30-mark practical sheet below.',
    whatsappPrefill:
      'Hello SmartPE India, I would like help with CBSE PE Record File checklists and practical sheets for our school.',
    introParagraphs: [
      'The handwritten Physical Education record file carries 5 important marks in the CBSE Class 11 and Class 12 practical examination, and external examiners routinely use it to ask viva voce questions. Because students often submit files at the last minute with missing certificates, unlabeled field diagrams, or incomplete yoga contraindications, PE teachers spend days checking binders page by page.',
      'SmartPE India gives teachers and students a clear, easy-to-follow submission checklist covering every required section of a neat CBSE PE practical file. A complete file begins with a clean cover page, certificate page, acknowledgement, and index, followed by the three core practical write-ups: the SAI Khelo India fitness test battery administration with personal scores, procedure and benefits of two yoga asanas for each lifestyle disease, and a labelled diagram of one chosen sport with rules, terminologies, and skills.',
      'Use the checklist below to verify student submissions quickly before assigning the 5 record-file marks inside the practical assessment hub. Keeping every page accurate also prepares students to answer examiner viva questions with confidence.'
    ],
    structuredKind: 'checklist',
    structuredHeading: 'CBSE PE Record File — Complete 8-Point Submission Checklist',
    structuredCaption: 'Check each item before signing the student record file certificate page.',
    checklistItems: [
      {
        title: '1. Cover Page & Student Details',
        detail: 'School name, academic session, Physical Education (Code 048), student name, class, section, and board roll number.'
      },
      {
        title: '2. Certificate & Acknowledgement',
        detail: 'Signed teacher certificate confirming original practical work, space for examiner signature, and brief acknowledgement.'
      },
      {
        title: '3. Neat Index with Page Numbers',
        detail: 'Serial number, practical title, date of completion, page range, and teacher remark column.'
      },
      {
        title: '4. Practical 1 — Fitness Test Administration',
        detail: 'Purpose, equipment, procedure, and scoring of the battery tests (BMI, 50m dash, 600m run/walk, sit & reach, curl-ups, push-ups).'
      },
      {
        title: '5. Practical 2 — Yoga for Lifestyle Diseases',
        detail: 'Procedure, benefits, contraindications, and neat stick diagrams for two asanas per listed lifestyle condition.'
      },
      {
        title: '6. Practical 3 — Labelled Game / Sport Diagram',
        detail: 'Accurate measurements of one recognized game or sport (such as athletics, football, basketball, cricket, badminton, or volleyball).'
      },
      {
        title: '7. Rules, Terminologies & Fundamental Skills',
        detail: 'Key playing rules, common fouls, important terms, equipment specs, and core skills of the chosen sport.'
      },
      {
        title: '8. Neatness, Borders & Viva Readiness',
        detail: 'Clean handwritten text, properly pasted or drawn diagrams on blank left pages, margins, and signed bibliography.'
      }
    ],
    extraSection: {
      badge: 'Class 12 Unit 6 · Optional Theory & Viva',
      heading: 'Theory and Viva Extra',
      note: 'Not compulsory in Record File. For Class 12 Theory Unit 6 and viva.',
      toggleLabel: 'My school asks extra practicals (Default: OFF inside Record File)',
      topics: [
        {
          title: 'Rikli and Jones Senior Citizen Fitness Test',
          detail: 'Chair Stand, Arm Curl, Chair Sit & Reach, Back Scratch, 8-Foot Up & Go, and 6-Minute Walk Test (aim, equipment, procedure, scoring, viva points).'
        },
        {
          title: 'Harvard Step Test',
          detail: 'Cardiovascular endurance step test protocol, 20-inch bench cadence, short and long fitness index formulas, and viva questions.'
        },
        {
          title: 'Rockport Test',
          detail: '1-Mile (1.6 km) walking VO2max estimation protocol using body weight, age, gender, walk duration, and post-walk pulse.'
        },
        {
          title: 'BMR — Revised Harris-Benedict and Mifflin-St Jeor (Shown Separately)',
          detail: 'Revised Harris-Benedict (1984) equations and Mifflin-St Jeor (1990) equations presented on separate comparison sheets for men and women.'
        },
        {
          title: 'Johnson-Metheny Test',
          detail: 'Motor educability battery (Front Roll, Back Roll, Jumping Half-Turns, Jumping Full-Turns) with mat layout, scoring, and viva cues.'
        }
      ]
    },
    disclaimer: STRICT_PORTAL_DISCLAIMER,
    applicationCategory: 'EducationalApplication',
    faqs: [
      {
        question: 'How many marks are allotted to the CBSE PE record file?',
        answer:
          'The practical record file carries 5 marks out of the 30-mark practical examination in CBSE Class 11 and Class 12 Physical Education (Subject Code 048).'
      },
      {
        question: 'What are the three main practicals required inside the Class 12 PE file?',
        answer:
          'The three core sections are: fitness test administration details, procedure, benefits and contraindications of two asanas for each lifestyle disease, and a labelled diagram of one chosen game or sport with rules, terminologies, and skills.'
      },
      {
        question: 'Should the PE record file be handwritten or printed?',
        answer:
          'Schools normally expect the practical file to be neatly handwritten by the student in a standard practical notebook, with labelled diagrams drawn or neatly pasted on the unruled side.'
      },
      {
        question: 'Which sports can a student pick for the labelled diagram section?',
        answer:
          'Students can select any one recognized sport covered in the school curriculum, such as basketball, football, kabaddi, kho-kho, volleyball, handball, hockey, cricket, badminton, or standard athletic events.'
      },
      {
        question: 'Does the external examiner ask viva questions from the record file?',
        answer:
          'Yes. Examiners frequently open the student file during the 5-mark viva voce to ask about court measurements, selected yoga asana benefits, contraindications, and fitness test procedures.'
      }
    ]
  },
  {
    slug: 'school-tournament-fixture-generator',
    tabId: 'school-tournament-fixture-generator',
    path: '/school-tournament-fixture-generator',
    navLabel: 'Tournament Fixture Generator',
    cardTitle: 'Tournament Fixture Maker',
    cardSubtitle: 'Knockout & league brackets',
    cardButtonText: 'Open Generator',
    title: 'School Tournament Fixture Generator Free | SmartPE India',
    description:
      'Build free school knockout, round-robin league, and league-cum-knockout fixtures. Generate printable A4 brackets, pool schedules, and live match cards.',
    keywords:
      'school tournament fixture generator, knockout bracket maker, round robin league fixture, league cum knockout draw, inter house sports draw, SmartPE India',
    shareImage: SEO_SHARE_IMAGE_URL,
    shareImageAlt: 'SmartPE India - Free School Tournament Fixture Generator and Brackets',
    h1: 'School Tournament Fixture Generator & Printable Brackets',
    subtitle:
      'Create deterministic knockout, round-robin league, and league-cum-knockout draws with fixed slots, byes, pool schedules, and printable A4 PDFs.',
    freeToolButtonLabel: 'Open Free Fixture Generator',
    freeToolTargetTab: 'school-tournament-fixture-generator',
    freeToolTargetHref: '#interactive-tool',
    toolSectionHeading: 'Free School Tournament Fixture & Bracket Generator',
    toolSectionHint: 'Enter team names, pick knockout, league, or combination format, and export printable brackets.',
    whatsappPrefill:
      'Hello SmartPE India, I would like help creating school tournament fixtures and printable brackets.',
    introParagraphs: [
      'Organizing an annual sports day, inter-house competition, or inter-school cluster meet demands accurate draws before the first whistle blows. Drawing knockout brackets, counting byes, placing upper and lower halves, or scheduling cyclic and staircase round-robin matches on chart paper takes precious time—and a single late team name change often forces coaches to redraw the entire sheet.',
      'The SmartPE India School Tournament Fixture Generator lets PE teachers and coaches build clean, deterministic draws in seconds. Choose single knockout with automatic bye placement, round-robin league schedules using fixed slot numbering, or league-cum-knockout tournaments where you control the exact number of pools such as two pools for 8 teams or four pools for larger entries. Editing a team name updates its slot immediately without scrambling match numbers, rounds, times, or pitch assignments.',
      'Before printing, teachers can customize tournament title, age category, venue, date, match duration, pitch names, and knockout labels like SF-1, SF-2, third place, and final, then export a crisp A4 printable PDF or PNG directly from the live bracket preview.'
    ],
    structuredKind: 'table',
    structuredHeading: 'Tournament Format Comparison for School Competitions',
    structuredCaption: 'Choose the right fixture format based on team count, grounds available, and match days.',
    tableHeaders: ['Tournament Format', 'Best For', 'Match Count & Scheduling Notes'],
    tableRows: [
      {
        col1: 'Single Knockout',
        col2: 'Large entries & tight schedules',
        col3: 'N − 1 total matches. Automatic power-of-two byes balanced across upper and lower halves.'
      },
      {
        col1: 'Round-Robin (League)',
        col2: 'Inter-house & fair ranking (4–8 teams)',
        col3: 'N(N − 1) / 2 matches. Every team plays every other team once with fixed round-by-round slots.'
      },
      {
        col1: 'League-cum-Knockout',
        col2: 'Inter-school & age-group cups (8–16+)',
        col3: 'Teams split into selectable pools (e.g., Pool A & B); top 2 per pool cross-play in semifinals.'
      }
    ],
    disclaimer: GENERAL_INDEPENDENT_DISCLAIMER,
    applicationCategory: 'UtilitiesApplication',
    faqs: [
      {
        question: 'How does the generator decide how many byes are needed in a knockout draw?',
        answer:
          'When the number of teams is not a power of two (such as 6, 10, or 12), the generator subtracts the team count from the next higher power of two and places byes across the lower and upper halves in standard order.'
      },
      {
        question: 'Can I choose 2 groups instead of 4 groups in league-cum-knockout?',
        answer:
          'Yes. For 8 teams you can run 2 pools (Pool A and Pool B) of 4 teams each, and for larger tournaments you can select 4 pools so every pool stays balanced.'
      },
      {
        question: 'Will editing a team name scramble my match order or pitch timings?',
        answer:
          'No. Matches are bound to fixed pool slots (Slot 1 to Slot 4) and fixed match IDs, so renaming a team updates the live bracket without changing rounds, timings, or pitch assignments.'
      },
      {
        question: 'Can I print an A4 fixture sheet for the school notice board?',
        answer:
          'Yes. You can export the live bracket and pool match table directly to a printable A4 PDF or PNG matching the exact team names, times, pitches, and signature lines on screen.'
      },
      {
        question: 'Is this tournament fixture generator free to use without logging in?',
        answer:
          'Yes. You can generate, edit, and export tournament brackets right here without creating an account. Sign in only if you want to save tournaments or publish live score links to the cloud.'
      }
    ]
  },
  {
    slug: 'coaching-academy',
    tabId: 'coaching-academy',
    path: '/coaching-academy',
    navLabel: 'Coaching & Academy',
    cardTitle: 'Coaching & Academy',
    cardSubtitle: 'Player profiles & skill tracking',
    cardButtonText: 'Open Academy',
    title: 'Sports Academy Player Assessment and Report | SmartPE India',
    description:
      'Free sports coaching and academy workspace for Indian coaches. Manage player rosters, training batches, multi-sport skill ratings, and parent reports.',
    keywords:
      'sports coaching academy software India, athlete assessment hub, youth sports player tracking, training batch management, parent progress report, SmartPE India',
    shareImage: SEO_SHARE_IMAGE_URL,
    shareImageAlt: 'SmartPE India - Sports Coaching and Academy Assessment Hub',
    h1: 'Sports Coaching & Academy Player Assessment Workspace',
    subtitle:
      'Manage real player rosters, organize training squads, run multi-sport skill evaluations, track progression cycles, and export parent and management reports.',
    freeToolButtonLabel: 'Open Free Academy Workspace',
    freeToolTargetTab: 'coaching-academy',
    freeToolTargetHref: '#interactive-tool',
    toolSectionHeading: 'Free Coaching & Academy Workspace',
    toolSectionHint: 'Start cleanly with zero sample clutter — add your first athlete, create a batch, and log an evaluation.',
    whatsappPrefill:
      'Hello SmartPE India, I would like to learn more about the Coaching & Academy workspace for our sports club or school academy.',
    introParagraphs: [
      'After-school sports academies and club coaches need a clean, dependable system to organize athletes across age groups, record regular skill evaluations, and share transparent progress summaries with parents. Keeping scattered notes across notebooks and chat threads makes it hard to track whether a player improved over a term or which squad needs extra technical focus.',
      'The SmartPE India Coaching & Academy workspace brings every essential coaching workflow into one focused hub. Coaches start with a clean, empty roster—zero preloaded demo children—so every profile belongs strictly to your real academy. Add athletes across football, basketball, cricket, tennis, badminton, and more, group them into training batches or squads, and run structured 1-to-5 coaching-scale assessments tailored to each sport and playing position.',
      'Once evaluations are logged, the workspace tracks multi-cycle progression, supports 3-month development goals, builds printable parent progress reports, and exports structured management Excel sheets for academy directors and school heads. All roster and assessment views work cleanly on both mobile phones at the ground and desktop computers in the office.'
    ],
    structuredKind: 'checklist',
    structuredHeading: 'Coaching & Academy Workspace — Core Capabilities',
    structuredCaption: 'Start in 3 simple steps: 1. Add Athlete, 2. Assess, 3. Preview Report.',
    checklistItems: [
      {
        title: 'Clean Sport-Wise Player Roster',
        detail: 'Add real athletes individually or via CSV template with zero preloaded sample names or clutter.'
      },
      {
        title: 'Teams & Training Batches',
        detail: 'Organize age-group squads, assign coaches, and record session timings and ground locations.'
      },
      {
        title: 'Multi-Sport Skill Assessments',
        detail: 'Evaluate technical, tactical, physical, and game-behaviour pillars on a clear 1-to-5 scale across 12 sports.'
      },
      {
        title: 'Progression Tracking & Goals',
        detail: 'Compare multi-cycle evaluation scores over time and set focused 3-month training goals.'
      },
      {
        title: 'Parent & Management Reports',
        detail: 'Preview printable parent development reports after logging an assessment and export Excel summaries.'
      }
    ],
    disclaimer: GENERAL_INDEPENDENT_DISCLAIMER,
    applicationCategory: 'SportsApplication',
    faqs: [
      {
        question: 'Does the Coaching & Academy workspace come with preloaded demo players?',
        answer:
          'No. The roster starts completely empty with all counts at zero so you only see the real athletes, batches, and evaluations entered by your own coaching staff.'
      },
      {
        question: 'Which sports are supported for player skill evaluations?',
        answer:
          'The workspace includes structured skill templates for football, basketball, cricket, tennis, badminton, athletics, and additional school and academy sports, covering both core and position-specific skills.'
      },
      {
        question: 'How do I get started with my first player report?',
        answer:
          'Follow three steps: first tap + ADD ATHLETE to create a player profile, second complete and save a skill assessment, and third open Preview Report to view or print the parent progress summary.'
      },
      {
        question: 'Can academy directors export player progress to Excel?',
        answer:
          'Yes. Once at least one athlete is enrolled, coaches and directors can download a structured Management Excel workbook (.xlsx) summarizing enrolled players and logged evaluations.'
      },
      {
        question: 'Do I need to pay before opening the Coaching & Academy workspace?',
        answer:
          'You can open the workspace and explore its layout directly without signing in. Sign in with your educator or coach account to sync records securely to your private cloud workspace.'
      }
    ]
  },
  {
    slug: 'coaching-assessment',
    tabId: 'coaching-assessment',
    path: '/coaching-assessment',
    navLabel: 'Coaching Assessment',
    cardTitle: 'Coaching Assessment',
    cardSubtitle: '6-skill rating & parent reports',
    cardButtonText: 'Open Assessment',
    title: 'Sports Coaching Assessment & Player Progress Report | SmartPE India',
    description:
      'Free coaching assessment for small academies in India: monthly 6-skill rating, attendance, development stage and a parent progress report parents understand.',
    keywords:
      'coaching assessment India, player progress report, sports academy assessment, 6 skill rating, parent report academy, SmartPE India',
    shareImage: SEO_SHARE_IMAGE_URL,
    shareImageAlt: 'SmartPE India - Coaching Assessment and Player Progress Report',
    h1: 'Coaching Assessment & Player Progress Reports for Academies',
    subtitle:
      'Rate six core skills once a month, mark attendance in seconds, and show every parent a clear baseline-to-progress report for their own child.',
    freeToolButtonLabel: 'Open Free Assessment Workspace',
    freeToolTargetTab: 'coaching-assessment',
    freeToolTargetHref: '#interactive-tool',
    toolSectionHeading: 'Free Coaching Assessment Workspace',
    toolSectionHint: 'Paste player names into a batch, tap attendance, then rate six skills player by player.',
    whatsappPrefill:
      'Hello SmartPE India, I run a sports academy and would like help with coaching assessment and parent progress reports.',
    introParagraphs: [
      'Small academies and school after-school programmes often track nothing on paper, so when a parent asks how their child is improving, the coach has only memory to rely on. Big analytics platforms are built and priced for large academies, which leaves a coach with five to forty players without a simple way to show real progress.',
      'SmartPE India keeps assessment deliberately small. Paste your player names into a batch once, tap attendance each session, and once a month rate six core skills for your sport on a simple one-to-five scale. The first rating becomes the player baseline. Later ratings are compared only with that same player baseline, never ranked publicly against other children, so parents see honest development instead of a predicted score.',
      'From those ratings and attendance, the workspace builds a development stage and a parent progress report that shows what improved, what to practise next, and how regularly the player attended. Coaches can share the report with each parent individually, and the same workspace also holds batches, player profiles and tournament fixtures when the academy is ready for them.'
    ],
    structuredKind: 'checklist',
    structuredHeading: 'Coaching Assessment — Simple Monthly Routine',
    structuredCaption: 'Paste names once, then three small habits: attendance, monthly rating, parent report.',
    checklistItems: [
      {
        title: 'Paste Names, Batch Ready',
        detail: 'Add a whole batch by pasting one player name per line. No date of birth or medical details are asked.'
      },
      {
        title: '30-Second Attendance',
        detail: 'Everyone starts marked present; tap only the absent players and save the session for the batch.'
      },
      {
        title: 'Monthly 6-Skill Rating',
        detail: 'Rate six core skills per sport on big one-to-five stars, player by player, in about five minutes a batch.'
      },
      {
        title: 'Baseline to Progress',
        detail: 'The first rating is the baseline. Later months show improvement against the player own starting point.'
      },
      {
        title: 'Parent Progress Report',
        detail: 'Share a clear stage and progress report with each parent individually, never in a group chat.'
      }
    ],
    disclaimer: GENERAL_INDEPENDENT_DISCLAIMER,
    applicationCategory: 'SportsApplication',
    faqs: [
      {
        question: 'How long does a monthly coaching assessment take?',
        answer:
          'For a typical small batch, rating six skills player by player takes about five minutes once a month. Attendance is a separate thirty-second tap routine each session.'
      },
      {
        question: 'Are players ranked against each other?',
        answer:
          'No. Every player is compared only with their own baseline rating, and there is no public ranking of children. Parents see development, not a league table.'
      },
      {
        question: 'What personal details are needed for a player?',
        answer:
          'Only the player name and batch are essential. Exact date of birth and medical details are not required, and the coach can delete or export records at any time.'
      },
      {
        question: 'Which sports have six-skill assessment templates?',
        answer:
          'Templates cover twelve sports including football, basketball, cricket, tennis, badminton and athletics, each reduced to six core skills a coach can rate quickly.'
      },
      {
        question: 'Can parents see other children progress?',
        answer:
          'No. Each parent report covers only their own child and should be shared individually, never through a bulk or group message.'
      }
    ]
  },
  {
    slug: 'theory',
    tabId: 'theory',
    path: '/theory',
    navLabel: 'CBSE PE Theory',
    cardTitle: 'CBSE PE Theory 2026-27',
    cardSubtitle: 'Class 11-12 chapters & notes',
    cardButtonText: 'Open Theory',
    title: 'CBSE Class 11-12 PE Theory Notes 2026-27 | SmartPE India',
    description:
      'Free CBSE Class 11 and 12 Physical Education theory support for 2026-27: chapter notes, key terms, viva-linked concepts and question practice for PE teachers.',
    keywords:
      'CBSE PE theory 2026-27, Class 12 Physical Education notes, Class 11 PE theory, code 048 theory, SmartPE India',
    shareImage: SEO_SHARE_IMAGE_URL,
    shareImageAlt: 'SmartPE India - CBSE Class 11-12 PE Theory Notes 2026-27',
    h1: 'CBSE Class 11–12 PE Theory Support (2026–27)',
    subtitle:
      'Chapter-wise theory notes, key definitions and exam-linked concepts for Physical Education Code 048, organised for quick classroom teaching.',
    freeToolButtonLabel: 'Open Free Theory Workspace',
    freeToolTargetTab: 'theory',
    freeToolTargetHref: '#interactive-tool',
    toolSectionHeading: 'Free CBSE PE Theory Workspace',
    toolSectionHint: 'Pick a class and chapter below. Always verify against the current NCERT textbook and latest CBSE circular.',
    whatsappPrefill:
      'Hello SmartPE India, I would like help with CBSE Class 11-12 PE theory teaching for 2026-27.',
    introParagraphs: [
      'Physical Education theory for Classes 11 and 12 carries serious marks, yet many PE teachers get very few theory periods in the school timetable. Students then depend on last-minute notes, and teachers spend evenings preparing definitions, diagrams and likely questions chapter by chapter for the 2026-27 session.',
      'The SmartPE India theory workspace organises Class 11 and 12 Physical Education content by chapter so a teacher can open one topic, teach the key concepts and definitions, and connect the same material to viva questions and the practical record file. Notes are written in simple English for classroom use across India, with the important terms students must reproduce accurately in the examination hall.',
      'Theory support sits beside the other SmartPE India tools, so a teacher can move from a chapter to a lesson plan, a question paper or the thirty-mark practical award sheet without starting again in a different app. Content is guidance for teaching and revision; teachers should always verify syllabus details against the current NCERT textbook and the latest CBSE circular before examinations.'
    ],
    structuredKind: 'checklist',
    structuredHeading: 'CBSE PE Theory — What Teachers Get',
    structuredCaption: 'Chapter notes first, then viva links, question practice and practical connections.',
    checklistItems: [
      {
        title: 'Chapter-Wise Notes 2026-27',
        detail: 'Class 11 and 12 theory chapters organised for quick teaching in limited theory periods.'
      },
      {
        title: 'Key Terms and Definitions',
        detail: 'The exact definitions and terms students need for short and long examination answers.'
      },
      {
        title: 'Viva-Linked Concepts',
        detail: 'Concepts that also appear in practical viva, so theory teaching supports the thirty-mark practical.'
      },
      {
        title: 'Question Practice',
        detail: 'Move from a chapter into question paper generation for class tests and revision.'
      },
      {
        title: 'Verify With NCERT and CBSE',
        detail: 'Guidance only. Always confirm the current syllabus with the NCERT textbook and latest CBSE circular.'
      }
    ],
    disclaimer: GENERAL_INDEPENDENT_DISCLAIMER,
    applicationCategory: 'EducationalApplication',
    faqs: [
      {
        question: 'Which classes does the PE theory workspace cover?',
        answer:
          'It supports CBSE Class 11 and Class 12 Physical Education theory, Subject Code 048, for the 2026-27 session.'
      },
      {
        question: 'Is this a replacement for the NCERT textbook?',
        answer:
          'No. It is teaching and revision guidance organised chapter by chapter. Teachers and students should verify every syllabus detail against the current NCERT textbook and latest CBSE circular.'
      },
      {
        question: 'Does theory support connect to the practical examination?',
        answer:
          'Yes. Key concepts are linked to viva topics and the record file, so theory periods also prepare students for the thirty-mark practical.'
      },
      {
        question: 'Can I make a question paper from a chapter?',
        answer:
          'Yes. The same workspace includes a question paper generator for class tests and revision, with generated and template content clearly labelled.'
      },
      {
        question: 'Is the theory workspace free to open?',
        answer:
          'Yes, teachers can open and explore the theory workspace without payment. Signing in with Google saves school records securely to the teacher workspace.'
      }
    ]
  }
];

export const SEO_TOOL_PAGES_BY_SLUG: Record<SeoToolPageSlug, SeoToolPageData> =
  SEO_TOOL_PAGES.reduce((acc, page) => {
    acc[page.slug] = page;
    return acc;
  }, {} as Record<SeoToolPageSlug, SeoToolPageData>);

export const SEO_TOOL_PAGES_BY_PATH: Record<string, SeoToolPageData> =
  SEO_TOOL_PAGES.reduce((acc, page) => {
    acc[page.path] = page;
    return acc;
  }, {} as Record<string, SeoToolPageData>);

export function getRelatedSeoToolLinks(currentSlug: SeoToolPageSlug): SeoInternalLinkItem[] {
  return SEO_TOOL_PAGES.filter((p) => p.slug !== currentSlug).map((p) => ({
    slug: p.slug,
    href: p.path,
    tabId: p.tabId,
    label: p.navLabel,
    summary: p.cardSubtitle
  }));
}

export function countWords(text: string): number {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 0;
  return cleaned.split(' ').length;
}
