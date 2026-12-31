/**
 * CBSE PE Practical — External Examiner Mode (local-only MVP).
 *
 * An external examiner visiting another school does not have that school's
 * register. They get batches of 30 (CBSE batch size; 100/200 students =
 * several batches), often only a printed name list, and must assess:
 * Fitness 6 + Yoga 7 + Game skill 7 + Record File 5 + Viva 5 = 30.
 *
 * Privacy: everything here is plain data for the examiner's own device.
 * Nothing is sent to a server, AI or analytics. Marks are confidential —
 * CBSE says practical marks must not be disclosed to students, and the
 * final upload happens on Pariksha Sangam by the external examiner.
 */

export const EXAMINER_BATCH_SIZE = 30;
export const EXAMINER_TOTAL_OPTIONS = [30, 60, 90, 100, 120, 150, 200] as const;

export interface ExaminerStudent {
  /** Slot number inside the whole visit: 1..total. Stable even if name blank. */
  slot: number;
  name: string;
  roll: string;
  specialization: string;
  absent: boolean;
  fitness: number | null;
  yoga: number | null;
  game: number | null;
  record: number | null;
  viva: number | null;
  vivaQuestions: string[];
  /** Model answer / marking points for each viva question (same order). */
  vivaAnswers?: string[];
  vivaCorrect: boolean[];
}

export const EXAMINER_COMPONENTS = [
  { field: 'fitness', label: 'Fitness Test', max: 6 },
  { field: 'yoga', label: 'Yogic Practices', max: 7 },
  { field: 'game', label: 'Game Skill', max: 7 },
  { field: 'record', label: 'Record File', max: 5 },
  { field: 'viva', label: 'Viva Voce', max: 5 },
] as const;

export type ExaminerField = (typeof EXAMINER_COMPONENTS)[number]['field'];

export const EXAMINER_GAMES = [
  'Football', 'Basketball', 'Volleyball', 'Cricket', 'Badminton',
  'Table Tennis', 'Handball', 'Hockey', 'Kabaddi', 'Kho-Kho',
  'Athletics (Track & Field)', 'Swimming', 'Tennis', 'Archery',
  'Boxing', 'Judo', 'Taekwondo', 'Wrestling', 'Weightlifting',
  'Gymnastics', 'Yoga', 'Chess', 'Skating', 'Shooting',
  'Bocce / Boccia (CWSN)', 'Sitting Volleyball (CWSN)', 'Wheelchair Basketball (CWSN)',
  'Blind Cricket (CWSN)', 'Goalball (CWSN)', 'Unified Football (CWSN)', 'Other IOA Sport',
] as const;

export const createExaminerSlots = (total: number): ExaminerStudent[] =>
  Array.from({ length: Math.max(1, Math.min(500, Math.floor(total) || 30)) }, (_, i) => ({
    slot: i + 1, name: '', roll: '', specialization: '', absent: false,
    fitness: null, yoga: null, game: null, record: null, viva: null,
    vivaQuestions: [], vivaAnswers: [], vivaCorrect: [],
  }));

/** Batches of 30: 100 students -> [1-30, 31-60, 61-90, 91-100]. */
export const examinerBatches = (total: number): { batch: number; from: number; to: number }[] => {
  const out = [];
  for (let from = 1, batch = 1; from <= total; from += EXAMINER_BATCH_SIZE, batch++) {
    out.push({ batch, from, to: Math.min(total, from + EXAMINER_BATCH_SIZE - 1) });
  }
  return out;
};

/**
 * Parse a pasted name list. Accepts "1. Name", "12) Name, Roll", CSV-ish
 * "Name,12345678", tab separated, plain names. Returns name+roll pairs in
 * order; blank/header lines skipped. Roll = trailing long number or the
 * field after a comma/tab when it looks like a roll/admission number.
 */
