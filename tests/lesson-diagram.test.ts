import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDiagramTitle, buildLessonDiagramSvg, detectDiagramSport, diagramContextKind,
  DIAGRAM_TITLE_MAX_CHARS, lessonDiagramDataUrl, wrapCaption,
} from '../utils/lessonDiagram.ts';

test('sport detection from sport, topic, prompt', () => {
  assert.equal(detectDiagramSport('Badminton', 'Service'), 'badminton');
  assert.equal(detectDiagramSport('Tennis', 'Volley'), 'tennis');
  assert.equal(detectDiagramSport('Table Tennis', 'Serve'), 'table-tennis');
  assert.equal(detectDiagramSport('', 'Dribbling basics'), 'basketball');
  assert.equal(detectDiagramSport('Kho Kho', 'Chasing'), 'kho-kho');
  assert.equal(detectDiagramSport('Kabaddi', 'Raid'), 'kabaddi');
  assert.equal(detectDiagramSport('Cricket', 'Cover drive'), 'cricket');
  assert.equal(detectDiagramSport('Yoga', 'Surya Namaskar'), 'yoga');
  assert.equal(detectDiagramSport('Athletics', 'Sprint start'), 'athletics');
  assert.equal(detectDiagramSport('Volleyball', 'Serve'), 'volleyball');
  assert.equal(detectDiagramSport('Hockey', 'Push pass'), 'hockey');
  assert.equal(detectDiagramSport('Football', 'Shooting'), 'football');
  assert.equal(detectDiagramSport('Chess', 'Openings'), 'generic');
});

test('each sport diagram is distinct and labelled', () => {
  const sports = ['Badminton', 'Tennis', 'Basketball', 'Football', 'Volleyball',
    'Cricket', 'Kabaddi', 'Kho-Kho', 'Athletics', 'Yoga', 'Table Tennis', 'Hockey'];
  const svgs = sports.map((sport) =>
    buildLessonDiagramSvg({ prompt: 'Students practise in pairs', context: 'warmup drill', sport, topic: 'Service' }));
  assert.equal(new Set(svgs).size, sports.length);
  assert.match(svgs[0], /BADMINTON COURT • CONE STATIONS/);
  assert.match(svgs[2], /BASKETBALL COURT/);
  assert.match(svgs[5], /CRICKET GROUND/);
});

test('context overlays differ: warmup cones, drill arrows, game teams', () => {
  const base = { prompt: 'Practice layout for the class', sport: 'Badminton', topic: 'Service' };
  const warm = buildLessonDiagramSvg({ ...base, context: 'warmup drill' });
  const drill = buildLessonDiagramSvg({ ...base, context: 'technical skill demonstration' });
  const game = buildLessonDiagramSvg({ ...base, context: 'small sided game' });
  assert.notEqual(warm, drill); assert.notEqual(drill, game); assert.notEqual(warm, game);
  assert.equal(diagramContextKind('warmup drill'), 'warmup');
  assert.equal(diagramContextKind('small sided game'), 'game');
  assert.equal(diagramContextKind('technical'), 'explanation');
});

test('caption wraps to 2 lines without overflow and escapes XML', () => {
  const lines = wrapCaption('word '.repeat(60));
  assert.equal(lines.length, 2);
  assert.ok(lines.every((l) => l.length <= 88));
  const svg = buildLessonDiagramSvg({ prompt: 'Use <cones> & "balls" for practice today', sport: 'Tennis', topic: 'Serve' });
  assert.ok(!svg.includes('<cones>'));
  assert.match(svg, /&lt;cones&gt;/);
});

test('data URL for PDF export, short prompt rejected', () => {
  const url = lessonDiagramDataUrl({ prompt: 'Cone stations around the court', context: 'warmup', sport: 'Basketball', topic: 'Dribbling' });
  assert.ok(url?.startsWith('data:image/svg+xml'));
  assert.equal(lessonDiagramDataUrl({ prompt: 'hi' }), undefined);
});

import { detectDiagramPattern } from '../utils/lessonDiagram.ts';

test('activity patterns: football passing cones, badminton service, basketball slalom, tag game', () => {
  assert.equal(detectDiagramPattern('Football passing around cones in triangle'), 'passing');
  assert.equal(detectDiagramPattern('Badminton low service to diagonal service box'), 'service');
  assert.equal(detectDiagramPattern('Basketball dribbling slalom through cones'), 'dribbling-slalom');
  assert.equal(detectDiagramPattern('Fun tag game, chaser tags runners in safe zones', 'small sided game'), 'tag-chase');
  assert.equal(detectDiagramPattern('Shooting at target zones in goal'), 'shooting');
  assert.equal(detectDiagramPattern('4x100 relay baton exchange'), 'relay');
  assert.equal(detectDiagramPattern('Circle game passing around'), 'passing');
});

