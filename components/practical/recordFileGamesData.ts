import type { RecordFileSpread, VivaPoint } from './recordFileTypes.ts';
import { GAME_SPECS_PART_A, type GameSpec } from './recordFileGamesSpecsA.ts';
import { GAME_SPECS_PART_B } from './recordFileGamesSpecsB.ts';

export type { GameSpec, GameSkillSpec } from './recordFileGamesSpecsA.ts';

export const ALL_GAME_SPECS: GameSpec[] = [...GAME_SPECS_PART_A, ...GAME_SPECS_PART_B];

export const RECORD_FILE_GAMES: string[] = ALL_GAME_SPECS.map((g) => g.name);

export const GAME_SPECS_BY_NAME: Record<string, GameSpec> = ALL_GAME_SPECS.reduce(
  (acc, spec) => {
    acc[spec.name] = spec;
    return acc;
  },
  {} as Record<string, GameSpec>
);

export const GAME_SPECS_BY_SLUG: Record<string, GameSpec> = ALL_GAME_SPECS.reduce(
  (acc, spec) => {
    acc[spec.slug] = spec;
    return acc;
  },
  {} as Record<string, GameSpec>
);

const toViva = (pairs: [string, string][]): VivaPoint[] =>
  pairs.slice(0, 5).map(([q, a]) => ({ q, a }));

/**
 * Builds the exact 11 copy-ready spreads for one selected IOA-recognised sport or game:
 *  1. Introduction and History of the Game
 *  2. Court or Field Diagram (with m & cm measurements)
 *  3. Equipment Required
 *  4. Rules of the Game (simple words)
 *  5. Fundamental Skill 1 (with Benefits)
 *  6. Fundamental Skill 2 (with Benefits)
 *  7. Fundamental Skill 3 (with Benefits)
 *  8. Fundamental Skill 4 (with Benefits)
 *  9. Important Terminology table
 * 10. Famous Players (India & World) and Major Tournaments table
 * 11. Viva Points (5 Q&As)
 */