export const parseExaminerNameList = (text: string): { name: string; roll: string }[] => {
  const out: { name: string; roll: string }[] = [];
  for (const rawLine of String(text || '').split(/\r?\n/)) {
    let line = rawLine.trim().replace(/^[-•*]\s*/, '');
    if (!line) continue;
    if (/^(s\.?\s*no|serial|roll|name of|student name|admission)/i.test(line) && !/\d{4,}/.test(line)) continue;
    // Leading serial number "1." / "12)" / "3 -"
    line = line.replace(/^\d{1,3}\s*[.)\-–]\s*/, '');
    const parts = line.split(/[\t,;|]/).map(p => p.trim()).filter(Boolean);
    if (!parts.length) continue;
    let name = parts[0];
    let roll = '';
    for (const part of parts.slice(1)) {
      if (/^[A-Za-z0-9/-]{3,}$/.test(part) && /\d/.test(part)) { roll = part; break; }
    }
    if (!roll) {
      const m = name.match(/^(.*?)\s+(\d{4,})$/);
      if (m) { name = m[1].trim(); roll = m[2]; }
    }
    name = name.replace(/\s{2,}/g, ' ').trim();
    if (name && /[A-Za-z]/.test(name)) out.push({ name, roll });
  }
  return out;
};

/** Fill slots from a parsed list without touching marks already entered. */
export const applyNameList = (
  students: ExaminerStudent[],
  list: { name: string; roll: string }[],
  startSlot = 1,
): ExaminerStudent[] =>
  students.map(s => {
    const item = list[s.slot - startSlot];
    return item ? { ...s, name: item.name, roll: item.roll || s.roll } : s;
  });

export const examinerTotal = (s: ExaminerStudent): number | null => {
  if (s.absent) return null;
  const vals = EXAMINER_COMPONENTS.map(c => s[c.field]);
  if (vals.some(v => v === null || v === undefined)) return null;
  return Math.round(vals.reduce<number>((a, b) => a + (b as number), 0) * 100) / 100;
};

/** CBSE upload is whole marks; fractional total rounds up to next whole. */
export const examinerUploadMarks = (s: ExaminerStudent): number | null => {
  const t = examinerTotal(s);
  return t === null ? null : Math.ceil(t);
};

export const examinerProgress = (students: ExaminerStudent[]) => {
  const done = students.filter(s => s.absent || examinerTotal(s) !== null).length;
  const partial = students.filter(s =>
    !s.absent && examinerTotal(s) === null &&
    EXAMINER_COMPONENTS.some(c => s[c.field] !== null)).length;
  return { total: students.length, done, partial, pending: students.length - done };
};

/* ------------------------------------------------------------------ */
/* Viva question generator: 5 per student, never repeated in a batch.  */
/* Mixed viva: Q1-2 specialization game, Q3 yoga, Q4 record/chapter,   */
/* Q5 general/fitness.                                                  */
/* Deterministic facet rotation gives 150+ unique questions even when  */
/* all 30 students in a batch choose the same game.                    */
/* ------------------------------------------------------------------ */

const GAME_FACETS: Record<string, string[]> = {
  default: [
    'the playing area / court dimensions and markings',
    'the equipment specifications (size, weight, material)',
    'two important rules and the penalty for breaking each',
    'the basic skills and how you would demonstrate one',
    'five terminologies used in the game with meaning',
    'the scoring system and how a winner is decided',
    'the number of players, substitutes and officials',
    'one attacking and one defensive strategy / formation',
    'common fouls or faults and how play restarts',
    'the warm-up and fitness components most needed',
    'common injuries in this game and their prevention',
    'how a tournament fixture for this game is drawn',
    'the history / governing body (IOA-recognised federation)',
    'training drills to improve one weak skill',
    'the role of the captain and the officials’ signals',
  ],
};

const GAME_ANGLES = [
  'Explain', 'State and justify', 'Compare and explain', 'Describe with an example',
  'What happens if a player breaks the rule about', 'How would you teach a beginner',
  'Give the exact figures for', 'Why is it important to know',
];

const RECORD_QUESTIONS = [
  'Show your record file: how did you administer the SAI Khelo India fitness test?',
  'In your record file, which two asanas did you write for diabetes? Give one contraindication.',
  'Explain the labelled diagram of your game in the record file — name three markings.',
  'Which lifestyle disease did you find hardest to write asanas for, and why?',
  'In your record file, how did you record the fitness test scores of your class?',
  'Name the terminologies page of your record file — define any two terms.',
  'What procedure did you follow for one asana in your record file?',
  'In your record file, how is the Brockport test different from the SAI Khelo India test?',
  'Show the skills page of your game — which skill needs most practice and why?',
  'In your record file, what benefits and contraindications did you write for asanas for obesity?',
  'In your record file, how did you measure flexibility in the fitness test administration?',
  'Explain one rule and one skill from the game section of your record file.',
];