test('pattern diagrams labelled with skill, legend, movement', () => {
  const passing = buildLessonDiagramSvg({ prompt: 'Triangle passing around cones', context: 'technical skill demonstration', sport: 'Football', topic: 'Passing', activity: 'Triangle Passing Drill' });
  assert.match(passing, /FOOTBALL PITCH • PASSING LANES/);
  assert.match(passing, /Player/); assert.match(passing, /Cone/); assert.match(passing, /PASS/);
  const service = buildLessonDiagramSvg({ prompt: 'Low serve practice', context: 'technical', sport: 'Badminton', topic: 'Service', activity: 'Diagonal service practice' });
  assert.match(service, /SERVICE TO DIAGONAL BOX/); assert.match(service, /SERVER/); assert.match(service, /DIAGONAL BOX/);
  const slalom = buildLessonDiagramSvg({ prompt: 'Dribbling through cones', context: 'technical', sport: 'Basketball', topic: 'Dribbling', activity: 'Cone slalom dribbling' });
  assert.match(slalom, /DRIBBLING SLALOM/); assert.match(slalom, /START/);
  const tag = buildLessonDiagramSvg({ prompt: 'Tag game with safe zones', context: 'small sided game', sport: 'Football', topic: 'Fun game', activity: 'Chase and tag game' });
  assert.match(tag, /TAG \/ CHASE ZONES/); assert.match(tag, /CHASER/); assert.match(tag, /SAFE ZONE/);
  assert.notEqual(passing, service); assert.notEqual(slalom, tag);
});

/** Minimal XML well-formedness check: balanced tags, no duplicate
 *  attributes on any element, no unescaped & in text/attributes.
 *  Duplicate attributes made browsers refuse the SVG data URL entirely
 *  (broken-image alt text on phones), so this guards every sport/pattern. */