export function buildPractical3SpreadsForGame(gameName: string): RecordFileSpread[] {
  const g = GAME_SPECS_BY_NAME[gameName];
  if (!g) return [];

  const s = g.slug;
  const n = g.name;
  const surface = g.surfaceLabel;

  const introSpread: RecordFileSpread = {
    id: `p3-${s}-intro`,
    sectionId: 'practical-3',
    shortTitle: '1. Introduction & History',
    title: `${n}: Introduction and History`,
    subtitle: `Practical 3 · One IOA Recognised Sport · Sheet 1 of 11`,
    groupTag: n,
    aim: `To study the origin, brief history, Indian journey, governing bodies, and basic match profile of ${n}.`,
    equipment: [
      'CBSE Physical Education Record File (interleaf ruled + blank pages)',
      'Blue/black pen, pencil, scale/ruler, and eraser',
      'Standard ${n} rulebook reference (verified with PE teacher)'.replace('${n}', n)
    ],
    procedure: [
      `Write the origin and founding year of ${n} neatly at the top of the ruled page.`,
      `Note the international governing body (${g.governingWorld}) and the Indian governing body (${g.governingIndia}).`,
      `Write a short paragraph on the history of ${n} in India and major Olympic/international milestones.`,
      `Fill the summary overview table with team size, match duration, and scoring unit.`,
      `On the facing blank page, draw the neat timeline card showing key historical years and governing bodies.`
    ],
    scoringHeading: 'Historical Facts & Quick Game Profile',
    scoringNotes: [
      `Origin: ${g.origin}`,
      `India History: ${g.indiaHistory}`,
      `Olympic / Global Milestone: ${g.olympicNote}`
    ],
    normsTables: [
      {
        title: `${n} At-a-Glance Summary`,
        headers: ['Particular', 'Standard Detail'],
        rows: [
          ['Name of Sport / Game', n],
          ['World Governing Body', g.governingWorld],
          ['India Governing Body', g.governingIndia],
          ['Players / Team Size', g.playersPerTeam],
          ['Match Duration / Format', g.matchDuration],
          ['Scoring Unit', g.scoringUnit],
          [`${surface} Size`, g.dimensionsSummary]
        ]
      }
    ],
    observationTable: {
      title: 'Student Selection Entry (Blank — Fill by Hand)',
      columns: [
        { key: 'item', label: 'Detail' },
        { key: 'entry', label: 'Student Entry' }
      ],
      rowLabels: [
        'Selected Practical 3 Game',
        'Playing Role / Preferred Event',
        'Number of School Practice Days',
        'Date Checked by Teacher'
      ]
    },
    resultLines: [
      `The origin, history, governing bodies, and key match profile of ${n} have been recorded clearly in this practical file.`,
      `Selected sport (${n}) matches the Practical 3 choice saved in My school records.`
    ],
    safetyAndContraindications: [
      'Always warm up for 5–8 minutes before taking part in any practical session of this game.',
      'Follow the PE teacher’s instructions and wear proper sports uniform and footwear.'
    ],
    vivaPoints: toViva([
      [`Where and when did modern ${n} originate?`, g.origin],
      [`Name the world governing body of ${n}.`, g.governingWorld],
      [`Name the Indian governing body of ${n}.`, g.governingIndia],
      [`How many players take part in a ${n} match?`, g.playersPerTeam],
      [`What is the duration or format of a ${n} match?`, g.matchDuration]
    ]),
    diagram: {
      diagramKey: `sport-${s}-intro`,
      figNumber: 'Fig. 3.1',
      caption: `Fig. 3.1 ${n} — History Timeline & Quick Profile Card`,
      alt: `Structured timeline and overview diagram for ${n} highlighting its origin, world and Indian governing bodies, team size, match duration, and ${surface.toLowerCase()} dimensions.`,
      drawInstructions: [
        `Draw a clean horizontal or vertical timeline box titled “${n}: History & Profile”.`,
        'List Origin Year, World Federation, India Federation, and Olympic Milestone in crisp boxes.',
        'Add a neat summary strip at the bottom showing Team Size and Match Duration.'
      ],
      labels: ['Origin & Year', 'World Body', 'India Body', 'Team Size', 'Match Duration']
    }
  };

  const courtSpread: RecordFileSpread = {
    id: `p3-${s}-court`,
    sectionId: 'practical-3',
    shortTitle: `2. ${surface} Diagram`,
    title: `${n}: ${surface} Specifications & Diagram`,
    subtitle: `Practical 3 · Labelled Measurements (m & cm) · Sheet 2 of 11`,
    groupTag: n,
    aim: `To learn the exact standard dimensions (in metres and centimetres) and draw a neat, proportionate, labelled ${surface.toLowerCase()} diagram of ${n}.`,
    equipment: [
      'Sharp HB and 2B pencil, 30 cm ruler, compass, and clean eraser',
      'Blank white left page of the CBSE Record File',
      'Measuring tape (30 m or 50 m), chalk/lime powder, and pegs (for ground marking)'
    ],
    procedure: [
      'Write a simple neat scale at the top-right corner of the blank page (for example, 1 cm = 2 m, or “Not to scale — dimensions in m & cm”).',
      'Draw the outer boundary rectangle or oval first using a ruler and compass so the diagram sits centred with clean margins.',
      'Mark the centre line, inner circles, boxes, zones, and post/goal/net locations accurately.',
      'Draw neat dimension arrows OUTSIDE the boundary lines wherever possible so the lines stay easy to read.',
      'Write every measurement in exact metres (m) and centimetres (cm) and box the figure title below.'
    ],
    scoringHeading: `${surface} Measurements Table (m & cm)`,
    scoringNotes: [
      `Primary size: ${g.dimensionsSummary}`,
      ...(g.courtNote ? [g.courtNote] : [])
    ],
    normsTables: [
      {
        title: `Standard ${n} ${surface} Dimensions`,
        headers: ['Line / Zone / Part', 'Measurement (m / cm)', 'Notes'],
        rows: g.dimensionsRows
      }
    ],
    observationTable: {
      title: 'School Ground / Diagram Check (Blank)',
      columns: [
        { key: 'part', label: 'Measurement Checked' },
        { key: 'standard', label: 'Standard Value' },
        { key: 'measured', label: 'School / Drawn Value' },
        { key: 'unit', label: 'Unit (m / cm)' }
      ],
      rowLabels: g.dimensionsRows.slice(0, 4).map((r) => r[0])
    },
    resultLines: [
      `The labelled ${surface.toLowerCase()} diagram of ${n} (${g.dimensionsSummary}) has been drawn neatly on the facing blank page.`,
      'All key boundaries, zones, and heights are marked in exact metres and centimetres.'
    ],
    safetyAndContraindications: [
      'Ensure adequate clear free zone around the playing area, free of poles, walls, stones, and puddles.',
      'Check that boundary lines are clearly visible and posts/goals are properly padded or anchored.'
    ],
    vivaPoints: toViva([
      [`What is the overall size of a ${n} ${surface.toLowerCase()}?`, g.dimensionsSummary],
      [`State the measurement of ${g.dimensionsRows[1]?.[0] || 'centre zone'}.`, g.dimensionsRows[1]?.[1] || g.dimensionsSummary],
      [`State the measurement of ${g.dimensionsRows[2]?.[0] || 'inner area'}.`, g.dimensionsRows[2]?.[1] || g.dimensionsSummary],
      [`State the measurement of ${g.dimensionsRows[4]?.[0] || 'goal/net height'}.`, g.dimensionsRows[4]?.[1] || g.dimensionsSummary],
      ['Why is a clear free zone kept outside the playing lines?', 'So players can run, chase, and slow down safely without hitting walls or objects.']
    ]),
    diagram: {
      diagramKey: `sport-${s}-court`,
      figNumber: 'Fig. 3.2',
      caption: `Fig. 3.2 Labelled ${n} ${surface} Diagram (${g.dimensionsSummary})`,
      alt: `Top-view labelled line diagram of a ${n} ${surface.toLowerCase()} showing outer boundary dimensions (${g.dimensionsSummary}), centre line, zones, circles, and measurements in metres and centimetres.`,
      drawInstructions: [
        `Draw the ${n} ${surface.toLowerCase()} cleanly with a ruler and sharp pencil using the exact lines shown above.`,
        `Copy every dimension arrow (${g.dimensionsSummary}) in metres and centimetres.`,
        'Label all zones horizontally in clear neat capital or title letters.'
      ],
      labels: g.dimensionsRows.slice(0, 5).map((r) => `${r[0]}: ${r[1]}`)
    }
  };

  const equipmentSpread: RecordFileSpread = {
    id: `p3-${s}-equipment`,
    sectionId: 'practical-3',
    shortTitle: '3. Equipment Required',
    title: `${n}: Equipment & Player Kit`,
    subtitle: `Practical 3 · Specifications & Safety Gear · Sheet 3 of 11`,
    groupTag: n,
    aim: `To list the standard playing equipment, arena fixtures, referee tools, and protective player kit required for ${n} with their weights and sizes.`,
    equipment: g.equipment,
    procedure: [
      'Divide equipment into four neat groups: Playing Object, Fixed/Arena Gear, Referee & Scoring Tools, and Player Protective Kit.',
      'Write exact weight (g or kg) and size (cm or m) specifications beside each item.',
      'Inspect school sports equipment before every match for cracks, air pressure, loose bolts, or torn nets.',
      'Draw simple labelled sketches of the main equipment items on the facing blank page.'
    ],
    scoringHeading: 'Equipment Checklist & Specifications',
    normsTables: [
      {
        title: `Key ${n} Equipment & Specifications`,
        headers: ['S.No', 'Category', 'Standard Specification'],
        rows: g.equipment.map((item, idx) => [
          String(idx + 1),
          idx === 0 ? 'Primary Gear' : idx === 1 ? 'Arena / Posts' : idx === 2 ? 'Match Tools' : idx === 3 ? 'Player Kit' : 'Extra / Safety',
          item
        ])
      }
    ],
    observationTable: {
      title: 'Pre-Match Equipment Check (Blank)',
      columns: [
        { key: 'item', label: 'Equipment Item' },
        { key: 'qty', label: 'Qty Available', numeric: true },
        { key: 'cond', label: 'Condition (Good / Repair)' },
        { key: 'remarks', label: 'Remarks' }
      ],
      rowLabels: ['Primary Playing Gear', 'Net / Posts / Target', 'Stopwatch & Whistle', 'First Aid Kit']
    },
    resultLines: [
      `All essential ${n} equipment specifications and safety gear requirements have been recorded accurately.`,
      'Before every session, damaged or worn items must be reported to the PE teacher.'
    ],
    safetyAndContraindications: [
      'Never use cracked bats/rackets, torn nets, over-inflated balls, or loose unsecured goalposts.',
      'Remove watches, rings, chains, and sharp accessories before entering the play area.',
      'Store all equipment cleanly in the sports room after practice.'
    ],
    vivaPoints: toViva([
      [`Describe the primary playing equipment used in ${n}.`, g.equipment[0]],
      [`What fixed arena gear is used on the ${n} ${surface.toLowerCase()}?`, g.equipment[1]],
      [`Name two referee or scoring tools used during a ${n} match.`, g.equipment[2]],
      ['Why is protective sports gear compulsory in school matches?', 'It prevents avoidable bruises, fractures, and joint injuries.'],
      ['Why should jewellery be removed before playing?', 'It can scratch opponents, catch on gear, or injure fingers and ears.']
    ]),
    diagram: {
      diagramKey: `sport-${s}-equipment`,
      figNumber: 'Fig. 3.3',
      caption: `Fig. 3.3 Essential ${n} Equipment & Player Safety Kit`,
      alt: `Labelled four-panel equipment diagram for ${n} illustrating primary playing gear, net or goal fixtures, whistle and stopwatch tools, and protective player kit.`,
      drawInstructions: [
        `Draw neat pencil sketches of the 4 main ${n} equipment items arranged in a 2×2 grid.`,
        'Label exact weight (g/kg) and size (cm/m) directly beside each sketch.',
        'Include footwear/protective gear and a stopwatch/whistle box.'
      ],
      labels: ['Primary Gear', 'Posts / Net / Goal', 'Whistle & Stopwatch', 'Player Safety Kit']
    }
  };

  const rulesSpread: RecordFileSpread = {
    id: `p3-${s}-rules`,
    sectionId: 'practical-3',
    shortTitle: '4. Rules of the Game',
    title: `${n}: Important Rules of the Game`,
    subtitle: `Practical 3 · Simple Words, Scoring & Fair Play · Sheet 4 of 11`,
    groupTag: n,
    aim: `To understand and write the fundamental rules, scoring system, fouls, restarts, and fair-play duties of ${n} in simple words.`,
    equipment: [
      'Record File and pen',
      'Whistle, disciplinary cards (where used), stopwatch, and scoreboard',
      'Printed Fixed match order sheet for school competition'
    ],
    procedure: [
      'Read each rule carefully and write it in short, clear numbered sentences.',
      'Highlight start-of-play rules, scoring method, common fouls/violations, and penalties.',
      'Note how school tournaments arrange ties using a clear Fixed match order.',
      'Study the referee signal and rule-flow diagram on the facing page before viva.'
    ],
    scoringHeading: 'Core Rules Summary (Simple Words)',
    scoringNotes: [
      `Scoring: ${g.scoringUnit}`,
      `Duration / Format: ${g.matchDuration}`,
      'School tournaments follow a Fixed match order and transparent Marking guide for fair play.'
    ],
    normsTables: [
      {
        title: `Key Rules of ${n}`,
        headers: ['Rule #', 'Simple Rule Explanation'],
        rows: g.rules.map((r, i) => [String(i + 1), r])
      }
    ],
    observationTable: {
      title: 'Practice Match Rule Observation (Blank)',
      columns: [
        { key: 'event', label: 'Rule / Signal Observed' },
        { key: 'count', label: 'Times Seen', numeric: true },
        { key: 'restart', label: 'Restart Given by Referee' }
      ],
      rowLabels: ['Start / Restart', 'Scoring Play', 'Common Violation / Foul', 'Substitution / Break']
    },
    resultLines: [
      `The core playing rules, scoring system (${g.scoringUnit}), and common violations of ${n} have been summarised in simple words.`,
      'Following rules and respecting the referee keeps every match safe and fair.'
    ],
    safetyAndContraindications: [
      'Respect the referee’s whistle immediately — never argue or play after the whistle blows.',
      'Avoid reckless contact, tripping, or dangerous equipment swings.'
    ],
    vivaPoints: toViva([
      [`How are points or goals scored in ${n}?`, g.scoringUnit],
      ['State one main rule for starting or playing legally.', g.rules[0]],
      ['Name one common foul or violation in this game.', g.rules[2] || g.rules[1]],
      ['What is a substitution rule?', `Substitutes enter during approved stoppages with the referee/scorer’s permission (${g.playersPerTeam}).`],
      ['Why must teams shake hands after a match?', 'It shows sportsmanship, mutual respect, and fair play regardless of the score.']
    ]),
    diagram: {
      diagramKey: `sport-${s}-rules`,
      figNumber: 'Fig. 3.4',
      caption: `Fig. 3.4 ${n} — Match Flow, Scoring & Fair-Play Rules Chart`,
      alt: `Structured flowchart showing how a ${n} match starts, how teams score, match duration, common rule checks, and fair-play penalties.`,
      drawInstructions: [
        'Draw a neat 4-step flow diagram: Start → Play & Score → Fouls / Restarts → Finish & Handshake.',
        `Write the match duration (${g.matchDuration.slice(0, 38)}) and scoring unit inside the boxes.`,
        'Add a small Sportsmanship / Referee Signal box at the bottom.'
      ],
      labels: ['1. Start / Toss', '2. Legal Play', '3. Scoring Rule', '4. Fouls & Restart', 'Fair Play']
    }
  };

  const skillSpreads: RecordFileSpread[] = g.skills.map((sk, idx) => ({
    id: `p3-${s}-skill-${idx + 1}`,
    sectionId: 'practical-3',
    shortTitle: `${idx + 5}. Skill: ${sk.shortName}`,
    title: `${n} — Skill ${idx + 1}: ${sk.name}`,
    subtitle: `Practical 3 · Fundamental Skill (${sk.focus}) · Sheet ${idx + 5} of 11`,
    groupTag: n,
    showBenefits: true,
    aim: `To learn, perform, and describe the correct technique of ${sk.name} in ${n} (${sk.focus.toLowerCase()}).`,
    equipment: [
      g.equipment[0],
      `Marked ${n} ${surface.toLowerCase()} or open practice area`,
      'Marker cones, whistle, and proper sports uniform with grip footwear'
    ],
    procedure: sk.steps,
    scoringHeading: 'Skill Performance Check (Marking guide)',
    scoringNotes: [
      'Practical evaluation checks: (1) Starting stance, (2) Execution & contact, (3) Follow-through & recovery, and (4) Consistency over 5 tries.'
    ],
    observationTable: {
      title: `${sk.shortName} Practice Log (Blank — 5 Tries)`,
      columns: [
        { key: 'try', label: 'Attempt' },
        { key: 'form', label: 'Correct Form (Yes / No)' },
        { key: 'target', label: 'Hit Target / Success (Y/N)' },
        { key: 'note', label: 'Teacher Tip' }
      ],
      rowLabels: ['Attempt 1', 'Attempt 2', 'Attempt 3', 'Attempt 4', 'Attempt 5']
    },
    resultLines: [
      `Out of 5 practice attempts of ${sk.name}, the student completed ________ successful attempts with correct form.`,
      `Key point to improve during next practice: ________.`
    ],
    benefits: sk.benefits,
    safetyAndContraindications: sk.safety,
    vivaPoints: toViva(sk.viva),
    diagram: {
      diagramKey: `sport-${s}-skill-${idx + 1}`,
      figNumber: `Fig. 3.${idx + 5}`,
      caption: `Fig. 3.${idx + 5} ${n} — ${sk.name} (Start, Contact & Finish Position)`,
      alt: `Labeled instructional line diagram illustrating ${sk.name} in ${n}: showing start position, body alignment, equipment contact, movement path, and finish position.`,
      drawInstructions: sk.draw,
      labels: sk.labels
    }
  }));

  const termsSpread: RecordFileSpread = {
    id: `p3-${s}-terms`,
    sectionId: 'practical-3',
    shortTitle: '9. Terminology',
    title: `${n}: Important Terminology`,
    subtitle: `Practical 3 · Key Game Words & Simple Meanings · Sheet 9 of 11`,
    groupTag: n,
    aim: `To learn and remember the important technical terms used in ${n} and write their clear, exam-ready meanings.`,
    equipment: [
      'Record File and pen',
      'Ruler to draw a neat 3-column terminology table'
    ],
    procedure: [
      'Draw a neat table with three columns: S.No, Term, and Simple Meaning.',
      `Write all ${g.terms.length} essential ${n} terms clearly in alphabetical or match-flow order.`,
      'Underline key numbers (distances, seconds, points) so you can revise quickly before viva.',
      'Sketch the visual term-map card on the facing blank page.'
    ],
    scoringHeading: `${n} Terminology Table`,
    normsTables: [
      {
        title: `Important ${n} Terms`,
        headers: ['S.No', 'Term', 'Simple Meaning'],
        rows: g.terms.map(([term, def], i) => [String(i + 1), term, def])
      }
    ],
    observationTable: {
      title: 'Quick Self-Test (Blank — Write 3 Extra Terms if Known)',
      columns: [
        { key: 'term', label: 'Term' },
        { key: 'meaning', label: 'Meaning in Your Own Words' },
        { key: 'revised', label: 'Revised? (Yes/No)' }
      ],
      rowLabels: ['Term 1', 'Term 2', 'Term 3']
    },
    resultLines: [
      `All ${g.terms.length} important terms of ${n} have been recorded clearly with simple meanings.`,
      'Regular revision of these words helps answer external examiner viva questions accurately.'
    ],
    safetyAndContraindications: [
      'Knowing foul and boundary terms helps players react safely and immediately to referee calls.'
    ],
    vivaPoints: toViva([
      [`Define “${g.terms[0][0]}” in ${n}.`, g.terms[0][1]],
      [`Define “${g.terms[1][0]}” in ${n}.`, g.terms[1][1]],
      [`Define “${g.terms[2][0]}” in ${n}.`, g.terms[2][1]],
      [`Define “${g.terms[3][0]}” in ${n}.`, g.terms[3][1]],
      [`Define “${g.terms[4][0]}” in ${n}.`, g.terms[4][1]]
    ]),
    diagram: {
      diagramKey: `sport-${s}-terms`,
      figNumber: 'Fig. 3.9',
      caption: `Fig. 3.9 ${n} — Visual Terminology Map`,
      alt: `Structured concept-map diagram grouping ${n} terms around a central game badge for quick viva revision.`,
      drawInstructions: [
        `Draw a centre oval/box labelled “${n} Key Terms” with 8 neat radiating word cards.`,
        'Write each term in bold inside its card with a short 2–3 word clue below it.',
        'Keep neat spacing and use only dark blue/pencil and gold highlight lines.'
      ],
      labels: g.terms.slice(0, 6).map(([t]) => t)
    }
  };

  const playersSpread: RecordFileSpread = {
    id: `p3-${s}-players`,
    sectionId: 'practical-3',
    shortTitle: '10. Players & Tournaments',
    title: `${n}: Famous Players & Major Tournaments`,
    subtitle: `Practical 3 · India & World Legends, Awards & Events · Sheet 10 of 11`,
    groupTag: n,
    aim: `To record famous Indian and international players, major sports awards, and leading national and world tournaments of ${n}.`,
    equipment: [
      'Record File, pen, and ruler',
      'Optional neat portrait sketches or clean hand-drawn tournament pyramid'
    ],
    procedure: [
      `Make Table A listing famous Indian and World ${n} players along with their country and major achievement.`,
      `Make Table B listing major World, Asian, Indian, and school-level ${n} tournaments.`,
      'Note India’s top national sports honours: Major Dhyan Chand Khel Ratna Award, Arjuna Award, and Dronacharya Award (for coaches).',
      'Draw the neat “Tournament Pathway & Awards” pyramid on the facing blank page (no copyrighted photos needed).'
    ],
    scoringHeading: 'Players & Tournaments Tables',
    normsTables: [
      {
        title: `Table A: Famous ${n} Players (India & World)`,
        headers: ['Player Name', 'Country', 'Notable Achievement / Award'],
        rows: g.playersRows
      },
      {
        title: `Table B: Major ${n} Tournaments`,
        headers: ['Tournament Name', 'Level', 'Key Detail'],
        rows: g.tournamentsRows
      }
    ],
    observationTable: {
      title: 'My School / District Tournament Record (Blank)',
      columns: [
        { key: 'event', label: 'Event / Level' },
        { key: 'year', label: 'Year', numeric: true },
        { key: 'result', label: 'Position / Participation' }
      ],
      rowLabels: ['Inter-House', 'Inter-School / Cluster', 'District / CBSE Nationals']
    },
    resultLines: [
      `Famous Indian and world players and major tournaments of ${n} have been recorded neatly.`,
      'School and district competitions follow a transparent Fixed match order.'
    ],
    safetyAndContraindications: [
      'Use only neat hand-drawn diagrams or properly credited/copyright-free portraits in your school file.'
    ],
    vivaPoints: toViva([
      [`Name two famous Indian ${n} players.`, `${g.playersRows[0][0]} and ${g.playersRows[1][0]} (also ${g.playersRows[2][0]}).`],
      [`Name one famous international ${n} player.`, `${g.playersRows[g.playersRows.length - 1][0]} (${g.playersRows[g.playersRows.length - 1][1]}).`],
      [`Name the biggest world tournament in ${n}.`, g.tournamentsRows[0][0]],
      [`Name a major Indian domestic tournament in ${n}.`, g.tournamentsRows[3][0] + ' / ' + g.tournamentsRows[4][0]],
      ['Which is India’s highest sporting honour?', 'The Major Dhyan Chand Khel Ratna Award (followed by the Arjuna Award; Dronacharya Award is for coaches).']
    ]),
    diagram: {
      diagramKey: `sport-${s}-players`,
      figNumber: 'Fig. 3.10',
      caption: `Fig. 3.10 ${n} — Competition Pyramid & Indian Sports Awards`,
      alt: `Layered pyramid diagram showing the ${n} competition pathway from School and District to State, National, Asian, and World or Olympic level, beside an Indian Sports Awards box.`,
      drawInstructions: [
        'Draw a 4-tier competition pyramid: School/CBSE (bottom) → State/National → Asian → World/Olympics (top).',
        `Write the matching ${n} tournament names beside each tier.`,
        'Add a small “National Sports Awards” box listing Khel Ratna, Arjuna, and Dronacharya Awards.'
      ],
      labels: ['World / Olympics', 'Asian Level', 'National / India', 'School (Fixed match order)', 'National Awards']
    }
  };

  const vivaSpread: RecordFileSpread = {
    id: `p3-${s}-viva`,
    sectionId: 'practical-3',
    shortTitle: '11. Viva Points',
    title: `${n}: Final Viva Points & Revision`,
    subtitle: `Practical 3 · Oral Exam Questions & Answers · Sheet 11 of 11`,
    groupTag: n,
    aim: `To revise the most frequently asked CBSE Class 11 & 12 external examiner viva questions for ${n}.`,
    equipment: [
      'Completed Practical 3 Record File sheets (Sheets 1–10)',
      'Pen to record mock viva practice dates'
    ],
    procedure: [
      'Read all 5 key viva questions below along with the viva points at the end of Sheets 1 to 10.',
      'Practice speaking every answer aloud in 1–2 clear, confident sentences with exact units (m, cm, g, kg, seconds, minutes).',
      'Memorise the exact court/field dimensions, team size, match duration, 2 Indian players, and 2 tournaments.',
      'Keep your Practical 3 diagram page clean and indexed so you can point to any line when asked.'
    ],
    scoringHeading: 'CBSE Practical 3 Marking guide (Game + Viva)',
    normsTables: [
      {
        title: 'Quick Practical Marks Reminder (Out of 30 Total)',
        headers: ['Component', 'Max Marks', 'What the Examiner Checks'],
        rows: [
          ['Proficiency in Games & Sports (Skill)', '7 Marks', 'Fundamental skill form, control, and rules'],
          ['Record File (All 3 Practicals)', '5 Marks', 'Neatness, labelled diagrams, completeness'],
          ['Viva Voce (Fitness + Yoga + Game)', '5 Marks', 'Clear, accurate oral answers with units'],
          ['Note (Fitness 6 + Yoga 7)', '13 Marks', 'Completed under Practicals 1 & 2']
        ]
      }
    ],
    observationTable: {
      title: 'Mock Viva Practice Sheet (Blank)',
      columns: [
        { key: 'round', label: 'Revision Round' },
        { key: 'date', label: 'Date', placeholder: 'DD/MM/YYYY' },
        { key: 'score', label: 'Answered Correctly (out of 5)', numeric: true },
        { key: 'remark', label: 'Topic to Revise' }
      ],
      rowLabels: ['Self Practice', 'Partner Practice', 'Teacher Pre-Board Viva']
    },
    resultLines: [
      `All 11 sheets of Practical 3 (${n}) have been completed and revised for the CBSE practical viva.`,
      'The student is ready to answer measurement, rule, skill, and history questions clearly.'
    ],
    safetyAndContraindications: [
      'Arrive early on practical exam day in neat sports uniform with properly covered and labelled Record File.',
      'Keep a calm posture, greet the examiner politely, and say “I will revise that” honestly if unsure.'
    ],
    vivaPoints: toViva(g.generalViva),
    diagram: {
      diagramKey: `sport-${s}-viva`,
      figNumber: 'Fig. 3.11',
      caption: `Fig. 3.11 ${n} — 5-Point Viva Readiness Card`,
      alt: `Five-card visual revision graphic for ${n} viva voce showing exact ${surface.toLowerCase()} size, team count, match duration, governing bodies, and exam-day checklist.`,
      drawInstructions: [
        'Draw a neat “Viva Quick-Check” card with 5 boxed facts (Size, Players, Duration, Governing Body, 4 Skills).',
        'Leave a tiny checkbox beside each fact to tick after revising.',
        'Include the teacher signature and date line neatly at the bottom.'
      ],
      labels: ['1. Size (m & cm)', '2. Players', '3. Duration', '4. Rules & 4 Skills', '5. Players & Cups']
    }
  };

  return [
    introSpread,
    courtSpread,
    equipmentSpread,
    rulesSpread,
    ...skillSpreads,
    termsSpread,
    playersSpread,
    vivaSpread
  ];
}