const GENERAL_QUESTIONS = [
  'What does the SAI Khelo India fitness test measure? Name any three tests.',
  'Which asana helps in asthma, and what is its contraindication?',
  'What is BMI and how is it calculated?',
  'Explain the PRICE protocol for a sports injury.',
  'What is the difference between health-related and skill-related fitness?',
  'Name two asanas for hypertension and their benefits.',
  'What is a bye in a knockout tournament? How is it calculated?',
  'Explain one principle of training (overload / progression / specificity).',
  'What are the components of a balanced diet for a sportsperson?',
  'How does yoga help in controlling obesity?',
  'What is the difference between static and dynamic equilibrium?',
  'Name the fitness test for upper-body strength and its protocol.',
  'What is meant by menstrual dysfunction / Female Athlete Triad?',
  'Explain any two postural deformities and corrective exercises.',
  'What is periodisation in sports training?',
  'How do you calculate the number of matches in a league tournament?',
];

const YOGA_QUESTIONS = [
  'Which asana is best for diabetes? Give procedure and one contraindication.',
  'Name two asanas for obesity and their benefits.',
  'Which asanas help in asthma? Why?',
  'Name two asanas for hypertension. What precaution is needed?',
  'Which asana helps in back pain? Give one contraindication.',
  'What is the difference between asana and exercise?',
  'Explain Surya Namaskar — how many steps and one benefit.',
  'Which asana improves concentration for students? How?',
  'Name two meditative asanas and their benefits.',
  'What precautions should be taken before yogic practices?',
  'Which asana is good for digestion? Give its procedure.',
  'Explain Kapalabhati — benefit and who should avoid it.',
];
const YOGA_ANSWERS = [
  'Mandukasana / Ardha Matsyendrasana / Bhujangasana. Accept correct procedure; contraindication: pregnancy, spinal injury, ulcer, recent abdominal surgery.',
  'Any two: Paschimottanasana, Ardha Matsyendrasana, Trikonasana, Kapalabhati. Benefits: metabolism, digestion, abdominal fat reduction.',
  'Gomukhasana, Sukhasana, Matsyasana, Bhujangasana — expand chest, improve lung capacity, calm breathing.',
  'Sukhasana, Shavasana, Gomukhasana, Ardha Chakrasana. Precaution: avoid inverted/forceful asanas, stop if dizzy.',
  'Bhujangasana / Makarasana / Shalabhasana. Contraindication: severe spinal injury, pregnancy, recent surgery.',
  'Asana: slow, steady posture with breathing and relaxation. Exercise: fast, repetitive, muscle fatigue focused.',
  '12 steps (positions) in sequence; benefit: whole-body flexibility, strength, circulation, concentration.',
  'Sukhasana / Padmasana / Vajrasana with deep breathing — calms mind, improves focus.',
  'Padmasana, Sukhasana, Vajrasana, Siddhasana. Benefits: posture, calm mind, breathing control.',
  'Empty stomach, clean airy place, loose dress, warm-up, no force, stop if pain/dizziness, learn from teacher.',
  'Vajrasana (after food) / Pawanmuktasana / Mandukasana. Accept correct procedure and breathing.',
  'Forceful exhalation pranayama; benefit: lungs, metabolism, concentration. Avoid: hypertension, heart disease, pregnancy, hernia.',
];

/* Model answers / marking points — examiner sees answer only on tap. */
const RECORD_ANSWERS = [
  'Accept: tests conducted item-wise (BMI, 50m, 600m, Sit & Reach, Partial Curl-Up 30s, Push-Ups/Modified), proper warm-up, recording sheet, age/sex norms used.',
  'Any two: Mandukasana, Ardha Matsyendrasana, Bhujangasana, Paschimottanasana, Kapalabhati (as per textbook). Contraindication e.g. pregnancy, spinal injury, ulcer, recent abdominal surgery.',
  'Accept correct labelled markings of their game (boundary, centre, key zones/areas) matching the diagram in the file.',
  'Accept any lifestyle disease (diabetes, obesity, asthma, hypertension, back pain) with a sensible reason and correct asanas named.',
  'Accept: name/roll, test-wise raw score, unit, norm/grade, date and class recorded neatly; blank = not tested, not zero.',
  'Accept any two correct terms from their file with correct meaning.',
  'Accept correct starting position, steps, hold, breathing and relaxation for the named asana.',
  'SAI Khelo: general school fitness items. Brockport: for CWSN, any 4 of 27 items, one per component, adapted to disability.',
  'Accept one real skill of their game, why it is difficult, and one drill to improve it.',
  'Benefits: improves metabolism/digestion, reduces abdominal fat. Contraindications: pregnancy, hernia, spinal/back injury, recent surgery.',
  'Sit & Reach test: sit with legs straight, reach forward on the box/scale; distance in cm, best of trials recorded.',
  'Accept one correct rule and one correct skill from their game section, explained clearly.',
];

