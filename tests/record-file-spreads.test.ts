import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PRACTICAL_1_SPREADS,
  RECORD_FILE_DRAFT_KEY,
  THEORY_EXTRA_SPREADS,
  YOGA_ASANAS,
  YOGA_DISEASES,
  buildRecordFileSpreads,
  calculateRecordFileProgress,
  getDefaultSelectedAsanas,
  validateObservationInput
} from '../components/practical/recordFileData.ts';
import {
  RECORD_FILE_GAMES,
  buildPractical3SpreadsForGame
} from '../components/practical/recordFileGamesData.ts';
import { buildPractical2Spreads } from '../components/practical/recordFileYogaData.ts';
import { hasDiagramForKey } from '../components/practical/recordFileDiagrams.tsx';

const EXPECTED_GAMES = [
  'Basketball',
  'Football',
  'Volleyball',
  'Badminton',
  'Cricket',
  'Kho-Kho',
  'Kabaddi',
  'Athletics (Track & Field)',
  'Table Tennis',
  'Handball',
  'Hockey',
  'Yoga & Gymnastics'
];

const DEMO_NAMES = [
  ['Aarav', 'Sharma'],
  ['Diya', 'Patel'],
  ['Rohan', 'Deshmukh'],
  ['Karan', 'Mehra'],
  ['Ananya', 'Iyer'],
  ['Sameer', 'Verma']
].map(([a, b]) => `${a} ${b}`);

test('Practical 1 has 10 spreads, BMI once for both age groups, and exact Plate Tapping & Flamingo specs', () => {
  assert.equal(PRACTICAL_1_SPREADS.length, 10);
  const bmiSpreads = PRACTICAL_1_SPREADS.filter((s) => s.id.includes('bmi') || s.title.includes('BMI'));
  assert.equal(bmiSpreads.length, 1);
  const bmiJson = JSON.stringify(bmiSpreads[0]);
  assert.match(bmiJson, /5.?to.?8|5–8/i);
  assert.match(bmiJson, /9.?to.?18|9–18/i);

  const plate = PRACTICAL_1_SPREADS.find((s) => s.id === 'p1-plate-tapping');
  assert.ok(plate);
  const plateJson = JSON.stringify(plate);
  assert.match(plateJson, /60 cm/i);
  assert.match(plateJson, /25 cycles/i);
  assert.match(plateJson, /50 taps/i);
  assert.match(plateJson, /seconds/i);

  const flamingo = PRACTICAL_1_SPREADS.find((s) => s.id === 'p1-flamingo');
  assert.ok(flamingo);
  assert.match(JSON.stringify(flamingo), /60 seconds/i);
});

test('Practical 2 covers 6 diseases, defaults to 13 spreads (1 intro + 12 unique), and merges shared asanas without duplicates', () => {
  assert.equal(YOGA_DISEASES.length, 6);
  assert.equal(Object.keys(YOGA_ASANAS).length, 25);

  const defaults = getDefaultSelectedAsanas();
  const builtDefault = buildPractical2Spreads(defaults);
  assert.equal(builtDefault.browseSpreads.length, 13);
  assert.equal(builtDefault.printableSpreads.length, 13);
  assert.equal(builtDefault.mergedDuplicateCount, 0);

  // Pick a shared asana across two diseases
  const sharedAsanaId = Object.keys(YOGA_ASANAS).find((id) => {
    const matches = YOGA_DISEASES.filter((d) => d.asanaIds.includes(id));
    return matches.length >= 2;
  });
  assert.ok(sharedAsanaId, 'Expected at least one asana shared across 2 diseases');
  const matchingDiseases = YOGA_DISEASES.filter((d) => d.asanaIds.includes(sharedAsanaId));
  const custom = { ...defaults };
  custom[matchingDiseases[0].id] = [sharedAsanaId, ...defaults[matchingDiseases[0].id].filter((x) => x !== sharedAsanaId).slice(0, 1)];
  custom[matchingDiseases[1].id] = [sharedAsanaId, ...defaults[matchingDiseases[1].id].filter((x) => x !== sharedAsanaId).slice(0, 1)];

  const merged = buildPractical2Spreads(custom);
  assert.ok(merged.mergedDuplicateCount >= 1);
  const printableHits = merged.printableSpreads.filter((s) => s.asanaId === sharedAsanaId);
  assert.equal(printableHits.length, 1, 'Shared asana must print once only');
  assert.ok(
    (printableHits[0].mergedDiseaseBenefits?.length || 0) >= 2,
    'Merged shared asana must keep separate disease benefits'
  );
  assert.notEqual(
    printableHits[0].mergedDiseaseBenefits![0].diseaseName,
    printableHits[0].mergedDiseaseBenefits![1].diseaseName
  );
});