function assertWellFormedSvg(svg: string, label: string) {
  assert.ok(svg.startsWith('<svg '), `${label}: starts with <svg`);
  assert.ok(svg.trimEnd().endsWith('</svg>'), `${label}: ends with </svg>`);
  // No raw & that is not part of an entity reference
  assert.ok(!/&(?!(amp|lt|gt|quot|apos);)/.test(svg), `${label}: unescaped &`);
  const stack: string[] = [];
  const tagRe = /<(\/?)([a-zA-Z][\w-]*)((?:\s+[\w-]+="[^"]*")*)\s*(\/?)>/g;
  let consumed = 0;
  for (const match of svg.matchAll(tagRe)) {
    const [whole, closing, name, attrText, selfClosing] = match;
    // Text between tags must not contain a stray '<'
    const between = svg.slice(consumed, match.index);
    assert.ok(!between.includes('<'), `${label}: stray < in text "${between}"`);
    consumed = (match.index ?? 0) + whole.length;
    const attrNames = [...attrText.matchAll(/([\w-]+)="/g)].map((m) => m[1]);
    assert.equal(new Set(attrNames).size, attrNames.length,
      `${label}: duplicate attribute on <${name}> (${attrNames.join(', ')})`);
    if (closing) {
      assert.equal(stack.pop(), name, `${label}: mismatched closing </${name}>`);
    } else if (!selfClosing) {
      stack.push(name);
    }
  }
  assert.deepEqual(stack, [], `${label}: unclosed tags ${stack.join(', ')}`);
}

test('every sport x pattern diagram is well-formed XML (no duplicate attributes)', () => {
  const sports = ['Badminton', 'Tennis', 'Basketball', 'Football', 'Volleyball',
    'Cricket', 'Kabaddi', 'Kho-Kho', 'Athletics', 'Yoga', 'Table Tennis', 'Hockey', 'Chess'];
  const cases: Array<[string, string, string]> = [
    // [prompt, context, topic]
    ['Triangle passing around cones', 'technical skill demonstration', 'Passing'],
    ['Cone weave agility ladder drill', 'technical', 'Agility'],
    ['Dribbling slalom through cones', 'technical', 'Dribbling'],
    ['Shooting at target zones in goal', 'technical', 'Shooting'],
    ['Low serve to diagonal service box', 'technical', 'Service'],
    ['4x100 relay baton exchange', 'technical', 'Relay'],
    ['Circle game in the middle', 'small sided game', 'Fun game'],
    ['Tag game, chaser tags runners, safe zones', 'small sided game', 'Fun game'],
    ['Small sided 4v4 match', 'small sided game', 'Match play'],
    ['Warm-up cone stations circuit', 'warmup drill', 'Warm-up'],
    ['Students practise the skill in pairs', 'technical', 'Technique'],
  ];
  for (const sport of sports) {
    for (const [prompt, context, topic] of cases) {
      const svg = buildLessonDiagramSvg({ prompt, context, sport, topic, activity: prompt });
      assertWellFormedSvg(svg, `${sport} / ${topic}`);
      // Data URL must decode back to the same well-formed SVG (phone render path)
      const url = lessonDiagramDataUrl({ prompt, context, sport, topic, activity: prompt });
      assert.ok(url?.startsWith('data:image/svg+xml;charset=utf-8,'), `${sport}: data URL prefix`);
      assertWellFormedSvg(decodeURIComponent(url!.split(',')[1]), `${sport} / ${topic} (data URL)`);
    }
  }
});

test('override attributes replace defaults instead of duplicating (net, goals, hoops, poles)', () => {
  // Badminton net: stroke-width 5 once, no default 2.5 alongside
  const badminton = buildLessonDiagramSvg({ prompt: 'Serve practice', context: 'technical', sport: 'Badminton', topic: 'Service' });
  assert.match(badminton, /<line x1="320" y1="84" x2="320" y2="284" stroke="#ffffff" stroke-width="5"\/>/);
  // Football goals: gold stroke once
  const football = buildLessonDiagramSvg({ prompt: 'Passing practice', context: 'technical', sport: 'Football', topic: 'Passing' });
  assert.match(football, /<rect x="32" y="160" width="16" height="48" fill="none" stroke="#D4A017" stroke-width="2\.5"\/>/);
  // Basketball hoops: gold stroke + width 4 once
  const basketball = buildLessonDiagramSvg({ prompt: 'Dribbling practice', context: 'technical', sport: 'Basketball', topic: 'Dribbling' });
  assert.match(basketball, /<circle cx="72" cy="184" r="9" fill="none" stroke="#D4A017" stroke-width="4"\/>/);
  // Kho-kho poles: gold fill replaces fill="none"
  const kho = buildLessonDiagramSvg({ prompt: 'Chasing practice', context: 'technical', sport: 'Kho-Kho', topic: 'Chasing' });
  assert.match(kho, /<circle cx="80" cy="184" r="10" fill="#D4A017" stroke="#ffffff" stroke-width="2\.5"\/>/);
  for (const svg of [badminton, football, basketball, kho]) assertWellFormedSvg(svg, 'override');
});

test('mobile readability: title, caption, legend and pattern labels use enlarged fonts', () => {
  const svg = buildLessonDiagramSvg({ prompt: 'Triangle passing around cones', context: 'technical', sport: 'Football', topic: 'Passing', activity: 'Pass and move' });
  assert.match(svg, /font-size="16" font-weight="800"/); // title
  assert.match(svg, /font-size="14" font-weight="700" fill="#334155"/); // caption
  assert.match(svg, /font-size="12" font-weight="700"/); // legend
  assert.match(svg, /font-size="13" font-weight="800"/); // PASS labels
});

test('title never overlaps legend box (owner screenshot regression)', () => {
  // Exact owner case: long topic previously ran under the legend at x=442
  const svg = buildLessonDiagramSvg({
    prompt: 'Cone Dribble students dribble through cones, partner passing pairs',
    context: 'technical skill demonstration', sport: 'Football',
    topic: 'Dribbling and Passing', activity: 'Cone Dribble and Partner Passing',
  });
  const title = svg.match(/font-size="16" font-weight="800" fill="#0D2B52">([^<]+)</)?.[1] ?? '';
  assert.ok(title.length > 0 && title.length <= DIAGRAM_TITLE_MAX_CHARS, `title "${title}" (${title.length})`);
  assert.equal(title, 'FOOTBALL PITCH • DRIBBLING SLALOM');
  // Every sport x pattern x long topic stays within the cap
  const sports = ['badminton', 'tennis', 'basketball', 'football', 'volleyball', 'cricket',
    'kabaddi', 'kho-kho', 'athletics', 'yoga', 'table-tennis', 'hockey', 'generic'] as const;
  const patterns = ['passing', 'cone-weave', 'dribbling-slalom', 'shooting', 'service',
    'relay', 'circle-game', 'tag-chase', 'small-sided', 'stations', 'drill'] as const;
  for (const sport of sports) {
    for (const pattern of patterns) {
      const t = buildDiagramTitle(sport, pattern, 'A very long topic name that would overflow');
      assert.ok(t.length <= DIAGRAM_TITLE_MAX_CHARS, `${sport}/${pattern}: "${t}"`);
    }
  }
  // Short topic is kept when it fits
  assert.equal(buildDiagramTitle('football', 'passing', 'Passing'), 'FOOTBALL PITCH • PASSING LANES • PASSING');
});
