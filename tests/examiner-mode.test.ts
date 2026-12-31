import assert from 'node:assert/strict';
import {
  applyNameList, createExaminerSlots, examinerBatches, examinerCsv,
  examinerProgress, examinerTotal, examinerUploadMarks,
  generateVivaQA, generateVivaQuestions, parseExaminerNameList, usedVivaInBatch,
} from '../utils/examinerMode.ts';

let passed = 0;
const check = (name: string, fn: () => void) => { fn(); passed++; console.log(`ok - ${name}`); };

check('batches of 30: 30 / 100 / 200 split correctly', () => {
  assert.deepEqual(examinerBatches(30), [{ batch: 1, from: 1, to: 30 }]);
  assert.deepEqual(examinerBatches(100).map(b => `${b.from}-${b.to}`),
    ['1-30', '31-60', '61-90', '91-100']);
  assert.equal(examinerBatches(200).length, 7);
  assert.deepEqual(examinerBatches(200)[6], { batch: 7, from: 181, to: 200 });
});

check('numbered slots exist before names are known', () => {
  const slots = createExaminerSlots(30);
  assert.equal(slots.length, 30);
  assert.equal(slots[0].slot, 1);
  assert.equal(slots[29].name, '');
});

check('paste name list: numbering, roll, CSV, header skipped', () => {
  const list = parseExaminerNameList(
    'Student Name\n1. Aarav Sharma\n2) Meera Nair, 12345678\nKabir Singh 87654321\nDiya Patel\t99887766\n\n');
  assert.deepEqual(list, [
    { name: 'Aarav Sharma', roll: '' },
    { name: 'Meera Nair', roll: '12345678' },
    { name: 'Kabir Singh', roll: '87654321' },
    { name: 'Diya Patel', roll: '99887766' },
  ]);
});

check('apply names keeps marks already entered', () => {
  const slots = createExaminerSlots(30);
  slots[0].fitness = 5;
  const filled = applyNameList(slots, [{ name: 'Test One', roll: '111' }], 1);
  assert.equal(filled[0].name, 'Test One');
  assert.equal(filled[0].fitness, 5);
  assert.equal(filled[1].name, '');
});

check('total: blank is pending not zero, absent separate, upload rounds up', () => {
  const s = createExaminerSlots(1)[0];
  s.fitness = 5; s.yoga = 6; s.game = 6; s.record = 4;
  assert.equal(examinerTotal(s), null);
  s.viva = 4.5;
  assert.equal(examinerTotal(s), 25.5);
  assert.equal(examinerUploadMarks(s), 26);
  s.absent = true;
  assert.equal(examinerTotal(s), null);
  assert.equal(examinerProgress([s]).done, 1);
});

check('viva: 5 mixed questions game + yoga + record + general', () => {
  const q = generateVivaQuestions('Football', 1, new Set(), 'batch-1');
  assert.equal(q.length, 5);
  assert.ok(q.slice(0, 2).every(x => x.includes('Football')));
  assert.ok(/asana|yoga|pranayama|kapalabhati|surya/i.test(q[2]));
  assert.ok(/record file/i.test(q[3]));
});

check('viva: no repeat inside a batch of 30, even same game for all', () => {
  const students = createExaminerSlots(30);
  const all: string[] = [];
  for (const s of students) {
    s.specialization = 'Basketball';
    s.vivaQuestions = generateVivaQuestions(
      'Basketball', s.slot, usedVivaInBatch(students, 1, 30, s.slot), 'batch-1');
    all.push(...s.vivaQuestions);
  }
  assert.equal(all.length, 150);
  assert.equal(new Set(all).size, 150);
});

check('viva: different games get game-specific questions', () => {
  const a = generateVivaQuestions('Kabaddi', 2, new Set(), 'batch-1');
  assert.ok(a.slice(0, 2).every(x => x.includes('Kabaddi')));
});

check('csv export has components, total, upload marks, viva asked', () => {
  const s = createExaminerSlots(1)[0];
  Object.assign(s, { name: 'Test One', specialization: 'Football',
    fitness: 5, yoga: 6, game: 6, record: 4, viva: 4,
    vivaQuestions: ['Q one?'] });
  const csv = examinerCsv([s], 'Batch 1 (1-30)');
  assert.ok(csv.includes('Fitness (6)'));
  assert.ok(csv.includes('Test One'));
  assert.ok(csv.includes(',25,25,Complete,'));
  assert.ok(csv.includes('Q one?'));
});

check('viva QA: every question has a model answer, game facts included', () => {
  const qa = generateVivaQA('Football', 1, new Set(), 'batch-1');
  assert.equal(qa.length, 5);
  assert.ok(qa.every(x => x.question.length > 10 && x.answer.length > 20));
  const all = Array.from({length: 30}, (_, i) => generateVivaQA('Basketball', i + 1, new Set(), 'batch-1')).flat();
  assert.ok(all.some(x => x.answer.includes('28m')));
});

console.log(`\nexaminer-mode: ${passed} checks passed`);