test('Practical 3 has 0 spreads when unselected and 11 ordered spreads for all 12 CBSE games', () => {
  assert.deepEqual(RECORD_FILE_GAMES, EXPECTED_GAMES);
  assert.equal(buildPractical3SpreadsForGame('').length, 0);

  for (const game of EXPECTED_GAMES) {
    const spreads = buildPractical3SpreadsForGame(game);
    assert.equal(spreads.length, 11, `${game} should have 11 spreads`);
    assert.match(spreads[0].id, /-intro$/);
    assert.match(spreads[1].id, /-court$/);
    assert.match(spreads[2].id, /-equipment$/);
    assert.match(spreads[3].id, /-rules$/);
    assert.match(spreads[4].id, /-skill-1$/);
    assert.match(spreads[5].id, /-skill-2$/);
    assert.match(spreads[6].id, /-skill-3$/);
    assert.match(spreads[7].id, /-skill-4$/);
    assert.match(spreads[8].id, /-terms$/);
    assert.match(spreads[9].id, /-players$/);
    assert.match(spreads[10].id, /-viva$/);

    // Benefits shown on 4 skill spreads only in Practical 3
    for (let i = 0; i < 11; i++) {
      const expectBenefits = i >= 4 && i <= 7;
      assert.equal(Boolean(spreads[i].showBenefits), expectBenefits, `${game} spread ${i + 1} showBenefits mismatch`);
    }
  }
});

test('Theory and Viva Extra has 17 spreads with exact Unit 6 formulas and alternative note', () => {
  assert.equal(THEORY_EXTRA_SPREADS.length, 17);
  assert.equal(THEORY_EXTRA_SPREADS.filter((s) => s.id.startsWith('t-rj-')).length, 7);
  assert.equal(THEORY_EXTRA_SPREADS.filter((s) => s.id.startsWith('t-bmr-')).length, 3);
  assert.equal(THEORY_EXTRA_SPREADS.filter((s) => s.id.startsWith('t-jm-')).length, 5);

  const harvard = JSON.stringify(THEORY_EXTRA_SPREADS.find((s) => s.id === 't-harvard'));
  assert.match(harvard, /5\.5/);
  assert.match(harvard, /1.?to.?1\.5|1\.0.?–.?1\.5|1–1\.5/i);

  const rockport = JSON.stringify(THEORY_EXTRA_SPREADS.find((s) => s.id === 't-rockport'));
  assert.match(rockport, /1\.6 km/i);
  assert.match(rockport, /VO2 Max|VO₂\s*max/i);

  const walk6 = JSON.stringify(THEORY_EXTRA_SPREADS.find((s) => s.id === 't-rj-6min-walk'));
  assert.match(walk6, /Two.?Minute Step|2.?Minute Step/i);

  const jmIntro = JSON.stringify(THEORY_EXTRA_SPREADS.find((s) => s.id === 't-jm-intro'));
  assert.match(jmIntro, /40/);
});

test('Every single spread across all sections, all 25 yoga asanas, and all 12 games has a valid SVG diagram and complete format', () => {
  const allSpreads = [
    ...PRACTICAL_1_SPREADS,
    ...THEORY_EXTRA_SPREADS,
    ...EXPECTED_GAMES.flatMap((g) => buildPractical3SpreadsForGame(g))
  ];
  // Include every single yoga asana (select all for each disease)
  const allAsanasByDisease = YOGA_DISEASES.reduce((acc, d) => {
    acc[d.id] = [...d.asanaIds];
    return acc;
  }, {} as Record<(typeof YOGA_DISEASES)[number]['id'], string[]>);
  const allYoga = buildPractical2Spreads(allAsanasByDisease).printableSpreads;
  allSpreads.push(...allYoga);

  for (const sp of allSpreads) {
    assert.equal(
      hasDiagramForKey(sp.diagram.diagramKey),
      true,
      `Missing SVG diagram for key: ${sp.diagram.diagramKey} (spread ${sp.id})`
    );
    assert.ok(sp.diagram.alt.trim().length > 10, `Missing alt on ${sp.id}`);
    assert.ok(sp.diagram.figNumber.trim().startsWith('Fig.'), `Missing Fig. number on ${sp.id}`);
    assert.ok(sp.diagram.drawInstructions.length >= 2, `Missing drawInstructions on ${sp.id}`);
    assert.ok(sp.aim.trim().length > 10, `Missing aim on ${sp.id}`);
    assert.ok(sp.equipment.length >= 1, `Missing equipment on ${sp.id}`);
    assert.ok(sp.procedure.length >= 3, `Missing procedure on ${sp.id}`);
    assert.ok(sp.resultLines.length >= 1, `Missing resultLines on ${sp.id}`);
    assert.equal(sp.vivaPoints.length, 5, `Expected 5 vivaPoints on ${sp.id}`);
  }
});

