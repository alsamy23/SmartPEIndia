import { calculateVectorAngle, POSE_IDX, type PoseLandmark } from './poseBiomechanics.ts';

export type BiomechTestId =
  | 'pushups' | 'curl_ups' | 'flamingo' | 'plate_tapping' | 'sprint' | 'run_600m'
  | 'jump' | 'agility' | 'balance' | 'throw' | 'kick' | 'sit_reach' | 'bmi';

export interface BiomechSetup {
  id: BiomechTestId; label: string; group: 'Fitness' | 'Academy skill';
  angle: string; distance: string; height: string; orientation: 'Landscape' | 'Portrait or landscape';
  lane: string; metric: string; honest: string; manual: string;
}
export const BIOMECH_SETUPS: BiomechSetup[] = [
  { id:'pushups',label:'Push-ups',group:'Fitness',angle:'Side view, 90° to body',distance:'2–2.5 m',height:'30–50 cm, floor level',orientation:'Landscape',lane:'Whole body head to feet in frame',metric:'Reps + elbow angle + plank line',honest:'Rep count is an estimate; coach confirms doubtful reps.',manual:'Coach counts reps.' },
  { id:'curl_ups',label:'Partial curl-ups',group:'Fitness',angle:'Side view, 90° to body',distance:'2–2.5 m',height:'40–60 cm',orientation:'Landscape',lane:'Head, hips, knees and feet visible',metric:'Reps + torso rise angle',honest:'Shoulder lift is estimated from landmarks, not a mat sensor.',manual:'Coach counts reps.' },
  { id:'flamingo',label:'Flamingo balance',group:'Fitness',angle:'Front view',distance:'2.5–3 m',height:'Waist height, about 1 m',orientation:'Portrait or landscape',lane:'Head to supporting foot, space both sides',metric:'Stable time + falls + sway',honest:'Fall detection can miss a small foot touch; coach confirms.',manual:'Stopwatch + fall count.' },
  { id:'plate_tapping',label:'Plate tapping',group:'Fitness',angle:'Front view',distance:'1.5–2 m',height:'Table height',orientation:'Landscape',lane:'Both plates and moving hand visible',metric:'Tap cycles + time',honest:'Ball/plate contact is inferred from wrist movement.',manual:'Stopwatch for 25 cycles.' },
  { id:'sprint',label:'Sprint / 50 m dash',group:'Fitness',angle:'Side view at finish line; second phone at start if possible',distance:'4–6 m from lane',height:'1–1.2 m tripod',orientation:'Landscape',lane:'Finish line vertical in frame; runner crosses left–right',metric:'Gate time + speed estimate + cadence estimate',honest:'One phone cannot see start and finish of 50 m. Use coach start tap or two phones; not photo-finish timing.',manual:'Stopwatch.' },
  { id:'run_600m',label:'600 m run/walk',group:'Fitness',angle:'Finish-line side view',distance:'5 m from finish',height:'1.2 m tripod',orientation:'Landscape',lane:'Finish gate only; laps counted by coach',metric:'Lap taps + finish time',honest:'Camera cannot cover 600 m. This is a lap/finish timer, not full-course tracking.',manual:'Stopwatch + lap counter.' },
  { id:'jump',label:'Vertical jump',group:'Academy skill',angle:'Front or side view',distance:'3–4 m',height:'Waist height, about 1 m',orientation:'Portrait or landscape',lane:'Head room above jump and feet visible',metric:'Jump height estimate (cm) + flight time',honest:'Height uses entered body height for scale; compare same setup only.',manual:'Wall reach mark / tape.' },
  { id:'agility',label:'Agility shuttle',group:'Academy skill',angle:'Side view, whole shuttle lane',distance:'6–8 m for 5 m shuttle; farther for longer lane',height:'1.2–1.5 m',orientation:'Landscape',lane:'Both turn lines inside frame with margin',metric:'Time + direction changes + turn count',honest:'If a turn line is outside frame, time is invalid — move phone back.',manual:'Stopwatch.' },
  { id:'balance',label:'Balance / landing',group:'Academy skill',angle:'Front view',distance:'2.5–3.5 m',height:'Waist height',orientation:'Portrait or landscape',lane:'Full body plus landing space',metric:'Sway + stable time + knee alignment estimate',honest:'Knee alignment is a screening estimate, not medical diagnosis.',manual:'Coach observation.' },
  { id:'throw',label:'Throw technique',group:'Academy skill',angle:'Side view, 90° to throwing direction',distance:'4–5 m',height:'Shoulder height, about 1.4 m',orientation:'Landscape',lane:'Thrower centred; safe empty throwing lane',metric:'Wrist speed estimate + elbow angle + release direction',honest:'Ball is not tracked; throw distance must be taped manually.',manual:'Tape distance + coach technique rating.' },
  { id:'kick',label:'Kick technique',group:'Academy skill',angle:'Side view, 90° to kick direction',distance:'4–5 m',height:'Waist height, about 1 m',orientation:'Landscape',lane:'Kicker and follow-through space visible',metric:'Foot speed estimate + knee angle + follow-through',honest:'Ball speed/distance is not measured; tape or target score manually.',manual:'Target score / tape distance.' },
  { id:'sit_reach',label:'Sit & reach',group:'Fitness',angle:'Side view',distance:'2–2.5 m',height:'Floor level, 30 cm',orientation:'Landscape',lane:'Feet, hands and reach box visible',metric:'Reach estimate (cm)',honest:'Camera estimate only; official score needs reach box scale.',manual:'Reach box / ruler.' },
  { id:'bmi',label:'BMI',group:'Fitness',angle:'No camera',distance:'—',height:'—',orientation:'Portrait or landscape',lane:'Measured height and weight',metric:'BMI from entered height/weight',honest:'Camera cannot measure weight. Never estimate BMI from photo.',manual:'Height scale + weighing scale.' },
];

