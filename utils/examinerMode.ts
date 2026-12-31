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
    vivaQuestions: [], vivaCorrect: [],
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
/* Q1-3 specialization, Q4 record file, Q5 yoga/fitness/general.       */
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
export const generateVivaQuestions = (
  specialization: string,
  slot: number,
  usedInBatch: ReadonlySet<string>,
  batchSeed = 'batch',
): string[] => {
  const game = (specialization || '').trim() || 'your chosen game';
  const facets = GAME_FACETS[game] || GAME_FACETS.default;
  const used = new Set(usedInBatch);
  const pick = (pool: string[], salt: string): string => {
    const start = hash(`${batchSeed}|${slot}|${game}|${salt}`) % pool.length;
    for (let i = 0; i < pool.length; i++) {
      const q = pool[(start + i) % pool.length];
      if (!used.has(q)) { used.add(q); return q; }
    }
    // Pool exhausted (very large same-game batch): numbered variant keeps
    // the no-repeat promise instead of silently repeating.
    let n = 2;
    let q = `${pool[start]} (follow-up ${n})`;
    while (used.has(q)) { n++; q = `${pool[start]} (follow-up ${n})`; }
    used.add(q);
    return q;
  };

  const gamePool: string[] = [];
  for (const angle of GAME_ANGLES) {
    for (const facet of facets) {
      gamePool.push(
        angle.endsWith('about') || angle.endsWith('beginner') || angle.endsWith('for') || angle.endsWith('know')
          ? `${angle} ${facet} in ${game}?`
          : `${angle} ${facet} in ${game}.`,
      );
    }
  }
  return [
    pick(gamePool, 'g1'),
    pick(gamePool, 'g2'),
    pick(gamePool, 'g3'),
    pick(RECORD_QUESTIONS, 'record'),
    pick(GENERAL_QUESTIONS, 'general'),
  ];
};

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
