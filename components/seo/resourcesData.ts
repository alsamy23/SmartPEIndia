/**
 * Pure data catalog for the /resources SEO hub and its resource pages.
 * Shared across React (ResourcesPage), Express SSR (api/ssrPages.ts), and
 * build-time static prerendering (scripts/prerenderSeo.ts).
 *
 * Content rule: everything here comes from data already in this repo —
 * the viva question bank, record-file data, KHELO_PROTOCOLS, the HPE
 * compliance guide, and the lesson-planner guide. No invented norms,
 * marks, or mandates. Board-rule pages carry a verify-with-CBSE disclaimer.
 */
import { VIVA_QUESTION_BANK } from '../practical/vivaQuestionBank.ts';
import { KHELO_PROTOCOLS } from '../../utils/kheloScoring.ts';
import type { FreeDownload } from '../../utils/freeDownloads.ts';

export type ResourceSlug =
  | 'cbse-class-12-pe-viva-questions'
  | 'cbse-class-12-pe-practical-file-format'
  | 'khelo-india-fitness-test-guide'
  | 'cbse-hpe-strands-explained'
  | 'cbse-pe-lesson-plan-format';

export type ResourceCategory =
  | 'Class 12 Practical'
  | 'Khelo India'
  | 'HPE & Compliance'
  | 'Lesson Planning';

export interface ResourceSection {
  heading: string;
  paragraphs?: string[];
  list?: string[];
  table?: { headers: [string, string, string]; rows: [string, string, string][] };
  qaItems?: { question: string; answer: string }[];
}

export interface ResourcePageData {
  slug: ResourceSlug;
  path: `/resources/${ResourceSlug}`;
  category: ResourceCategory;
  cardTitle: string;
  cardSummary: string;
  title: string;
  description: string;
  keywords: string;
  h1: string;
  subtitle: string;
  introParagraphs: string[];
  sections: ResourceSection[];
  faqs: { question: string; answer: string }[];
  toolLink: { href: string; label: string; summary: string };
  downloadIds: FreeDownload['id'][];
  relatedSlugs: [ResourceSlug, ResourceSlug];
  disclaimer: string;
}

export const RESOURCES_HUB = {
  path: '/resources',
  title: 'Free Resources for PE Teachers in India | SmartPE India',
  description:
    'Free PE teacher resources for CBSE schools in India: Class 12 practical viva questions, record file format, Khelo India fitness test guide, HPE Strands 1-4 explained, lesson plan format and printable PDF downloads. No login needed.',
  keywords:
    'free resources for PE teachers India, CBSE PE viva questions, Class 12 PE practical file format, Khelo India fitness test guide, CBSE HPE strands explained, CBSE PE lesson plan format, SmartPE India',
  h1: 'Free Resources for PE Teachers in India',
  subtitle:
    'Practical file formats, viva questions, fitness test protocols, HPE guidance and printable PDFs — free, no login needed. Practical tools for PE teachers, all in one place.'
};

const BOARD_DISCLAIMER =
  'SmartPE India is an independent platform built by a PE teacher. It is not owned, endorsed, or approved by CBSE, SAI, or Khelo India. Always confirm the current year CBSE practical guidelines and your school / external examiner instructions before the exam.';

const vivaSections = (): ResourceSection[] => {
  const order: { category: string; heading: string; intro: string }[] = [
    {
      category: 'Game',
      heading: 'Game & Sports Viva Questions (with Model Answers)',
      intro:
        'The examiner usually asks about the one IOA-recognised sport or game in your record file — court dimensions, rules, fouls and skills. Prepare your own game first, then revise these common questions from other popular games.'
    },
    {
      category: 'Yoga',
      heading: 'Yoga Viva Questions (with Model Answers)',
      intro:
        'Yoga viva questions connect each asana to a lifestyle disease: procedure, benefits and contraindications. Answer from the asanas written in your own record file.'
    },
    {
      category: 'Fitness',
      heading: 'Fitness Test Viva Questions (with Model Answers)',
      intro:
        'Fitness viva questions check whether you understand what each SAI Khelo India battery test measures and how it is conducted.'
    },
    {
      category: 'General PE',
      heading: 'General PE Theory Viva Questions (with Model Answers)',
      intro:
        'Short theory questions on sports injuries, planning and tournaments are common in the viva room. Keep answers brief and to the point.'
    }
  ];
  return order.map(({ category, heading, intro }) => ({
    heading,
    paragraphs: [intro],
    qaItems: VIVA_QUESTION_BANK.filter((q) => q.category === category).map((q) => ({
      question: `${q.subCategory}: ${q.question}`,
      answer: q.expectedAnswer
    }))
  }));
};