const GENERAL_ANSWERS = [
  'Health-related fitness of school children. Any three: BMI, 50m speed, 600m run/walk, Sit & Reach, Partial Curl-Up, Push-Ups/Modified Push-Ups.',
  'Gomukhasana / Sukhasana / Matsyasana / Bhujangasana. Contraindication: severe attack, recent surgery, pregnancy (as applicable) — stop if breathless.',
  'BMI = weight (kg) ÷ height (m)². Used to judge underweight / normal / overweight for age and sex.',
  'Protection, Rest, Ice, Compression, Elevation — first aid for soft-tissue sports injury; refer if severe.',
  'Health-related: strength, endurance, flexibility, body composition. Skill-related: speed, agility, balance, coordination, power, reaction time.',
  'Any two: Sukhasana, Shavasana, Gomukhasana, Ardha Chakrasana, Uttan Mandukasana. Benefit: calms nervous system, helps control BP.',
  'Bye = team advances without playing first round. Byes = next power of 2 − number of teams.',
  'Overload: load more than normal. Progression: increase gradually. Specificity: train the exact muscle/skill needed.',
  'Carbohydrate for energy, protein for repair, fats, vitamins, minerals, fibre and water — in balanced proportion.',
  'Asanas improve metabolism, digestion and activity level and reduce stress eating; with diet control helps weight loss.',
  'Static: body at rest (e.g. handstand hold). Dynamic: balance while moving (e.g. running, gymnastics beam walk).',
  'Push-Ups (boys) / Modified Push-Ups (girls): maximum correct repetitions in 60 seconds, body straight.',
  'Low energy availability + menstrual disturbance + low bone density in female athletes; needs medical/nutrition care.',
  'Any two: Kyphosis, Lordosis, Scoliosis, Flat foot, Knock knees, Bow legs — with matching corrective exercise.',
  'Planned division of training year into phases (preparatory, competition, transition) to peak at the right time.',
  'League matches = N(N−1)/2, where N = number of teams.',
];

