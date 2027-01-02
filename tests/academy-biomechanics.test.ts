import assert from 'node:assert/strict';
import { BIOMECH_SETUPS, analyseSession, assessFraming, type PoseFrame } from '../utils/academyBiomechanics.ts';
import type { PoseLandmark } from '../utils/poseBiomechanics.ts';

assert.equal(BIOMECH_SETUPS.length, 13);
for (const id of ['pushups','curl_ups','flamingo','plate_tapping','sprint','run_600m','jump','agility','balance','throw','kick','sit_reach','bmi'])
  assert.ok(BIOMECH_SETUPS.some(s=>s.id===id), id);
for (const s of BIOMECH_SETUPS) { assert.ok(s.angle && s.distance && s.honest && s.manual, s.id); }

function body(over: Record<number,[number,number]> = {}): PoseLandmark[] {
  const lm: PoseLandmark[] = Array.from({length:33},()=>({x:.5,y:.5,visibility:.95}));
  const base: Record<number,[number,number]> = {0:[.5,.12],11:[.43,.28],12:[.57,.28],13:[.38,.45],14:[.62,.45],15:[.36,.62],16:[.64,.62],23:[.45,.55],24:[.55,.55],25:[.44,.75],26:[.56,.75],27:[.44,.93],28:[.56,.93]};
  for (const [k,v] of Object.entries({...base,...over})) lm[Number(k)]={x:v[0],y:v[1],visibility:.95};
  return lm;
}
assert.equal(assessFraming(body()).ready, true);
assert.equal(assessFraming(body({27:[.44,.995],28:[.56,.995]})).ready, false);
assert.match(assessFraming(undefined).messages[0], /No player/);

// Jump: hips rise .15 of frame, body span .81, height 150 -> ~28cm
const jumpFrames: PoseFrame[] = [0,1,2,3,4,5,6,7].map(i=>({t:i*100,landmarks:body({23:[.45,i<3?.55:.40],24:[.55,i<3?.55:.40]})}));
const jump = analyseSession('jump', jumpFrames, {heightCm:150});
assert.match(jump.headline, /Jump ≈ 2[5-9] cm/);

// Pushups: elbow bent/straight cycles
const pushFrames: PoseFrame[] = [];
for (let r=0;r<3;r++) for (const bent of [false,true,false])
  pushFrames.push({t:pushFrames.length*200, landmarks: body(bent?{13:[.30,.42],15:[.43,.30],14:[.70,.42],16:[.57,.30]}:{13:[.43,.45],15:[.43,.62],14:[.57,.45],16:[.57,.62]})});
assert.match(analyseSession('pushups', pushFrames).headline, /^[1-9]\d* push-ups/);

// Sprint speed from distance/duration
const run: PoseFrame[] = Array.from({length:11},(_,i)=>({t:i*500,landmarks:body({23:[.2+i*.05,.55],24:[.3+i*.05,.55]})}));
const sprint = analyseSession('sprint', run, {distanceM:50});
assert.equal(sprint.headline, '5.00 s');
assert.ok(sprint.metrics.some(m=>m.value==='10.00 m/s'));

// BMI manual only
assert.match(analyseSession('bmi', [], {heightCm:150, manualValue:45}).headline, /BMI 20\.0/);
// Too few frames honest
assert.match(analyseSession('kick', run.slice(0,2)).headline, /Not enough/);
console.log('academy-biomechanics ok');