test('Teacher switch OFF vs ON never reduces compulsory progress and controls printableSpreads', () => {
  const defaults = getDefaultSelectedAsanas();
  const builtOff = buildRecordFileSpreads({
    selectedGame: 'Basketball',
    selectedAsanasByDisease: defaults,
    showExtraPracticals: false
  });
  const builtOn = buildRecordFileSpreads({
    selectedGame: 'Basketball',
    selectedAsanasByDisease: defaults,
    showExtraPracticals: true
  });

  // 10 (P1) + 13 (P2) + 11 (P3) = 34 compulsory
  assert.equal(builtOff.printableSpreads.length, 34);
  assert.equal(builtOn.printableSpreads.length, 34 + 17);

  const allCompulsoryIds = new Set([
    ...builtOff.practical1.map((s) => s.id),
    ...builtOff.practical2.map((s) => s.id),
    ...builtOff.practical3.map((s) => s.id)
  ]);

  const progOff = calculateRecordFileProgress(builtOff, allCompulsoryIds);
  const progOn = calculateRecordFileProgress(builtOn, allCompulsoryIds);

  assert.equal(progOff.compulsoryPercent, 100);
  assert.equal(progOn.compulsoryPercent, 100, 'Unticked extra practicals must not drop compulsory progress');
  assert.equal(progOn.extraDone, 0);
  assert.equal(progOn.extraTotal, 17);
});

test('Draft key and plain-English observation validation work as required', () => {
  assert.equal(RECORD_FILE_DRAFT_KEY, 'cbse_record_file_writing');
  assert.equal(validateObservationInput('pushups', '200'), 'Push-ups number looks high. Please check.');
  assert.equal(validateObservationInput('pushups', '25'), null);
  assert.equal(validateObservationInput('height', '165'), null);
  assert.ok(validateObservationInput('height', '400'));
});

test('Zero demo student names in Record File files and zero "official" word in new modules', () => {
  const practicalDir = path.resolve('components/practical');
  const files = [
    path.resolve('components/PracticalAssessmentHub.tsx'),
    ...fs.readdirSync(practicalDir).map((f) => path.join(practicalDir, f))
  ];
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const demo of DEMO_NAMES) {
      assert.equal(content.toLowerCase().includes(demo.toLowerCase()), false, `Found demo name ${demo} in ${file}`);
    }
  }

  const newFiles = [
    'recordFileTypes.ts',
    'recordFileData.ts',
    'recordFileYogaData.ts',
    'recordFileTheoryData.ts',
    'recordFileGamesSpecsA.ts',
    'recordFileGamesSpecsB.ts',
    'recordFileGamesData.ts',
    'recordFileDiagrams.tsx',
    'recordFileYogaDiagrams.tsx',
    'recordFileSportsDiagrams.tsx',
    'RecordFileSpreadPdf.ts',
    'RecordFilePrintSheets.tsx',
    'RecordFileWhatToWrite.tsx'
  ];
  for (const nf of newFiles) {
    const content = fs.readFileSync(path.join(practicalDir, nf), 'utf8');
    assert.equal(/\bofficial/i.test(content), false, `Found forbidden word "official" in ${nf}`);
  }
});

test('Required exact UI strings and simple teacher words exist in Record File modules', () => {
  const ui = fs.readFileSync(path.resolve('components/practical/RecordFileWhatToWrite.tsx'), 'utf8');
  const data = fs.readFileSync(path.resolve('components/practical/recordFileData.ts'), 'utf8');
  const print = fs.readFileSync(path.resolve('components/practical/RecordFilePrintSheets.tsx'), 'utf8');
  const combined = `${ui}\n${data}\n${print}`;

  const required = [
    'ToolUsabilityBar', // displays "Free to try. Login only to save."
    'StudentPrivacyNotice', // displays "Student data is private. School uploads final data to government portal itself."
    'Compulsory Record File has only 3 practicals:',
    'Practical 1 SAI Khelo India Fitness Tests Administration.',
    'Practical 2 Yoga asanas for lifestyle diseases.',
    'Practical 3 One IOA recognised sport or game.',
    'Theory and Viva Extra, Class 12 Unit 6. Not compulsory in Record File.',
    'My school asks extra practicals',
    'School Extra Practicals',
    'Go Back and Fill',
    'Print Anyway',
    'PLAN SMARTER. TEACH BETTER.',
    'Your Digital PE Department',
    'SmartPE India',
    'Fixed match order',
    'Fitness level',
    'Marking guide',
    'My school records',
    'What to draw or paste in record file:',
    'Teacher Signature'
  ];
  for (const phrase of required) {
    assert.equal(combined.includes(phrase), true, `Missing required string: ${phrase}`);
  }
});