/** Quick facts for common games so answer keys carry real figures. */
const GAME_FACTS: Record<string, { area: string; players: string; scoring: string; skills: string; terms: string }> = {
  Football: { area: '105m × 68m (international), penalty spot 11m, goal 7.32m × 2.44m', players: '11 a side + substitutes, referee + 2 assistants', scoring: 'Goal = ball fully crosses goal line between posts; most goals wins', skills: 'Passing, dribbling, shooting, heading, tackling, goalkeeping', terms: 'Offside, corner, free kick, penalty, throw-in, handball' },
  Basketball: { area: '28m × 15m, rim 3.05m high', players: '5 a side, 7 substitutes', scoring: 'Field goal 2 pts, beyond arc 3 pts, free throw 1 pt', skills: 'Dribbling, passing, shooting, lay-up, rebounding, defence', terms: 'Travelling, double dribble, foul, shot clock 24s, three-second rule' },
  Volleyball: { area: '18m × 9m, net 2.43m men / 2.24m women', players: '6 a side + libero', scoring: 'Rally point, best of 5 sets, 25 pts (15 in 5th), 2-pt lead', skills: 'Service, passing, setting, spiking, blocking, digging', terms: 'Libero, rotation, fault, rally, set, spike' },
  Cricket: { area: 'Pitch 20.12m (22 yards), creases marked both ends', players: '11 a side', scoring: 'Runs; dismissal: bowled, caught, LBW, run out, stumped etc.', skills: 'Batting, bowling, fielding, wicket-keeping, running between wickets', terms: 'LBW, maiden, Yorker, googly, follow-on, declaration' },
  Badminton: { area: '13.4m × 6.1m doubles, net 1.55m at posts', players: 'Singles or doubles', scoring: 'Rally point, best of 3 games to 21, 2-pt lead, cap 30', skills: 'Clear, drop, smash, net shot, drive, footwork', terms: 'Let, fault, rally, deuce/setting, shuttle, service court' },
  'Table Tennis': { area: 'Table 2.74m × 1.525m, net 15.25cm', players: 'Singles or doubles', scoring: 'Best of 5/7 games to 11 pts, 2-pt lead', skills: 'Serve, forehand/backhand drive, push, chop, smash, spin', terms: 'Let, rally, spin, edge ball, deuce, expedite' },
  Handball: { area: '40m × 20m, goal 3m × 2m', players: '7 a side (6 + goalkeeper)', scoring: 'Goal from outside 6m line; most goals wins', skills: 'Passing, catching, dribbling, shooting, goalkeeping', terms: 'Free throw, 7m throw, passive play, steps rule' },
  Hockey: { area: '91.4m × 55m, shooting circle 14.63m radius', players: '11 a side', scoring: 'Goal only from inside shooting circle', skills: 'Dribbling, pushing, hitting, flicking, tackling, goalkeeping', terms: 'Penalty corner, penalty stroke, bully, scoop, green/yellow card' },
  Kabaddi: { area: '13m × 10m men, 12m × 8m women', players: '7 a side', scoring: 'Raid touch point, bonus line point, all-out extra points', skills: 'Raid, toe touch, hand touch, ankle hold, chain tackle', terms: 'Baulk line, bonus line, lobby, super raid, all-out' },
  'Kho-Kho': { area: '27m × 16m, two poles, cross lanes', players: '9 chasers on field', scoring: 'Point per runner out; innings timed', skills: 'Chasing, dodging, pole dive, giving kho, running', terms: 'Chaser, runner, kho, pole, cross lane, foul' },
  Tennis: { area: '23.77m × 8.23m singles, net 0.914m centre', players: 'Singles or doubles', scoring: '15-30-40-game, 6 games a set, tie-break at 6-6', skills: 'Serve, forehand, backhand, volley, smash, footwork', terms: 'Ace, deuce, advantage, let, break point, rally' },
  'Athletics (Track & Field)': { area: 'Standard track 400m, lanes 1.22m wide', players: 'Individual events; officials: starter, timekeepers, judges', scoring: 'Time/distance/height; photo-finish for close races', skills: 'Sprint start, hurdling, jumping, throwing technique', terms: 'False start, baton exchange zone, foul jump, wind reading' },
};

const facetAnswer = (game: string, facet: string): string => {
  const f = GAME_FACTS[game];
  if (facet.startsWith('the playing area')) return f ? `Accept: ${f.area}.` : 'Accept exact length × width and main markings/zones of the playing area.';
  if (facet.startsWith('the equipment')) return 'Accept correct size, weight and material of main equipment (ball/racket etc.) as per rules.';
  if (facet.startsWith('two important rules')) return 'Accept any two correct rules with correct penalty/restart for breaking each.';
  if (facet.startsWith('the basic skills')) return f ? `Accept any three: ${f.skills}; one demonstrated with correct technique.` : 'Accept three basic skills; one demonstrated with correct technique.';
  if (facet.startsWith('five terminologies')) return f ? `Accept any five with meaning: ${f.terms}.` : 'Accept any five correct terms with correct meaning.';
  if (facet.startsWith('the scoring')) return f ? `Accept: ${f.scoring}.` : 'Accept correct scoring method and how the winner is decided.';
  if (facet.startsWith('the number of players')) return f ? `Accept: ${f.players}.` : 'Accept correct players on field, substitutes and officials.';
  if (facet.startsWith('one attacking')) return 'Accept one named attacking and one defensive strategy/formation with purpose.';
  if (facet.startsWith('common fouls')) return 'Accept two common fouls/faults with correct restart/penalty.';
  if (facet.startsWith('the warm-up')) return 'Accept general + specific warm-up and main fitness components (speed/strength/endurance/agility as suitable).';
  if (facet.startsWith('common injuries')) return 'Accept two common injuries, cause and prevention (warm-up, technique, protective gear, conditioning).';
  if (facet.startsWith('how a tournament fixture')) return 'Accept knockout/league fixture steps: byes = next power of 2 − teams, seeding, rounds.';
  if (facet.startsWith('the history')) return 'Accept origin country/period and IOA-recognised national federation of the game.';
  if (facet.startsWith('training drills')) return 'Accept one weak skill with two progressive drills and safety points.';
  if (facet.startsWith('the role of the captain')) return 'Accept captain duties (toss, team conduct, communication) and two official signals.';
  return 'Accept correct points from the record file / textbook for this game.';
};

