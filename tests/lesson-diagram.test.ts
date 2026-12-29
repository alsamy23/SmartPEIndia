import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLessonDiagramSvg, detectDiagramSport, diagramContextKind,
  lessonDiagramDataUrl, wrapCaption,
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