const kheloProtocolRows: [string, string, string][] = [
  ['BMI (Body Mass Index)', KHELO_PROTOCOLS.bmi.unitLabel, KHELO_PROTOCOLS.bmi.hint],
  ['Sprint 25m / 30m / 50m', KHELO_PROTOCOLS.sprint_50m.unitLabel, 'Standing-start sprint. Lower time is better. Use the distance your ground allows and record which distance was run.'],
  ['600m Run / Walk', KHELO_PROTOCOLS.run_600m.unitLabel, KHELO_PROTOCOLS.run_600m.hint],
  ['Sit & Reach', KHELO_PROTOCOLS.sit_reach.unitLabel, 'Flexibility of hamstrings and lower back. Higher reach is better; knees stay flat.'],
  ['Partial Curl-Ups', KHELO_PROTOCOLS.curlups.unitLabel, KHELO_PROTOCOLS.curlups.hint],
  ['Push-Ups', KHELO_PROTOCOLS.pushups.unitLabel, KHELO_PROTOCOLS.pushups.hint],
  ['Plate Tapping', KHELO_PROTOCOLS.plate_tapping.unitLabel, KHELO_PROTOCOLS.plate_tapping.hint],
  ['Flamingo Balance', KHELO_PROTOCOLS.flamingo.unitLabel, KHELO_PROTOCOLS.flamingo.hint]
];