export interface VivaQA { question: string; answer: string }

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
};

/**
 * Generate 5 viva questions for one student. `usedInBatch` holds every
 * question already given in this batch — generated questions avoid it, so
 * no two students in a batch hear the same question. Deterministic for a
 * given (batchSeed, slot, specialization, used set size) so re-opening a
 * student shows the same set once saved.
 */
export const generateVivaQA = (
  specialization: string,
  slot: number,
  usedInBatch: ReadonlySet<string>,
  batchSeed = 'batch',
): VivaQA[] => {
  const game = (specialization || '').trim() || 'your chosen game';
  const facets = GAME_FACETS[game] || GAME_FACETS.default;
  const used = new Set(usedInBatch);
  const pick = (pool: VivaQA[], salt: string): VivaQA => {
    const start = hash(`${batchSeed}|${slot}|${game}|${salt}`) % pool.length;
    for (let i = 0; i < pool.length; i++) {
      const item = pool[(start + i) % pool.length];
      if (!used.has(item.question)) { used.add(item.question); return item; }
    }
    let n = 2;
    let q = `${pool[start].question} (follow-up ${n})`;
    while (used.has(q)) { n++; q = `${pool[start].question} (follow-up ${n})`; }
    used.add(q);
    return { question: q, answer: pool[start].answer };
  };

  const gamePool: VivaQA[] = [];
  for (const angle of GAME_ANGLES) {
    for (const facet of facets) {
      gamePool.push({
        question: angle.endsWith('about') || angle.endsWith('beginner') || angle.endsWith('for') || angle.endsWith('know')
          ? `${angle} ${facet} in ${game}?`
          : `${angle} ${facet} in ${game}.`,
        answer: facetAnswer(game, facet),
      });
    }
  }
  return [
    pick(gamePool, 'g1'),
    pick(gamePool, 'g2'),
    pick(YOGA_QUESTIONS.map((question, i) => ({ question, answer: YOGA_ANSWERS[i] })), 'yoga'),
    pick(RECORD_QUESTIONS.map((question, i) => ({ question, answer: RECORD_ANSWERS[i] })), 'record'),
    pick(GENERAL_QUESTIONS.map((question, i) => ({ question, answer: GENERAL_ANSWERS[i] })), 'general'),
  ];
};

export const generateVivaQuestions = (
  specialization: string,
  slot: number,
  usedInBatch: ReadonlySet<string>,
  batchSeed = 'batch',
): string[] => generateVivaQA(specialization, slot, usedInBatch, batchSeed).map(x => x.question);

/** All questions already assigned inside one batch (slots from..to). */
export const usedVivaInBatch = (
  students: ExaminerStudent[], from: number, to: number, exceptSlot?: number,
): Set<string> => {
  const used = new Set<string>();
  for (const s of students) {
    if (s.slot >= from && s.slot <= to && s.slot !== exceptSlot) {
      s.vivaQuestions.forEach(q => used.add(q));
    }
  }
  return used;
};

const csvCell = (v: unknown) => {
  const t = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};

export const examinerCsv = (students: ExaminerStudent[], batchLabel: string): string => {
  const head = ['Batch', 'Slot', 'Roll / Admission No', 'Student Name', 'Specialization',
    'Fitness (6)', 'Yoga (7)', 'Game Skill (7)', 'Record File (5)', 'Viva (5)',
    'Total (30)', 'Upload Marks (whole)', 'Status', 'Viva Questions Asked'];
  const rows = students.map(s => {
    const total = examinerTotal(s);
    return [batchLabel, s.slot, s.roll, s.name || `Student ${s.slot}`, s.specialization,
      s.fitness, s.yoga, s.game, s.record, s.viva, total, examinerUploadMarks(s),
      s.absent ? 'Absent' : total !== null ? 'Complete' : 'Pending',
      s.vivaQuestions.join(' | ')].map(csvCell).join(',');
  });
  return [head.join(','), ...rows].join('\n');
};