export interface PoseFrame { t: number; landmarks: PoseLandmark[] }
export interface FramingResult { score: number; ready: boolean; messages: string[]; bodyHeightPct: number; visibilityPct: number }
const CORE = [0,11,12,15,16,23,24,25,26,27,28];
export function assessFraming(lm: PoseLandmark[] | undefined): FramingResult {
  if (!lm || lm.length < 29) return { score:0, ready:false, messages:['No player detected — step into frame'], bodyHeightPct:0, visibilityPct:0 };
  const pts = CORE.map(i=>lm[i]).filter(Boolean);
  const xs=pts.map(p=>p.x), ys=pts.map(p=>p.y);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const bodyHeightPct=Math.round((maxY-minY)*100);
  const visibilityPct=Math.round(pts.filter(p=>(p.visibility??0.6)>=0.35).length/pts.length*100);
  const messages:string[]=[]; let score=100;
  if (minY<0.04){messages.push('Head too close to top — move phone back');score-=25;}
  if (maxY>0.97){messages.push('Feet cut off — move phone back / tilt down');score-=25;}
  if (minX<0.03||maxX>0.97){messages.push('Body touches side edge — centre player / move back');score-=20;}
  if (bodyHeightPct<45){messages.push('Player too small — move phone closer');score-=20;}
  if (bodyHeightPct>92){messages.push('Player too big — move phone back');score-=15;}
  if (visibilityPct<70){messages.push('Some joints hidden — improve light / change angle');score-=20;}
  if (!messages.length) messages.push('Framing good — full body covered');
  score=Math.max(0,score);
  return {score,ready:score>=80, messages, bodyHeightPct, visibilityPct};
}
const mid=(a?:PoseLandmark,b?:PoseLandmark)=>a&&b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2}:undefined;
const hip=(lm:PoseLandmark[])=>mid(lm[POSE_IDX.LEFT_HIP],lm[POSE_IDX.RIGHT_HIP]);
const shoulder=(lm:PoseLandmark[])=>mid(lm[POSE_IDX.LEFT_SHOULDER],lm[POSE_IDX.RIGHT_SHOULDER]);
function bodySpan(lm:PoseLandmark[]){const ys=CORE.map(i=>lm[i]?.y).filter((v):v is number=>typeof v==='number');return Math.max(...ys)-Math.min(...ys);}
function cycles(values:number[], low:number, high:number){let state=values[0]<=low?'low':'high',count=0;for(const v of values){if(state==='low'&&v>=high){count++;state='high';}else if(state==='high'&&v<=low)state='low';}return count;}
function peakSpeed(frames:PoseFrame[], idx:number, heightCm:number){
  let peak=0;
  for(let i=1;i<frames.length;i++){const a=frames[i-1].landmarks[idx],b=frames[i].landmarks[idx];const dt=(frames[i].t-frames[i-1].t)/1000;const span=bodySpan(frames[i].landmarks);if(!a||!b||dt<=0||span<=0)continue;const mPerUnit=(heightCm/100)/span;peak=Math.max(peak,Math.hypot(b.x-a.x,b.y-a.y)*mPerUnit/dt);}
  return peak;
}
export interface BiomechResult { headline:string; metrics:{label:string;value:string}[]; confidence:'High'|'Medium'|'Low'; note:string }
export function analyseSession(test:BiomechTestId, frames:PoseFrame[], opts:{heightCm?:number;distanceM?:number;durationSec?:number;manualValue?:number}={}):BiomechResult{
  const heightCm=opts.heightCm&&opts.heightCm>80?opts.heightCm:150;
  const duration=opts.durationSec ?? (frames.length>1?(frames[frames.length-1].t-frames[0].t)/1000:0);
  const framing=frames.length?assessFraming(frames[Math.floor(frames.length/2)].landmarks):assessFraming(undefined);
  const confidence=framing.score>=85?'High':framing.score>=65?'Medium':'Low';
  const note='On-device estimate. Same phone position for retest. Coach confirms doubtful result; manual score stays official.';
  if(test==='bmi'){
    const w=opts.manualValue; const bmi=w? w/Math.pow(heightCm/100,2):0;
    return {headline:bmi?`BMI ${bmi.toFixed(1)}`:'Enter weight',metrics:[{label:'Height',value:`${heightCm} cm`},{label:'Weight',value:w?`${w} kg`:'—'}],confidence:'High',note:'BMI from measured height and weight only.'};
  }
  if(frames.length<5) return {headline:'Not enough movement captured',metrics:[{label:'Frames',value:String(frames.length)}],confidence:'Low',note};
  const hips=frames.map(f=>hip(f.landmarks)).filter(Boolean) as {x:number;y:number}[];
  if(test==='pushups'){
    const angles=frames.map(f=>Math.min(calculateVectorAngle(f.landmarks[11],f.landmarks[13],f.landmarks[15]),calculateVectorAngle(f.landmarks[12],f.landmarks[14],f.landmarks[16])));
    const reps=cycles(angles,95,155);
    return {headline:`${reps} push-ups (estimate)`,metrics:[{label:'Deepest elbow angle',value:`${Math.round(Math.min(...angles))}°`},{label:'Time',value:`${duration.toFixed(1)} s`}],confidence,note};
  }
  if(test==='curl_ups'){
    const rises=frames.map(f=>{const s=shoulder(f.landmarks),h=hip(f.landmarks);return s&&h?h.y-s.y:0;});
    const reps=cycles(rises,Math.min(...rises)+0.03,Math.max(...rises)-0.01);
    return {headline:`${reps} curl-ups (estimate)`,metrics:[{label:'Time',value:`${duration.toFixed(1)} s`}],confidence,note};
  }
  if(test==='plate_tapping'){
    const wrist=frames.map(f=>Math.min(f.landmarks[15].y,f.landmarks[16].y));
    const taps=cycles(wrist,Math.min(...wrist)+0.02,Math.max(...wrist)-0.01);
    return {headline:`${taps} tap cycles (estimate)`,metrics:[{label:'Time',value:`${duration.toFixed(2)} s`}],confidence,note};
  }
  if(test==='jump'){
    const baseCount=Math.max(3,Math.floor(hips.length/5)); const base=hips.slice(0,baseCount).reduce((a,p)=>a+p.y,0)/baseCount;
    const rise=Math.max(0,base-Math.min(...hips.map(p=>p.y)));
    const span=bodySpan(frames[0].landmarks); const cm=span>0?rise/span*heightCm:0;
    return {headline:`Jump ≈ ${cm.toFixed(0)} cm`,metrics:[{label:'Hip rise',value:`${cm.toFixed(1)} cm`},{label:'Scale height',value:`${heightCm} cm`}],confidence,note};
  }
  if(test==='flamingo'||test==='balance'){
    const xs=hips.map(p=>p.x),ys=hips.map(p=>p.y);
    const sway=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*100;
    return {headline:`Sway ${sway.toFixed(1)}% of frame`,metrics:[{label:'Stable capture',value:`${duration.toFixed(1)} s`},{label:'Lower sway is better',value:sway<4?'Steady':sway<8?'Moderate':'High sway'}],confidence,note};
  }
  if(test==='sprint'||test==='agility'||test==='run_600m'){
    let turns=0,dir=0;
    for(let i=2;i<hips.length;i++){const v=hips[i].x-hips[i-2].x;const d=v>0.004?1:v<-0.004?-1:0;if(d&&dir&&d!==dir)turns++;if(d)dir=d;}
    const dist=opts.distanceM|| (test==='run_600m'?600:test==='agility'?20:50);
    const speed=duration>0?dist/duration:0;
    return {headline:`${duration.toFixed(2)} s`,metrics:[{label:'Distance used',value:`${dist} m`},{label:'Average speed',value:`${speed.toFixed(2)} m/s`},{label:'Direction changes',value:String(turns)}],confidence,note};
  }
  if(test==='throw'){
    const speed=Math.max(peakSpeed(frames,15,heightCm),peakSpeed(frames,16,heightCm));
    const elbow=Math.min(...frames.map(f=>Math.min(calculateVectorAngle(f.landmarks[11],f.landmarks[13],f.landmarks[15]),calculateVectorAngle(f.landmarks[12],f.landmarks[14],f.landmarks[16]))));
    return {headline:`Hand speed ≈ ${speed.toFixed(1)} m/s`,metrics:[{label:'Most bent elbow',value:`${Math.round(elbow)}°`},{label:'Ball distance',value:'Measure with tape'}],confidence,note};
  }
  if(test==='kick'){
    const speed=Math.max(peakSpeed(frames,27,heightCm),peakSpeed(frames,28,heightCm));
    const knee=Math.min(...frames.map(f=>Math.min(calculateVectorAngle(f.landmarks[23],f.landmarks[25],f.landmarks[27]),calculateVectorAngle(f.landmarks[24],f.landmarks[26],f.landmarks[28]))));
    return {headline:`Foot speed ≈ ${speed.toFixed(1)} m/s`,metrics:[{label:'Knee bend before kick',value:`${Math.round(knee)}°`},{label:'Ball result',value:'Target / tape manually'}],confidence,note};
  }
  // sit_reach
  const f=frames[frames.length-1].landmarks; const wristX=Math.max(f[15].x,f[16].x); const ankleX=Math.max(f[27].x,f[28].x);
  const span=bodySpan(f); const cm=span>0?(wristX-ankleX)/span*heightCm:0;
  return {headline:`Reach ≈ ${cm.toFixed(0)} cm past toes`,metrics:[{label:'Official score',value:'Reach box scale'}],confidence,note};
}