export const RESOURCE_PAGES: ResourcePageData[] = [
  {
    slug: 'cbse-class-12-pe-viva-questions',
    path: '/resources/cbse-class-12-pe-viva-questions',
    category: 'Class 12 Practical',
    cardTitle: 'Class 12 PE Viva Questions with Answers',
    cardSummary: 'Game, yoga, fitness and theory viva Q&A with model answers for the 5-mark viva voce.',
    title: 'CBSE Class 12 PE Viva Questions with Answers 2026-27 (Code 048) | SmartPE India',
    description:
      'CBSE Class 12 Physical Education viva questions with model answers: games rules, yoga asanas for lifestyle diseases, SAI fitness tests and PE theory. Free preparation guide for the 5-mark viva voce.',
    keywords:
      'CBSE Class 12 PE viva questions, physical education viva questions with answers, Code 048 viva, PE practical viva voce, SmartPE India',
    h1: 'CBSE Class 12 PE Viva Questions with Answers',
    subtitle:
      'Model answers for the 5-mark viva voce — games rules, yoga, fitness tests and PE theory, from a PE teacher who conducts these practicals.',
    introParagraphs: [
      'In the CBSE Class 12 Physical Education practical (Subject Code 048), the viva voce carries 5 of the 30 practical marks. The external examiner asks oral questions covering health, games rules, yoga benefits, and the entries in your submitted record file. Students who have actually written their file themselves usually answer well, because most questions come from their own practicals: the fitness battery, the yoga asanas for lifestyle diseases, and the one chosen game or sport.',
      'Use this page to revise area by area. First prepare your own game and your own asanas thoroughly — dimensions, rules, fouls, procedure, benefits and contraindications. Then read the common questions below so a question from another area does not surprise you. Keep viva answers short, confident and in your own words; the examiner is checking understanding, not memorised paragraphs.'
    ],
    sections: [
      {
        heading: 'How the 5-Mark Viva Fits the 30-Mark Practical',
        paragraphs: [
          'The 30 marks are split into 6 marks for the physical fitness test, 7 marks for proficiency in a chosen game or sport, 7 marks for yogic practices, 5 marks for the practical record file, and 5 marks for the viva voce. Because the viva questions follow your record file, a neat, self-written file and viva preparation go together.'
        ]
      },
      ...vivaSections(),
      {
        heading: 'Viva Preparation Tips from the Ground',
        list: [
          'Revise your record file page by page the night before — most questions start from your own diagrams, readings and asanas.',
          'Know your game court/field dimensions, equipment, rules and fouls without looking at the file.',
          'For every asana, be ready with procedure, benefits and contraindications in 3-4 lines.',
          'For every fitness test, know what component it measures, the unit, and the correct protocol (for example, partial curl-ups are counted for 30 seconds).',
          'If you do not know an answer, say so politely and attempt the related part — do not guess dimensions or rules confidently.'
        ]
      }
    ],
    faqs: [
      {
        question: 'How many marks is the viva in CBSE Class 12 PE practical?',
        answer:
          'The viva voce carries 5 marks out of the total 30 practical marks for Physical Education (Subject Code 048), alongside fitness test (6), game proficiency (7), yogic practices (7) and record file (5).'
      },
      {
        question: 'What topics are asked in the Class 12 PE viva?',
        answer:
          'Oral questions cover health, games rules, yoga benefits, fitness test protocols, and the entries in your submitted record file — your fitness battery, your yoga asanas and your chosen game.'
      },
      {
        question: 'How should I prepare for the PE viva in one day?',
        answer:
          'Revise your own record file first: your game dimensions and rules, your asanas with benefits and contraindications, and each fitness test with its unit and protocol. Then revise common questions from other areas on this page.'
      },
      {
        question: 'Is this viva question list official CBSE material?',
        answer:
          'No. SmartPE India is an independent platform built by a PE teacher and is not endorsed by CBSE. These are common preparation questions with model answers; your examiner and current CBSE guidelines are final.'
      }
    ],
    toolLink: {
      href: '/cbse-class-12-pe-practical',
      label: 'Class 12 PE Practical Tool (30 Marks)',
      summary: 'Enter fitness, game, yoga, record file and viva marks and prepare printable award sheets.'
    },
    downloadIds: ['record-file-sample'],
    relatedSlugs: ['cbse-class-12-pe-practical-file-format', 'khelo-india-fitness-test-guide'],
    disclaimer: BOARD_DISCLAIMER
  },
  {
    slug: 'cbse-class-12-pe-practical-file-format',
    path: '/resources/cbse-class-12-pe-practical-file-format',
    category: 'Class 12 Practical',
    cardTitle: 'Class 12 PE Practical File Format',
    cardSummary: 'Record file sections, index format and the 30-mark breakup (6+7+7+5+5), with a free sample PDF.',
    title: 'CBSE Class 12 PE Practical File 2026-27: Sample Pages, Index & PDF | SmartPE India',
    description:
      'Complete CBSE Class 12 PE practical file (Code 048): sample pages for cover, index, fitness tests, yoga and game, 30-mark breakup 6+7+7+5+5, viva tips and free sample PDF download.',
    keywords:
      'CBSE Class 12 PE practical file format, PE record file index format, practical file Code 048, 30 marks breakup, SmartPE India',
    h1: 'CBSE Class 12 PE Practical File — Sample Pages, Index & Free PDF',
    subtitle:
      'Cover, certificate, index and the 3 compulsory practicals — the complete record file structure for Subject Code 048, with a free sample PDF.',
    introParagraphs: [
      'The practical record file carries 5 of the 30 marks in the CBSE Class 12 Physical Education practical (Subject Code 048), and it also decides how confidently you face the viva, because examiner questions follow your file. The compulsory record file has only 3 practicals: Practical 1 — SAI Khelo India Fitness Tests Administration, Practical 2 — Yoga asanas for lifestyle diseases, and Practical 3 — One IOA recognised sport or game.',
      'This page gives the full format: first pages, index format, what to write in each practical, and a neatness checklist before submission. Download the free sample PDF and keep it beside you while writing. Sample format only — your school and external examiner instructions are final.'
    ],
    sections: [
      {
        heading: '30-Mark Breakup (6 + 7 + 7 + 5 + 5)',
        table: {
          headers: ['Practical Component', 'Maximum Marks', 'What Examiners Evaluate'],
          rows: [
            ['Physical Fitness Test (SAI Battery)', '06 Marks', 'BMI, 50m dash, 600m run/walk, sit & reach, partial curl-ups, push-ups / modified push-ups.'],
            ['Proficiency in Games & Sports', '07 Marks', 'Skill execution and rules knowledge in any one recognized IOA/CBSE sport chosen by the student.'],
            ['Yogic Practices', '07 Marks', 'Correct procedure, alignment, breathing control, and benefits of selected asanas.'],
            ['Record File (Practical File)', '05 Marks', 'Neat fitness battery write-up, lifestyle disease yoga asanas, and labelled sport diagram.'],
            ['Viva Voce', '05 Marks', 'Oral questions covering health, games rules, yoga benefits, and submitted record file entries.']
          ]
        }
      },
      {
        heading: 'Record File — First Pages',
        list: [
          'Cover page: school name and logo, subject (Physical Education, Code 048), student name, class and section, roll number, academic year.',
          'Certificate page: "This is to certify that the work in this file is the original work of ______ of Class XII, done under my guidance." with PE Teacher and Principal signature lines.',
          'Acknowledgement page (short, in your own words).',
          'Index page (format below) with page numbers filled after the file is complete.'
        ]
      },
      {
        heading: 'Index Format',
        table: {
          headers: ['S. No.', 'Practical / Topic', 'Page No. · Date · Teacher Sign'],
          rows: [
            ['1', 'Practical 1: SAI Khelo India Fitness Tests Administration', 'Fill after writing'],
            ['2', 'Practical 2: Yoga Asanas for Lifestyle Diseases', 'Fill after writing'],
            ['3', 'Practical 3: One IOA Recognised Sport / Game (write your game)', 'Fill after writing']
          ]
        },
        paragraphs: [
          'Theory and Viva Extra material (Class 12 Unit 6) is not compulsory in the record file. Old AAHPER test, Barrow test, Senior Citizen test for 5 elderly members, 400m track marking, and BMI family survey are not compulsory in the standard CBSE record file.'
        ]
      },
      {
        heading: 'What to Write in Each Practical',
        list: [
          'Practical 1 — SAI Khelo India Fitness Tests: for each test write aim, equipment, procedure, diagram or labelled figure, observation table (your readings with units), and result / fitness level. Class 4-12 group tests: BMI, partial curl-ups, push-ups (girls: modified), sit & reach, 50m dash, 600m run and walk. Class 1-3 group tests (flamingo balance, plate tapping) are written for administration understanding.',
          'Practical 2 — Yoga for Lifestyle Diseases: for each asana write name, procedure step by step, benefits, contraindications, and a neat labelled diagram. Cover asanas linked to lifestyle diseases such as obesity, diabetes, asthma and hypertension, as taught in your school.',
          'Practical 3 — One IOA Recognised Sport / Game: history in brief, court/field dimensions with labelled diagram, equipment, rules and fouls, fundamental skills, and famous players / tournaments. Examples: Football, Basketball, Volleyball, Cricket, Kho-Kho, Kabaddi, Athletics, Badminton.'
        ]
      },
      {
        heading: 'Complete File Order — Page by Page',
        list: [
          'Page 1: Cover page (school, Code 048, name, class/section, roll number, session).',
          'Page 2: Certificate with PE Teacher and Principal signature lines.',
          'Page 3: Acknowledgement in your own words.',
          'Page 4: Index — Practical 1, 2 and 3 with page numbers, date and teacher sign.',
          'Practical 1: Fitness tests — one spread per test (aim, equipment, procedure, diagram, observation table with your readings and units, result).',
          'Practical 2: Yoga — one asana per page (disease, procedure, benefits, contraindications, labelled diagram).',
          'Practical 3: Your game — history, labelled court/field diagram with dimensions, equipment, rules and fouls, fundamental skills, famous players/tournaments.',
          'Last page: Bibliography / sources and teacher remarks. Number every page.'
        ]
      },
      {
        heading: 'Viva Questions Come From This File',
        paragraphs: [
          'The 5-mark viva follows your file: fitness test aim and unit, your asana benefits and contraindications, and your game dimensions, rules and fouls. Revise your own pages first, then practise common questions on the Class 12 PE viva questions page linked below.'
        ]
      },
      {
        heading: 'Neatness Checklist Before Submission',
        list: [
          'Every diagram labelled; headings underlined; page numbers on all pages.',
          'Units written with every reading (cm, kg, seconds, repetitions).',
          'No loose sheets; file checked and signed by PE Teacher before the practical exam.',
          'Prepare viva answers from your own file: fitness tests, your game rules, your asanas.'
        ]
      }
    ],
    faqs: [
      {
        question: 'How many practicals are compulsory in the Class 12 PE record file?',
        answer:
          'The compulsory record file has only 3 practicals: Practical 1 SAI Khelo India Fitness Tests Administration, Practical 2 Yoga asanas for lifestyle diseases, and Practical 3 One IOA recognised sport or game.'
      },
      {
        question: 'How many marks is the practical record file?',
        answer:
          'The record file carries 5 marks out of 30, with fitness test 6, game proficiency 7, yogic practices 7 and viva voce 5.'
      },
      {
        question: 'What should the index page of the PE practical file contain?',
        answer:
          'Serial number, practical/topic name, page number, date and teacher signature columns, listing the 3 compulsory practicals. Fill page numbers after the file is complete.'
      },
      {
        question: 'Can I download a sample record file format free?',
        answer:
          'Yes. The free sample PDF on this page shows the 30-mark breakup, cover/certificate/index format and section guidance. It is a sample format — confirm current CBSE guidelines and your school instructions before submission.'
      }
    ],
    toolLink: {
      href: '/cbse-pe-record-file',
      label: 'CBSE PE Record File Tool',
      summary: 'Write your record file section by section with the guided SmartPE India record file workspace.'
    },
    downloadIds: ['record-file-sample'],
    relatedSlugs: ['cbse-class-12-pe-viva-questions', 'khelo-india-fitness-test-guide'],
    disclaimer: BOARD_DISCLAIMER
  },
  {
    slug: 'khelo-india-fitness-test-guide',
    path: '/resources/khelo-india-fitness-test-guide',
    category: 'Khelo India',
    cardTitle: 'Khelo India Fitness Test Guide',
    cardSummary: 'Tests, units and protocols for ages 5-18, how scoring works, and a printable score sheet.',
    title: 'Khelo India Fitness Test Guide: Tests, Units & Protocols | SmartPE India',
    description:
      'Khelo India fitness test guide for PE teachers: age groups 5-8 and 9-18, every test with correct unit and protocol (curl-ups 30 seconds, plate tapping 25 cycles), honest Not Tested scoring, free calculator and printable score sheet.',
    keywords:
      'Khelo India fitness test guide, fitness test protocols units, plate tapping 25 cycles, partial curl ups 30 seconds, flamingo balance test, SmartPE India',
    h1: 'Khelo India Fitness Test Guide for PE Teachers',
    subtitle:
      'Every test with the correct unit and protocol, age groups explained simply, and how honest scoring works — a blank test means Not Tested, never a guess.',
    introParagraphs: [
      'The Khelo India fitness battery divides school children into two clear age bands: ages 5 to 8 (Classes 1 to 3) focus on foundational body composition, balance, and limb coordination, while ages 9 to 18 (Classes 4 to 12) measure BMI alongside speed, cardiovascular endurance, flexibility, core strength, and upper-body strength. Most scoring mistakes in schools come not from the ground, but from wrong units — curl-ups counted for 60 seconds instead of 30, plate tapping entered as taps instead of seconds, or a 600m time typed as 2.45 instead of 2:45.',
      'This guide fixes one protocol per test, the same protocols our free calculator uses. Scores and percentiles come only from norm tables — never from AI estimation. A test that was not conducted stays "Not Tested" in the report; it is never estimated and never given a middle score. That honesty is what makes the report useful for parents, principals and inspection files.'
    ],
    sections: [
      {
        heading: 'Age Groups and Test Battery',
        table: {
          headers: ['Age Group / Classes', 'Battery Test Item', 'Component Measured & Unit'],
          rows: [
            ['Ages 5–8 (Classes 1–3)', 'Body Mass Index (BMI)', 'Body composition — height (cm) and weight (kg).'],
            ['Ages 5–8 (Classes 1–3)', 'Flamingo Balance Test', 'Static balance — number of falls in 60 seconds.'],
            ['Ages 5–8 (Classes 1–3)', 'Plate Tapping Test', 'Speed and coordination of limb movement — seconds for 25 cycles.'],
            ['Ages 9–18 (Classes 4–12)', '50m Standing Start & 600m Run/Walk', 'Speed and acceleration (seconds); endurance (minutes:seconds).'],
            ['Ages 9–18 (Classes 4–12)', 'Sit & Reach, Curl-Ups & Push-Ups', 'Flexibility (cm), abdominal strength (reps in 30s), upper-body strength (reps in 60s).']
          ]
        }
      },
      {
        heading: 'One Protocol per Test — Units to Record',
        paragraphs: [
          'Record exactly these units on the ground. If your school ground is compact, 25m or 30m sprint options are available in the calculator — always write which distance was run, and never compare a 25m time with 50m norms.'
        ],
        table: {
          headers: ['Test', 'Unit to Record', 'Protocol Note'],
          rows: kheloProtocolRows
        }
      },
      {
        heading: 'How Scoring Works (Honest, Deterministic)',
        list: [
          'Percentiles and ratings come only from age- and gender-wise norm tables. The same reading always gives the same score, online or offline.',
          'A missing or invalid test is shown as "Not Tested" — never estimated, never given a default middle score, and excluded from the overall summary.',
          'BMI category for children uses age-wise child (pediatric) norms, not adult cut-offs. Without age, only the BMI number is shown.',
          'Impossible entries (0 seconds sprint, negative values, text in number fields) are rejected instead of being scored.',
          'The 600m time is entered as minutes:seconds, for example 2:45 — not 2.45.',
          'SmartPE India prepares metrics and reports only; the school registers and uploads data on the government portal itself.'
        ]
      },
      {
        heading: 'Conducting the Test Day Smoothly',
        list: [
          'Print the free score sheet below and record readings with units on the ground; enter them into the calculator later in the staffroom.',
          'Keep height in cm and weight in kg ready for BMI before the running tests.',
          'Announce the protocol before each test — especially curl-ups (30 seconds) and plate tapping (seconds for 25 cycles).',
          'Leave a cell blank if a student was absent or medically exempt; the report will honestly show Not Tested.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Which age groups does the Khelo India fitness battery cover?',
        answer:
          'Ages 5 to 8 (Classes 1 to 3) take BMI, flamingo balance and plate tapping. Ages 9 to 18 (Classes 4 to 12) take BMI, 50m dash, 600m run/walk, sit & reach, partial curl-ups and push-ups or modified push-ups.'
      },
      {
        question: 'Partial curl-ups are counted for how many seconds?',
        answer:
          'Partial curl-ups are counted for 30 seconds in the protocol used here. Push-ups are counted for 60 seconds, with modified push-ups (knees on mat) for girls.'
      },
      {
        question: 'How is plate tapping recorded?',
        answer:
          'Plate tapping is recorded as seconds taken to complete 25 cycles (50 taps). Lower time is better — it is not recorded as number of taps.'
      },
      {
        question: 'What happens if a student misses one fitness test?',
        answer:
          'That test stays "Not Tested" in the report. It is never estimated and never given a default score, and the summary is calculated only from tests actually conducted.'
      },
      {
        question: 'Does SmartPE India upload fitness data to the Khelo India portal?',
        answer:
          'No. SmartPE India is an independent platform for scoring and reports only. Each school registers and uploads data on the government portal itself.'
      }
    ],
    toolLink: {
      href: '/khelo-india-fitness-test-calculator',
      label: 'Khelo India Fitness Test Calculator',
      summary: 'Enter readings with the protocols above and get instant age-wise percentiles and report cards.'
    },
    downloadIds: ['khelo-score-sheet'],
    relatedSlugs: ['cbse-class-12-pe-viva-questions', 'cbse-hpe-strands-explained'],
    disclaimer:
      'SmartPE India is an independent platform built by a PE teacher. It is not owned, endorsed, or approved by CBSE, SAI, or Khelo India. Metrics and reports only — the school must register and upload on the government portal itself. Confirm current test protocols with the latest official guidelines.'
  },
  {
    slug: 'cbse-hpe-strands-explained',
    path: '/resources/cbse-hpe-strands-explained',
    category: 'HPE & Compliance',
    cardTitle: 'CBSE HPE Strands 1-4 + SEWA Explained',
    cardSummary: 'Games, Health & Fitness, SEWA and Health Card in plain English, with inspection evidence examples.',
    title: 'CBSE HPE Strands 1-4 + SEWA Explained Simply | SmartPE India',
    description:
      'CBSE Health and Physical Education (HPE) Strands 1-4 and SEWA explained in plain English for PE teachers: what each strand covers, evidence examples for inspection files, and a free checklist PDF.',
    keywords:
      'CBSE HPE strands explained, HPE Strand 1 2 3 4, SEWA explained CBSE, health and activity card, SmartPE India',
    h1: 'CBSE HPE Strands 1–4 + SEWA Explained Simply',
    subtitle:
      'Games & Sports, Health & Fitness, SEWA and the Health Card — what each strand means on the ground and what evidence to keep ready.',
    introParagraphs: [
      'CBSE Health and Physical Education (HPE) organises school PE into four strands: Strand 1 (Games & Sports), Strand 2 (Health & Fitness), Strand 3 (SEWA — Social Empowerment through Work Education and Action), and Strand 4 (Health and Activity Card). Many schools run good games periods but struggle at inspection time because the four strands are not documented separately across the term.',
      'This page explains each strand in plain English, with the focus areas and inspection evidence examples from our HPE + SEWA guide. Use it with the free checklist PDF to plan the term and keep the PE file ready before the principal or inspection team asks.'
    ],
    sections: [
      {
        heading: 'The Four Strands at a Glance',
        table: {
          headers: ['CBSE Strand', 'Focus Areas', 'Inspection Evidence Examples'],
          rows: [
            ['Strand 1: Games & Sports', 'Athletics, team sports, indigenous games', 'Yearly PE syllabus map & dated lesson plans'],
            ['Strand 2: Health & Fitness', 'Yoga, posture, aerobics, nutrition', 'Fitness battery records & yoga schedule'],
            ['Strand 3: SEWA', 'Community health, ground upkeep, first-aid club', 'SEWA project roster, student reflection & hours sheet'],
            ['Strand 4: Health & Activity Card', 'Annual BMI, fitness scores, attendance', 'Digital or printed individual Student Health Cards']
          ]
        },
        paragraphs: [
          'Our planning matrix gives roughly 50% of PE time to Strand 1 Games & Sports, about 25% to Strand 2 Health & Fitness and about 25% to Strand 3 SEWA, with Strand 4 Health Cards maintained through the year. Treat this as a planning guide for balancing the term, and verify period allocation with the latest CBSE circular and your school policy.'
        ]
      },
      {
        heading: 'Strand 1: Games & Sports',
        paragraphs: [
          'Strand 1 is the playing strand: athletics, team games such as football, basketball, kho-kho and kabaddi, and indigenous play. Evidence is your yearly PE syllabus map and dated lesson plans showing progression across Term 1 and Term 2, not just a list of games played.'
        ]
      },
      {
        heading: 'Strand 2: Health & Fitness',
        paragraphs: [
          'Strand 2 covers yoga asanas, pranayama, mass PT, nutrition awareness and injury first aid. Keep the yoga schedule and fitness battery records together so the strand is visible as planned teaching, not occasional activity.'
        ]
      },
      {
        heading: 'Strand 3: SEWA',
        paragraphs: [
          'SEWA (Social Empowerment through Work Education and Action) is the service strand: student house duties, hygiene drives, sports day volunteering, peer safety, campus first-aid squad, clean playground drive and peer fitness mentors are practical school examples. For each project, keep the project title, hours logged, student reflection, and PE teacher/principal sign-off.'
        ]
      },
      {
        heading: 'Strand 4: Health and Activity Card',
        paragraphs: [
          'Strand 4 is the record strand: ongoing height/weight and BMI, vision/posture notes and the Khelo India battery log for every student. When fitness tests are recorded regularly, the Health & Activity Card builds itself from real readings instead of being filled in a hurry before inspection.'
        ]
      },
      {
        heading: 'Keeping the HPE File Inspection-Ready',
        list: [
          'Syllabus map, lesson plans, fitness records, SEWA log and sample Health Cards in one PE file.',
          'Sports achievements, circulars received, and action-taken notes filed with dates.',
          'Term-wise strand balance visible: games, health & fitness and SEWA all appear across the term.',
          'Download the free HPE + SEWA checklist PDF below and tick items as the term progresses.'
        ]
      }
    ],
    faqs: [
      {
        question: 'What are the 4 CBSE HPE strands?',
        answer:
          'Strand 1 (Games & Sports), Strand 2 (Health & Fitness), Strand 3 (SEWA — Social Empowerment through Work Education and Action), and Strand 4 (Health and Activity Card).'
      },
      {
        question: 'What is SEWA in CBSE schools?',
        answer:
          'SEWA is Social Empowerment through Work Education and Action — student service projects such as hygiene drives, sports day volunteering, first-aid squad and peer fitness mentoring, recorded with hours, reflection and teacher sign-off.'
      },
      {
        question: 'What evidence should a school keep for HPE inspection?',
        answer:
          'Yearly PE syllabus map and dated lesson plans, fitness battery records and yoga schedule, SEWA project roster with hours and reflections, and individual Student Health & Activity Cards.'
      },
      {
        question: 'Is there a free HPE checklist I can print?',
        answer:
          'Yes. The free CBSE HPE Strands 1-4 + SEWA Checklist PDF on this page can be printed and ticked through the term. Verify period allocation and record requirements with the latest CBSE circular and your school policy.'
      }
    ],
    toolLink: {
      href: '/compliance',
      label: 'HPE + SEWA Compliance Guide',
      summary: 'Check strand coverage, SEWA logs and Health Card readiness for your school.'
    },
    downloadIds: ['hpe-checklist'],
    relatedSlugs: ['khelo-india-fitness-test-guide', 'cbse-pe-lesson-plan-format'],
    disclaimer:
      'Planning guidance prepared by SmartPE India from the CBSE Mainstreaming HPE framework as described on this website. Period allocation and record requirements can change — always verify with the latest CBSE circular and your school policy. SmartPE India is not owned, endorsed or approved by CBSE.'
  },
  {
    slug: 'cbse-pe-lesson-plan-format',
    path: '/resources/cbse-pe-lesson-plan-format',
    category: 'Lesson Planning',
    cardTitle: 'CBSE PE Lesson Plan Format',
    cardSummary: '40-minute period sections and timings — warm-up, skill, game, cool-down — with a sample plan.',
    title: 'CBSE PE Lesson Plan Format for 40-Minute Period | SmartPE India',
    description:
      'CBSE PE lesson plan format explained: warm-up, skill teaching, small-sided game, cool-down, safety and strand mapping with minute-wise timings for a 40-minute period, plus a free 60-second lesson planner.',
    keywords:
      'CBSE PE lesson plan format, physical education lesson plan format, 40 minute PE period plan, warm up skill game cool down, SmartPE India',
    h1: 'CBSE PE Lesson Plan Format (40-Minute Period)',
    subtitle:
      'The sections every PE lesson plan register needs — with minute-wise timings from a real Class 8 sample plan. Understand the format, then make a plan in 60 seconds.',
    introParagraphs: [
      'A good CBSE PE lesson plan is not a long essay. It is a one-page period sheet that any PE teacher — including a substitute — can pick up and teach from: class and strand, equipment, minute-wise activity split, teaching cues, safety notes, and how learning will be checked. PE teachers handling back-to-back ground periods across Classes 1 to 12 need this format to be quick to write and easy to show during principal checks and inspections.',
      'Below is the format our free lesson planner generates: a structured 40-minute plan with warm-up, main skill progression, small-sided lead-up game, cool-down and rubric, mapped to CBSE HPE Strands 1 to 4. Timings come from our sample Class 8 football plan; adjust the split for 45-minute periods or younger classes.'
    ],
    sections: [
      {
        heading: 'Sections of a CBSE PE Lesson Plan',
        list: [
          'Header: class, board, strand (Games & Sports / Health & Fitness / SEWA / Health Card outcome), period duration, date and teacher name.',
          'Equipment list: only what is actually available in your sports room — cones, balls, bibs, mats, whistle, stopwatch.',
          'Learning outcome: one observable outcome for the period, for example inside-foot passing control in pairs.',
          'Warm-up: dynamic, related to the main skill — not only running rounds.',
          'Main skill teaching: demonstration, 2-3 teaching cues, practice formation for large batches with minimum waiting lines.',
          'Lead-up / small-sided game: the skill applied in a game situation with modified rules.',
          'Cool-down and review: breathing recovery, stretching, quick recap questions.',
          'Safety notes: surface check, hydration breaks, heat precautions, non-contact modifications for large batches.',
          'Assessment rubric: a simple 3-level checklist the teacher can mark during the game.'
        ]
      },
      {
        heading: 'Sample Timing Split — Class 8 Football (40 Minutes)',
        table: {
          headers: ['Phase', 'Time', 'Activity & Coaching Cues'],
          rows: [
            ['Dynamic Warm-Up', '0–7 min (7 mins)', 'Dynamic jogging lanes, hip openers, ankle skips, ball-tap relay.'],
            ['Main Skill Progression', '7–22 min (15 mins)', 'Inside-foot push pass in pairs at 8m distance; 3 teaching cues — plant foot, locked ankle, follow-through.'],
            ['Lead-Up Game', '22–34 min (12 mins)', '4v4 end-zone keep-ball across two simultaneous half-ground grids (40-student batch).'],
            ['Cool-Down & Rubric', '34–40 min (6 mins)', 'Quadriceps/hamstring hold, breathing recovery, hydration, 3-level control checklist for roll log.']
          ]
        },
        paragraphs: [
          'Sample details: Class 8, CBSE Strand 1 (Games & Sports), equipment 8 cones, 4 footballs, 10 bibs and whistle for a 40-student batch. The same split scales to other sports — keep the game segment the longest after skill teaching so students get maximum active touches.'
        ]
      },
      {
        heading: 'Mapping the Plan to HPE Strands',
        paragraphs: [
          'Write the strand on every plan: Strand 1 for games and sports units, Strand 2 for yoga, fitness and health topics, Strand 3 when students take SEWA roles such as peer leaders or equipment managers, and Strand 4 when fitness readings feed the Health & Activity Card. Over a term, the register then shows balanced strand coverage for inspection.'
        ]
      },
      {
        heading: 'Make the Plan in 60 Seconds',
        paragraphs: [
          'In the free SmartPE India lesson planner you pick board, class from Grade 1 to 12, sport or yoga unit, period duration and available equipment. Within 60 seconds you get the complete period sheet in this format — time-split warm-up, progressive skill cues, small-sided game, cool-down, safety notes and strand mapping — ready to download as PDF or Word for the inspection register. Five lesson plans are free without login.'
        ]
      }
    ],
    faqs: [
      {
        question: 'What is the format of a CBSE PE lesson plan?',
        answer:
          'Header with class, strand and equipment, learning outcome, warm-up, main skill teaching with cues, small-sided lead-up game, cool-down and review, safety notes, and a simple assessment rubric — with minute-wise timings for the period.'
      },
      {
        question: 'How should a 40-minute PE period be divided?',
        answer:
          'In our sample Class 8 plan: warm-up 7 minutes, main skill 15 minutes, lead-up game 12 minutes, cool-down and rubric 6 minutes. Adjust for 45-minute periods, age group and weather.'
      },
      {
        question: 'Does the lesson planner work for Class 1 to Class 12?',
        answer:
          'Yes. Select any grade from Class 1 to Class 12 with CBSE, ICSE or State Board, and the plan adapts language, drill complexity and motor outcomes to that age group. Five plans are free without login.'
      },
      {
        question: 'Can I plan with very little equipment?',
        answer:
          'Yes. Tick only the equipment available in your store room; formations and station rotations adapt so 40+ students stay active with minimal gear.'
      }
    ],
    toolLink: {
      href: '/cbse-pe-lesson-planner',
      label: 'CBSE PE Lesson Planner — Free',
      summary: 'Generate a complete 40-minute plan in this format in 60 seconds. 5 free plans, no login needed.'
    },
    downloadIds: [],
    relatedSlugs: ['cbse-hpe-strands-explained', 'khelo-india-fitness-test-guide'],
    disclaimer:
      'SmartPE India is an independent platform built by a PE teacher. It is not owned, endorsed, or approved by CBSE. Adapt timings, activities and safety measures to your class, ground, weather and school policy.'
  }
];

export const RESOURCE_PAGES_BY_SLUG: Record<ResourceSlug, ResourcePageData> =
  RESOURCE_PAGES.reduce(
    (acc, page) => {
      acc[page.slug] = page;
      return acc;
    },
    {} as Record<ResourceSlug, ResourcePageData>
  );

/** Department guide pages linked from the resources hub and site footer. */
export const DEPARTMENT_GUIDE_LINKS: { href: string; label: string; summary: string }[] = [
  {
    href: '/cbse-physical-education',
    label: 'CBSE Physical Education Department Guide',
    summary:
      'Complete CBSE PE department guide: HPE Strands 1-4, lesson planning, 30-mark practicals and inspection-ready reports.'
  },
  {
    href: '/physical-education-assessment',
    label: 'Physical Education Assessment & Report Cards',
    summary:
      'Student fitness reports, practical 30-mark registers and parent progress cards for CBSE schools.'
  }
];

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'Class 12 Practical',
  'Khelo India',
  'HPE & Compliance',
  'Lesson Planning'
];

/** Related resource slugs for existing tool/guide pages (internal linking). */
export const RELATED_RESOURCES_BY_PAGE: Record<string, ResourceSlug[]> = {
  'cbse-class-12-pe-practical': ['cbse-class-12-pe-viva-questions', 'cbse-class-12-pe-practical-file-format'],
  'cbse-pe-record-file': ['cbse-class-12-pe-practical-file-format', 'cbse-class-12-pe-viva-questions'],
  'khelo-india-fitness-test-calculator': ['khelo-india-fitness-test-guide'],
  'cbse-pe-lesson-planner': ['cbse-pe-lesson-plan-format'],
  compliance: ['cbse-hpe-strands-explained', 'cbse-pe-lesson-plan-format'],
  'cbse-physical-education': ['cbse-hpe-strands-explained', 'cbse-pe-lesson-plan-format'],
  'physical-education-assessment': ['khelo-india-fitness-test-guide', 'cbse-class-12-pe-practical-file-format'],
  'principal-dashboard': ['cbse-hpe-strands-explained'],
  'subscription-plans': ['cbse-pe-lesson-plan-format'],
  khelo: ['khelo-india-fitness-test-guide'],
  'cbse-practical': ['cbse-class-12-pe-viva-questions', 'cbse-class-12-pe-practical-file-format'],
  planner: ['cbse-pe-lesson-plan-format']
};
