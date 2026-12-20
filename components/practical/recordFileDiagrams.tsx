import React from 'react';
import type { SpreadDiagramSpec } from './recordFileTypes.ts';
import { YOGA_DIAGRAM_KEYS, renderYogaDiagram } from './recordFileYogaDiagrams.tsx';
import { SPORT_DIAGRAM_KEYS, renderSportDiagram } from './recordFileSportsDiagrams.tsx';

const NAVY = '#0D2B52';
const GOLD = '#D4A017';
const WHITE = '#FFFFFF';

const CORE_KEYS_LIST = [
  'p1-intro',
  'p1-bmi',
  'p1-flamingo',
  'p1-plate-tapping',
  'p1-partial-curl-up',
  'p1-push-ups-boys',
  'p1-modified-push-ups-girls',
  'p1-sit-and-reach',
  'p1-50m-dash',
  'p1-600m-run-walk',
  't-rj-intro',
  't-rj-chair-stand',
  't-rj-arm-curl',
  't-rj-chair-sit-reach',
  't-rj-back-scratch',
  't-rj-8ft-up-go',
  't-rj-6min-walk',
  't-harvard',
  't-rockport',
  't-bmr-harris',
  't-bmr-mifflin',
  't-bmr-compare',
  't-jm-intro',
  't-jm-front-roll',
  't-jm-back-roll',
  't-jm-half-turns',
  't-jm-full-turns'
] as const;

export const CORE_DIAGRAM_KEYS = new Set<string>(CORE_KEYS_LIST);

export function hasDiagramForKey(key: string): boolean {
  return CORE_DIAGRAM_KEYS.has(key) || YOGA_DIAGRAM_KEYS.has(key) || SPORT_DIAGRAM_KEYS.has(key);
}

const Box: React.FC<{ title: string; sub?: string; children: React.ReactNode }> = ({ title, sub, children }) => (
  <g>
    <rect x={16} y={16} width={568} height={388} rx={14} fill={WHITE} stroke={NAVY} strokeWidth={2.5} />
    <rect x={32} y={28} width={536} height={sub ? 44 : 36} rx={8} fill={NAVY} />
    <text x={300} y={sub ? 47 : 51} textAnchor="middle" fontSize={13.5} fontWeight={800} fill={WHITE}>{title}</text>
    {sub && <text x={300} y={63} textAnchor="middle" fontSize={9.6} fontWeight={700} fill={GOLD}>{sub}</text>}
    {children}
  </g>
);

const LabelBar: React.FC<{ labels: string[] }> = ({ labels }) => (
  <g transform="translate(32, 356)">
    {labels.slice(0, 4).map((lbl, i) => {
      const txt = lbl.length > 22 ? lbl.slice(0, 21) + '…' : lbl;
      return (
        <g key={i} transform={`translate(${i * 135}, 0)`}>
          <rect x={0} y={0} width={130} height={28} rx={6} fill={WHITE} stroke={NAVY} strokeWidth={1.3} />
          <circle cx={9} cy={14} r={3} fill={GOLD} />
          <text x={17} y={17.5} fontSize={8.4} fontWeight={700} fill={NAVY}>{txt}</text>
        </g>
      );
    })}
  </g>
);

const JmMatGrid: React.FC<{ mode: 'intro' | 'front' | 'back' | 'half' | 'full' }> = ({ mode }) => {
  const titleMap = {
    intro: 'JOHNSON-METHENY MAT: 15 ft × 2 ft (4.57 m × 0.61 m)',
    front: 'STUNT 1: FRONT ROLL (10 MARKS)',
    back: 'STUNT 2: BACK ROLL (10 MARKS)',
    half: 'STUNT 3: JUMPING HALF-TURNS (10 MARKS)',
    full: 'STUNT 4: JUMPING FULL-TURNS (10 MARKS)'
  };
  const subMap = {
    intro: '10 equal lanes (18 in / 45.7 cm each) · 4 stunts × 10 = 40 marks',
    front: 'Start outside lane 1 · Perform 2 tucked rolls · Stay inside 2 ft width',
    back: 'Start facing back · Roll over shoulders · Alternate direction cleanly',
    half: 'Jump 180° turns · Land alternately with feet together in each lane',
    full: 'Jump 360° full turns · Land balanced inside marked target lanes'
  };
  return (
    <Box title={titleMap[mode]} sub={subMap[mode]}>
      {/* Outer mat */}
      <rect x={54} y={134} width={492} height={112} fill={GOLD} fillOpacity={0.08} stroke={NAVY} strokeWidth={2.5} />
      {/* Centre longitudinal line */}
      <line x1={54} y1={190} x2={546} y2={190} stroke={NAVY} strokeWidth={1.5} strokeDasharray="6 4" />
      {/* 10 lanes */}
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
        const x = 54 + i * 49.2;
        const shaded = i % 2 === 1;
        return (
          <g key={i}>
            <rect x={x} y={134} width={49.2} height={112} fill={shaded ? NAVY : WHITE} fillOpacity={shaded ? 0.14 : 0} stroke={NAVY} strokeWidth={1.6} />
            <text x={x + 24.6} y={152} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>{i + 1}</text>
          </g>
        );
      })}
      {/* Start target & Finish arrow */}
      <text x={54} y={124} fontSize={9.5} fontWeight={800} fill={NAVY}>START (0 ft)</text>
      <text x={546} y={124} textAnchor="end" fontSize={9.5} fontWeight={800} fill={NAVY}>FINISH (15 ft)</text>

      {mode === 'front' && (
        <g stroke={GOLD} strokeWidth={3} fill="none">
          <path d="M 38 190 Q 128 96 220 190 Q 320 96 440 190" />
          <polyline points="432,182 442,191 430,196" />
          <text x={140} y={108} fontSize={9.5} fontWeight={800} fill={NAVY}>Roll 1 (Chin Tucked)</text>
          <text x={330} y={108} fontSize={9.5} fontWeight={800} fill={NAVY}>Roll 2 (Straight Line)</text>
        </g>
      )}
      {mode === 'back' && (
        <g stroke={GOLD} strokeWidth={3} fill="none">
          <path d="M 556 190 Q 450 96 340 190 Q 230 96 120 190" strokeDasharray="6 3" />
          <polyline points="128,182 118,191 130,196" />
          <text x={300} y={108} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>
            Back Roll: Hands by Shoulders → Chin Tucked → Stay Inside 2 ft Width
          </text>
        </g>
      )}
      {mode === 'half' && (
        <g>
          {[0, 2, 4, 6, 8].map((i) => {
            const cx = 78 + i * 49.2;
            return (
              <g key={i}>
                <circle cx={cx} cy={190} r={14} fill={GOLD} fillOpacity={0.35} stroke={NAVY} strokeWidth={2} />
                <text x={cx} y={193.5} textAnchor="middle" fontSize={8.2} fontWeight={800} fill={NAVY}>180°</text>
              </g>
            );
          })}
          <text x={300} y={272} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>
            Jump feet together, turn 180° in air (alternate left &amp; right turns)
          </text>
        </g>
      )}
      {mode === 'full' && (
        <g>
          {[1, 3, 5, 7, 9].map((i) => {
            const cx = 78 + i * 49.2;
            return (
              <g key={i}>
                <circle cx={cx} cy={190} r={15} fill={NAVY} stroke={GOLD} strokeWidth={2.5} />
                <text x={cx} y={193.5} textAnchor="middle" fontSize={8.2} fontWeight={800} fill={GOLD}>360°</text>
              </g>
            );
          })}
          <text x={300} y={272} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>
            Jump feet together, complete full 360° turn, land inside white/shaded target
          </text>
        </g>
      )}
      {mode === 'intro' && (
        <g>
          <text x={300} y={276} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>
            Total Width: 2 ft (61 cm) · 3/4 in (2 cm) border lines · Alternate 3 in cross bands
          </text>
          <rect x={84} y={292} width={432} height={46} rx={8} fill={NAVY} fillOpacity={0.07} stroke={GOLD} strokeWidth={1.5} />
          <text x={300} y={311} textAnchor="middle" fontSize={9.6} fontWeight={800} fill={NAVY}>
            Boys: All 4 Stunts (Max 40) · Girls: Front, Back &amp; Half-Turns (Max 30)
          </text>
          <text x={300} y={327} textAnchor="middle" fontSize={8.8} fontWeight={700} fill={NAVY}>
            Note: 10 marks per stunt · Deduct 1–2 marks for touching lines or extra balance step
          </text>
        </g>
      )}
      <LabelBar labels={['Mat: 15 ft × 2 ft', '10 Equal Lanes', '10 Marks / Stunt', 'Start → Finish']} />
    </Box>
  );
};

function renderCoreDiagram(key: string, spec: SpreadDiagramSpec): React.ReactNode | null {
  switch (key) {
    case 'p1-intro':
      return (
        <Box title="SAI KHELO INDIA FITNESS TEST BATTERY" sub="Practical 1 · Both School Age Groups (BMI is common — write ONCE)">
          {/* Group A */}
          <rect x={36} y={92} width={250} height={198} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={2} />
          <rect x={36} y={92} width={250} height={32} rx={8} fill={GOLD} fillOpacity={0.28} />
          <text x={161} y={112} textAnchor="middle" fontSize={11} fontWeight={800} fill={NAVY}>GROUP A: CLASS 1–3 (5–8 YRS)</text>
          {['1. Body Mass Index (BMI) — kg/m²', '2. Flamingo Balance — falls / 60 s', '3. Plate Tapping — seconds'].map((t, i) => (
            <g key={i} transform={`translate(48, ${138 + i * 44})`}>
              <rect x={0} y={0} width={226} height={34} rx={6} fill={NAVY} fillOpacity={0.05} stroke={NAVY} strokeWidth={1.2} />
              <text x={12} y={21} fontSize={9.6} fontWeight={700} fill={NAVY}>{t}</text>
            </g>
          ))}
          {/* Group B */}
          <rect x={314} y={92} width={250} height={248} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={2} />
          <rect x={314} y={92} width={250} height={32} rx={8} fill={NAVY} />
          <text x={439} y={112} textAnchor="middle" fontSize={11} fontWeight={800} fill={GOLD}>GROUP B: CLASS 4–12 (9–18+ YRS)</text>
          {[
            '1. Body Mass Index (BMI) — kg/m²',
            '2. Partial Curl Up — repetitions',
            '3. Push Ups (Boys) — repetitions',
            '4. Modified Push Ups (Girls) — reps',
            '5. Sit and Reach — cm',
            '6. 50 m Dash — seconds',
            '7. 600 m Run & Walk — min & s'
          ].map((t, i) => (
            <text key={i} x={330} y={146 + i * 28} fontSize={9.6} fontWeight={700} fill={NAVY}>{t}</text>
          ))}
          {/* Common BMI link */}
          <rect x={36} y={302} width={250} height={38} rx={8} fill={NAVY} />
          <text x={161} y={325} textAnchor="middle" fontSize={9.8} fontWeight={800} fill={GOLD}>BMI = Common to Both Groups (1 Sheet)</text>
          <LabelBar labels={spec.labels} />
        </Box>
      );

    case 'p1-bmi':
      return (
        <Box title="BODY MASS INDEX (BMI) MEASUREMENT" sub="BMI = Weight (kg) ÷ [Height (m)]² · Both Age Groups (5–8 & 9–18+ yrs)">
          {/* Left: Stadiometer */}
          <rect x={36} y={88} width={256} height={252} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={1.8} />
          <text x={164} y={108} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>A. HEIGHT (STADIOMETER — cm)</text>
          <rect x={92} y={124} width={14} height={186} fill={GOLD} fillOpacity={0.35} stroke={NAVY} strokeWidth={2} />
          <line x1={92} y1={146} x2={156} y2={146} stroke={GOLD} strokeWidth={3} />
          {/* Standing figure */}
          <circle cx={136} cy={164} r={14} fill={WHITE} stroke={NAVY} strokeWidth={3} />
          <line x1={136} y1={178} x2={136} y2={242} stroke={NAVY} strokeWidth={10} strokeLinecap="round" />
          <line x1={136} y1={190} x2={122} y2={234} stroke={NAVY} strokeWidth={5} strokeLinecap="round" />
          <line x1={136} y1={190} x2={150} y2={234} stroke={NAVY} strokeWidth={5} strokeLinecap="round" />
          <line x1={131} y1={242} x2={130} y2={308} stroke={NAVY} strokeWidth={6} strokeLinecap="round" />
          <line x1={141} y1={242} x2={142} y2={308} stroke={NAVY} strokeWidth={6} strokeLinecap="round" />
          <line x1={74} y1={310} x2={220} y2={310} stroke={NAVY} strokeWidth={2.5} />
          <text x={164} y={149} fontSize={8.5} fontWeight={800} fill={NAVY}>Flat Headpiece</text>
          <text x={164} y={170} fontSize={8.2} fontWeight={700} fill={NAVY}>Eye Level Straight</text>
          <text x={164} y={298} fontSize={8.2} fontWeight={700} fill={NAVY}>Heels Touching Wall</text>
          <text x={164} y={329} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={GOLD}>Height (m) = Height (cm) ÷ 100</text>

          {/* Right: Weighing Scale */}
          <rect x={308} y={88} width={256} height={252} rx={10} fill={GOLD} fillOpacity={0.05} stroke={NAVY} strokeWidth={1.8} />
          <text x={436} y={108} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>B. WEIGHT (SCALE — kg)</text>
          <circle cx={436} cy={154} r={14} fill={WHITE} stroke={NAVY} strokeWidth={3} />
          <line x1={436} y1={168} x2={436} y2={232} stroke={NAVY} strokeWidth={10} strokeLinecap="round" />
          <line x1={436} y1={180} x2={420} y2={224} stroke={NAVY} strokeWidth={5} strokeLinecap="round" />
          <line x1={436} y1={180} x2={452} y2={224} stroke={NAVY} strokeWidth={5} strokeLinecap="round" />
          <line x1={429} y1={232} x2={426} y2={292} stroke={NAVY} strokeWidth={6} strokeLinecap="round" />
          <line x1={443} y1={232} x2={446} y2={292} stroke={NAVY} strokeWidth={6} strokeLinecap="round" />
          <rect x={392} y={292} width={88} height={18} rx={4} fill={NAVY} />
          <rect x={422} y={296} width={28} height={10} rx={2} fill={GOLD} />
          <text x={436} y={329} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={NAVY}>Stand Still Barefoot · Read to 0.1 kg</text>
          <LabelBar labels={['Stadiometer (cm)', 'Flat Headpiece', 'Weighing Scale (kg)', 'Unit: kg/m²']} />
        </Box>
      );

    case 'p1-flamingo':
      return (
        <Box title="FLAMINGO BALANCE TEST (AGE 5–8 YEARS)" sub="Static Balance · Count falls in 60 seconds · Stop if >15 falls in first 30 s">
          {/* Safety mat */}
          <rect x={140} y={296} width={320} height={18} rx={6} fill={NAVY} fillOpacity={0.12} stroke={NAVY} strokeWidth={1.6} />
          {/* Beam 50x3x4 cm */}
          <rect x={225} y={272} width={150} height={24} rx={4} fill={GOLD} stroke={NAVY} strokeWidth={2.4} />
          <text x={300} y={288} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>Beam: 50 × 3 × 4 cm</text>
          {/* Flamingo figure */}
          <g strokeLinecap="round" strokeLinejoin="round">
            <circle cx={300} cy={128} r={16} fill={WHITE} stroke={NAVY} strokeWidth={3.5} />
            <line x1={300} y1={144} x2={300} y2={204} stroke={NAVY} strokeWidth={11} />
            {/* Free arm out for balance */}
            <polyline points="300,156 244,162 204,156" fill="none" stroke={NAVY} strokeWidth={6} />
            {/* Supporting straight leg */}
            <line x1={296} y1={204} x2={296} y2={270} stroke={NAVY} strokeWidth={7.5} />
            {/* Bent free leg held by hand */}
            <polyline points="304,204 334,234 316,216" fill="none" stroke={NAVY} strokeWidth={7} />
            <polyline points="300,158 326,184 318,214" fill="none" stroke={NAVY} strokeWidth={6} />
            <circle cx={317} cy={215} r={4.5} fill={GOLD} stroke={NAVY} strokeWidth={1.5} />
          </g>
          {/* Callout labels */}
          <text x={112} y={160} fontSize={9.5} fontWeight={800} fill={NAVY}>Free Arm (Balance)</text>
          <text x={352} y={214} fontSize={9.5} fontWeight={800} fill={NAVY}>Hold Bent Foot Behind</text>
          <text x={352} y={230} fontSize={8.5} fontWeight={700} fill={NAVY}>(Same-Side Hand)</text>
          <text x={300} y={332} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>Soft Safety Mat · Barefoot Preferred</text>
          {/* Stopwatch */}
          <g transform="translate(490, 150)">
            <circle cx={0} cy={0} r={30} fill={WHITE} stroke={NAVY} strokeWidth={2.5} />
            <line x1={0} y1={0} x2={0} y2={-18} stroke={GOLD} strokeWidth={3} />
            <line x1={0} y1={0} x2={12} y2={6} stroke={NAVY} strokeWidth={2} />
            <text x={0} y={46} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>60 seconds</text>
          </g>
          <LabelBar labels={spec.labels} />
        </Box>
      );

    case 'p1-plate-tapping':
      return (
        <Box title="PLATE TAPPING TEST (AGE 5–8 YEARS)" sub="Top View · Discs 60 cm apart (80 cm centres) · 25 cycles = 50 taps · seconds">
          {/* Table */}
          <rect x={64} y={118} width={472} height={178} rx={12} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.8} />
          {/* Disc A */}
          <circle cx={154} cy={207} r={46} fill={GOLD} fillOpacity={0.45} stroke={NAVY} strokeWidth={2.5} />
          <text x={154} y={204} textAnchor="middle" fontSize={12} fontWeight={800} fill={NAVY}>DISC A</text>
          <text x={154} y={220} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Ø 20 cm</text>
          {/* Centre rectangle */}
          <rect x={262} y={154} width={76} height={106} rx={6} fill={NAVY} fillOpacity={0.14} stroke={NAVY} strokeWidth={2.2} />
          <text x={300} y={198} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>CENTRE</text>
          <text x={300} y={211} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>30 × 20 cm</text>
          <text x={300} y={226} textAnchor="middle" fontSize={8} fontWeight={700} fill={NAVY}>(Fixed Hand)</text>
          {/* Disc B */}
          <circle cx={446} cy={207} r={46} fill={GOLD} fillOpacity={0.45} stroke={NAVY} strokeWidth={2.5} />
          <text x={446} y={204} textAnchor="middle" fontSize={12} fontWeight={800} fill={NAVY}>DISC B</text>
          <text x={446} y={220} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Ø 20 cm</text>
          {/* Double-headed curved tap arrow */}
          <path d="M 154 152 Q 300 72 446 152" fill="none" stroke={GOLD} strokeWidth={3} />
          <polyline points="164,142 152,153 167,155" fill="none" stroke={GOLD} strokeWidth={2.5} />
          <polyline points="436,142 448,153 433,155" fill="none" stroke={GOLD} strokeWidth={2.5} />
          <text x={300} y={102} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>
            Preferred Hand Crosses Over: 25 Cycles = 50 Taps
          </text>
          {/* 60 cm dimension */}
          <line x1={200} y1={322} x2={400} y2={322} stroke={GOLD} strokeWidth={2.4} />
          <text x={300} y={316} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>60 cm apart (80 cm centres)</text>
          <text x={300} y={338} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>1 Cycle = Tap A + Tap B · Score = Total Time (seconds)</text>
          <LabelBar labels={spec.labels} />
        </Box>
      );

    case 'p1-partial-curl-up':
      return (
        <Box title="PARTIAL CURL UP TEST (AGE 9–18+ YEARS)" sub="Abdominal Strength & Endurance · 15 cm (6 in) strip · 30 seconds · repetitions">
          {[
            { lbl: '1. START POSITION (FLAT ON MAT)', y: 92, up: false },
            { lbl: '2. FINISH / UP POSITION (SLIDE 15 cm)', y: 222, up: true }
          ].map((row, i) => (
            <g key={i}>
              <rect x={44} y={row.y} width={512} height={116} rx={10} fill={row.up ? GOLD : WHITE} fillOpacity={row.up ? 0.08 : 1} stroke={NAVY} strokeWidth={1.8} />
              <text x={60} y={row.y + 20} fontSize={10} fontWeight={800} fill={NAVY}>{row.lbl}</text>
              <rect x={76} y={row.y + 92} width={448} height={10} rx={3} fill={NAVY} fillOpacity={0.16} stroke={NAVY} strokeWidth={1.4} />
              {/* Strips 1 & 2 */}
              <rect x={282} y={row.y + 84} width={6} height={18} fill={GOLD} stroke={NAVY} strokeWidth={1} />
              <rect x={338} y={row.y + 84} width={6} height={18} fill={GOLD} stroke={NAVY} strokeWidth={1} />
              <text x={313} y={row.y + 112} textAnchor="middle" fontSize={8.2} fontWeight={800} fill={NAVY}>15 cm (6 in)</text>
              {/* Figure */}
              <g strokeLinecap="round" strokeLinejoin="round">
                <circle cx={row.up ? 168 : 140} cy={row.up ? row.y + 52 : row.y + 76} r={12} fill={WHITE} stroke={NAVY} strokeWidth={3} />
                <line x1={row.up ? 182 : 156} y1={row.up ? row.y + 58 : row.y + 80} x2={274} y2={row.y + 82} stroke={NAVY} strokeWidth={10} />
                {/* Sliding arm */}
                <line x1={row.up ? 196 : 172} y1={row.up ? row.y + 66 : row.y + 82} x2={row.up ? 340 : 284} y2={row.y + 86} stroke={GOLD} strokeWidth={5.5} />
                {/* Bent knees 90 deg */}
                <polyline points={`274,${row.y + 82} 352,${row.y + 44} 404,${row.y + 88}`} fill="none" stroke={NAVY} strokeWidth={8} />
              </g>
              <text x={360} y={row.y + 42} fontSize={8.5} fontWeight={800} fill={NAVY}>Knees 90°</text>
              <text x={414} y={row.y + 86} fontSize={8.2} fontWeight={700} fill={NAVY}>Heels Flat</text>
            </g>
          ))}
          <LabelBar labels={spec.labels} />
        </Box>
      );

    case 'p1-push-ups-boys':
    case 'p1-modified-push-ups-girls': {
      const mod = key === 'p1-modified-push-ups-girls';
      return (
        <Box
          title={mod ? 'MODIFIED PUSH UPS — GIRLS (9–18+ YRS)' : 'STANDARD PUSH UPS — BOYS (9–18+ YRS)'}
          sub="Upper Body Strength & Endurance · 90° Elbow Bend · repetitions"
        >
          {[
            { lbl: '1. START / UP POSITION (ARMS STRAIGHT)', y: 92, down: false },
            { lbl: '2. DOWN POSITION (ELBOWS BENT 90°)', y: 222, down: true }
          ].map((row, i) => (
            <g key={i}>
              <rect x={44} y={row.y} width={512} height={116} rx={10} fill={row.down ? GOLD : WHITE} fillOpacity={row.down ? 0.08 : 1} stroke={NAVY} strokeWidth={1.8} />
              <text x={60} y={row.y + 20} fontSize={10} fontWeight={800} fill={NAVY}>{row.lbl}</text>
              <rect x={76} y={row.y + 92} width={448} height={10} rx={3} fill={NAVY} fillOpacity={0.16} stroke={NAVY} strokeWidth={1.4} />
              <g strokeLinecap="round" strokeLinejoin="round">
                <circle cx={162} cy={row.down ? row.y + 56 : row.y + 38} r={12} fill={WHITE} stroke={NAVY} strokeWidth={3} />
                {/* Straight body line */}
                <line
                  x1={176}
                  y1={row.down ? row.y + 62 : row.y + 44}
                  x2={mod ? 366 : 448}
                  y2={row.y + 88}
                  stroke={NAVY}
                  strokeWidth={10}
                />
                <line
                  x1={176}
                  y1={row.down ? row.y + 52 : row.y + 34}
                  x2={mod ? 366 : 448}
                  y2={row.y + 78}
                  stroke={GOLD}
                  strokeWidth={2}
                  strokeDasharray="5 3"
                />
                {/* Arms */}
                {row.down ? (
                  <polyline points={`188,${row.y + 64} 214,${row.y + 64} 198,${row.y + 90}`} fill="none" stroke={NAVY} strokeWidth={6} />
                ) : (
                  <line x1={188} y1={row.y + 48} x2={188} y2={row.y + 90} stroke={NAVY} strokeWidth={6} />
                )}
                {/* Modified lower legs lifted */}
                {mod && (
                  <line x1={366} y1={row.y + 88} x2={428} y2={row.y + 62} stroke={NAVY} strokeWidth={7} />
                )}
              </g>
              <text x={224} y={row.y + 76} fontSize={8.5} fontWeight={800} fill={NAVY}>{row.down ? '90° Elbow' : 'Arms Straight'}</text>
              <text x={310} y={row.y + 48} fontSize={8.5} fontWeight={800} fill={GOLD}>Straight Body Line</text>
              <text x={mod ? 380 : 458} y={row.y + 86} fontSize={8.2} fontWeight={700} fill={NAVY}>{mod ? 'Knees on Mat' : 'Toes on Mat'}</text>
            </g>
          ))}
          <LabelBar labels={spec.labels} />
        </Box>
      );
    }

    case 'p1-sit-and-reach':
      return (
        <Box title="SIT AND REACH TEST (AGE 9–18+ YEARS)" sub="Lower Back & Hamstring Flexibility · Hold 2 seconds · Measure in cm">
          {/* Floor */}
          <line x1={54} y1={292} x2={546} y2={292} stroke={NAVY} strokeWidth={2.5} />
          {/* Box */}
          <rect x={368} y={196} width={132} height={96} fill={GOLD} fillOpacity={0.22} stroke={NAVY} strokeWidth={2.5} />
          <rect x={306} y={184} width={194} height={14} rx={2} fill={NAVY} />
          <text x={403} y={194} textAnchor="middle" fontSize={8} fontWeight={800} fill={GOLD}>CM RULER SCALE (0 → 50 cm)</text>
          <text x={434} y={248} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>Sit &amp; Reach Box</text>
          {/* Seated figure */}
          <g strokeLinecap="round" strokeLinejoin="round">
            <circle cx={278} cy={146} r={14} fill={WHITE} stroke={NAVY} strokeWidth={3.5} />
            <path d="M 164 282 Q 212 204 266 156" fill="none" stroke={NAVY} strokeWidth={11} />
            {/* Straight legs */}
            <line x1={164} y1={282} x2={364} y2={282} stroke={NAVY} strokeWidth={8.5} />
            <line x1={364} y1={282} x2={364} y2={252} stroke={NAVY} strokeWidth={7} />
            {/* Overlapped reaching arms */}
            <line x1={250} y1={172} x2={412} y2={182} stroke={GOLD} strokeWidth={6} />
          </g>
          <text x={414} y={170} fontSize={9.2} fontWeight={800} fill={NAVY}>Overlapped Hands (Hold 2 s)</text>
          <text x={264} y={310} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>Knees Locked Straight &amp; Flat</text>
          <text x={358} y={244} textAnchor="end" fontSize={8.8} fontWeight={800} fill={NAVY}>Bare Feet Flat</text>
          <LabelBar labels={spec.labels} />
        </Box>
      );

    case 'p1-50m-dash':
      return (
        <Box title="50 m DASH — STANDING START (AGE 9–18+ YRS)" sub="Speed & Acceleration · Record time in seconds (lower is better)">
          {/* Track lane */}
          <rect x={44} y={174} width={386} height={82} fill={GOLD} fillOpacity={0.14} stroke={NAVY} strokeWidth={2.4} />
          <rect x={430} y={174} width={126} height={82} fill={NAVY} fillOpacity={0.07} stroke={NAVY} strokeWidth={2} strokeDasharray="6 4" />
          {/* Start & finish lines */}
          <line x1={88} y1={154} x2={88} y2={276} stroke={NAVY} strokeWidth={3.5} />
          <line x1={430} y1={154} x2={430} y2={276} stroke={GOLD} strokeWidth={4} />
          {/* Sprint arrow */}
          <line x1={116} y1={215} x2={404} y2={215} stroke={NAVY} strokeWidth={3} strokeDasharray="8 5" />
          <polyline points="394,207 408,215 394,223" fill="none" stroke={NAVY} strokeWidth={3} />
          <rect x={212} y={200} width={96} height={28} rx={6} fill={WHITE} stroke={NAVY} strokeWidth={1.8} />
          <text x={260} y={218} textAnchor="middle" fontSize={12} fontWeight={800} fill={NAVY}>50 METRES</text>
          <text x={88} y={142} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>START LINE (0 m)</text>
          <text x={88} y={294} textAnchor="middle" fontSize={8.8} fontWeight={700} fill={NAVY}>Standing Start Behind Line</text>
          <text x={430} y={142} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>FINISH LINE (50 m)</text>
          <text x={430} y={294} textAnchor="middle" fontSize={8.8} fontWeight={700} fill={NAVY}>Stop Clock at Torso Cross</text>
          <text x={493} y={212} textAnchor="middle" fontSize={9.2} fontWeight={800} fill={NAVY}>Stopping Zone</text>
          <text x={493} y={226} textAnchor="middle" fontSize={8.8} fontWeight={700} fill={NAVY}>(15–20 m)</text>
          <LabelBar labels={spec.labels} />
        </Box>
      );

    case 'p1-600m-run-walk':
    case 't-rockport':
    case 't-rj-6min-walk': {
      const cfg =
        key === 'p1-600m-run-walk'
          ? { t: '600 m RUN AND WALK COURSE', s: 'Cardiovascular Endurance · Total 600 m · min & seconds', mid: '600 m TOTAL', note: 'e.g., 3 laps × 200 m course · Walking allowed · Cool-down walk after' }
          : key === 't-rockport'
          ? { t: 'ROCKPORT 1-MILE (1.6 km) WALK TEST', s: 'VO₂ Max Estimation · Walk fast (no jogging) · Time + Heart Rate', mid: '1 MILE = 1.6 km (1609 m)', note: 'Record time (min) + immediate 15 s pulse × 4 at finish line' }
          : { t: 'SIX MINUTE WALK TEST (RIKLI & JONES)', s: 'Aerobic Endurance · 45.72 m (50 yd) rectangular course · metres', mid: '45.72 m PER LAP', note: '20 yd (18.29 m) × 5 yd (4.57 m) · Alternative: 2-Min Step Test' };
      return (
        <Box title={cfg.t} sub={cfg.s}>
          <rect x={92} y={114} width={416} height={192} rx={key === 't-rj-6min-walk' ? 14 : 96} fill={GOLD} fillOpacity={0.14} stroke={NAVY} strokeWidth={2.8} />
          <rect x={144} y={156} width={312} height={108} rx={key === 't-rj-6min-walk' ? 8 : 54} fill={WHITE} stroke={NAVY} strokeWidth={2} />
          {/* Start/Finish line */}
          <line x1={380} y1={264} x2={380} y2={306} stroke={GOLD} strokeWidth={5} />
          <text x={380} y={322} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>START / FINISH + STOPWATCH</text>
          {/* Direction arrows */}
          <polyline points="220,130 202,135 220,140" fill="none" stroke={NAVY} strokeWidth={2.6} />
          <polyline points="240,280 258,285 240,290" fill="none" stroke={NAVY} strokeWidth={2.6} />
          <text x={300} y={204} textAnchor="middle" fontSize={13} fontWeight={800} fill={NAVY}>{cfg.mid}</text>
          <text x={300} y={224} textAnchor="middle" fontSize={9.2} fontWeight={700} fill={NAVY}>Counter-Clockwise Direction (Marked With Cones)</text>
          <text x={300} y={342} textAnchor="middle" fontSize={9} fontWeight={800} fill={GOLD}>{cfg.note}</text>
          <LabelBar labels={spec.labels} />
        </Box>
      );
    }

    case 't-harvard':
      return (
        <Box title="HARVARD STEP TEST (AEROBIC RECOVERY)" sub="Step 5 min @ 30 steps/min (120 bpm) · Bench: 50.8 cm (M) / 40.6 cm (W)">
          {/* Bench */}
          <rect x={210} y={226} width={160} height={82} rx={4} fill={GOLD} fillOpacity={0.28} stroke={NAVY} strokeWidth={2.5} />
          <text x={290} y={264} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>STEP BENCH</text>
          <text x={290} y={280} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>20 in (50.8 cm) Men</text>
          <text x={290} y={294} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>16 in (40.6 cm) Women</text>
          <line x1={68} y1={308} x2={532} y2={308} stroke={NAVY} strokeWidth={2.4} />
          {/* Stepping cycle arrows */}
          <text x={132} y={142} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>1. UP (L) → 2. UP (R)</text>
          <text x={132} y={158} textAnchor="middle" fontSize={10} fontWeight={800} fill={GOLD}>3. DOWN (L) → 4. DOWN (R)</text>
          <path d="M 148 242 Q 178 182 224 218" fill="none" stroke={GOLD} strokeWidth={3} />
          {/* Formula box */}
          <rect x={402} y={114} width={150} height={176} rx={10} fill={NAVY} />
          <text x={477} y={138} textAnchor="middle" fontSize={10} fontWeight={800} fill={GOLD}>RECOVERY PULSE</text>
          <text x={477} y={160} textAnchor="middle" fontSize={9} fontWeight={700} fill={WHITE}>P1: 1.0 – 1.5 min</text>
          <text x={477} y={178} textAnchor="middle" fontSize={9} fontWeight={700} fill={WHITE}>P2: 2.0 – 2.5 min</text>
          <text x={477} y={196} textAnchor="middle" fontSize={9} fontWeight={700} fill={WHITE}>P3: 3.0 – 3.5 min</text>
          <line x1={418} y1={212} x2={536} y2={212} stroke={GOLD} strokeWidth={1.2} />
          <text x={477} y={232} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={GOLD}>Short Form:</text>
          <text x={477} y={248} textAnchor="middle" fontSize={8.2} fontWeight={700} fill={WHITE}>(100 × s) ÷ (5.5 × P1)</text>
          <text x={477} y={268} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={GOLD}>Long Form:</text>
          <text x={477} y={282} textAnchor="middle" fontSize={7.8} fontWeight={700} fill={WHITE}>(100 × s) ÷ 2(P1+P2+P3)</text>
          <LabelBar labels={spec.labels} />
        </Box>
      );

    case 't-bmr-harris':
    case 't-bmr-mifflin':
    case 't-bmr-compare': {
      const isH = key === 't-bmr-harris';
      const isM = key === 't-bmr-mifflin';
      return (
        <Box
          title={
            isH ? 'BMR — REVISED HARRIS-BENEDICT (1984)'
              : isM ? 'BMR — MIFFLIN-ST JEOR (1990)'
              : 'BMR EQUATIONS COMPARISON (kcal / day)'
          }
          sub="Class 12 Unit 6 · Units: Weight (kg), Height (cm), Age (years)"
        >
          {/* 3 input boxes */}
          {[['WEIGHT', 'kg'], ['HEIGHT', 'cm'], ['AGE', 'years'], ['GENDER', 'M / F']].map(([k, u], i) => (
            <g key={k} transform={`translate(${40 + i * 134}, 94)`}>
              <rect x={0} y={0} width={118} height={50} rx={8} fill={GOLD} fillOpacity={0.18} stroke={NAVY} strokeWidth={1.8} />
              <text x={59} y={22} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>{k}</text>
              <text x={59} y={38} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={NAVY}>({u})</text>
            </g>
          ))}
          {/* Formula blocks */}
          {isH && (
            <g>
              <rect x={44} y={172} width={512} height={66} rx={10} fill={NAVY} />
              <text x={300} y={196} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={GOLD}>MEN (REVISED HARRIS-BENEDICT)</text>
              <text x={300} y={219} textAnchor="middle" fontSize={12} fontWeight={800} fill={WHITE}>
                BMR = 88.362 + (13.397 × kg) + (4.799 × cm) − (5.677 × age)
              </text>
              <rect x={44} y={254} width={512} height={66} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={2.2} />
              <text x={300} y={278} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={GOLD}>WOMEN (REVISED HARRIS-BENEDICT)</text>
              <text x={300} y={301} textAnchor="middle" fontSize={12} fontWeight={800} fill={NAVY}>
                BMR = 447.593 + (9.247 × kg) + (3.098 × cm) − (4.330 × age)
              </text>
            </g>
          )}
          {isM && (
            <g>
              <rect x={44} y={172} width={512} height={66} rx={10} fill={NAVY} />
              <text x={300} y={196} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={GOLD}>MEN (MIFFLIN-ST JEOR)</text>
              <text x={300} y={219} textAnchor="middle" fontSize={13} fontWeight={800} fill={WHITE}>
                BMR = (10 × kg) + (6.25 × cm) − (5 × age) + 5
              </text>
              <rect x={44} y={254} width={512} height={66} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={2.2} />
              <text x={300} y={278} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={GOLD}>WOMEN (MIFFLIN-ST JEOR)</text>
              <text x={300} y={301} textAnchor="middle" fontSize={13} fontWeight={800} fill={NAVY}>
                BMR = (10 × kg) + (6.25 × cm) − (5 × age) − 161
              </text>
            </g>
          )}
          {!isH && !isM && (
            <g>
              <rect x={40} y={168} width={250} height={156} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={2} />
              <text x={165} y={192} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>Revised Harris-Benedict</text>
              <text x={165} y={216} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Men: 88.362 + 13.397W + 4.799H − 5.677A</text>
              <text x={165} y={238} textAnchor="middle" fontSize={8.8} fontWeight={700} fill={NAVY}>Women: 447.593 + 9.247W + 3.098H − 4.33A</text>
              <text x={165} y={276} textAnchor="middle" fontSize={9} fontWeight={800} fill={GOLD}>Year: 1984 (Roza &amp; Shizgal)</text>
              <text x={165} y={298} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={NAVY}>Result = ________ kcal/day</text>

              <rect x={310} y={168} width={250} height={156} rx={10} fill={GOLD} fillOpacity={0.12} stroke={NAVY} strokeWidth={2} />
              <text x={435} y={192} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>Mifflin-St Jeor</text>
              <text x={435} y={216} textAnchor="middle" fontSize={9.2} fontWeight={700} fill={NAVY}>Men: 10W + 6.25H − 5A + 5</text>
              <text x={435} y={238} textAnchor="middle" fontSize={9.2} fontWeight={700} fill={NAVY}>Women: 10W + 6.25H − 5A − 161</text>
              <text x={435} y={276} textAnchor="middle" fontSize={9} fontWeight={800} fill={GOLD}>Year: 1990 (Modern Standard)</text>
              <text x={435} y={298} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={NAVY}>Result = ________ kcal/day</text>
            </g>
          )}
          <LabelBar labels={spec.labels} />
        </Box>
      );
    }

    case 't-rj-intro':
      return (
        <Box title="RIKLI & JONES SENIOR CITIZEN FITNESS TEST" sub="Age 60–94 Years · 6 Functional Fitness Tests (Theory & Viva Extra)">
          {[
            ['1. Chair Stand', 'Lower body strength', 'reps in 30 s'],
            ['2. Arm Curl', 'Upper body strength', 'reps in 30 s (8/5 lb)'],
            ['3. Chair Sit & Reach', 'Lower body flexibility', 'cm (+ / −)'],
            ['4. Back Scratch', 'Upper body flexibility', 'cm (+ / −)'],
            ['5. 8-Foot Up & Go', 'Agility & balance', 'seconds (2.44 m)'],
            ['6. 6-Minute Walk', 'Aerobic endurance', 'metres (or 2-min step)']
          ].map(([name, comp, unit], i) => {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const x = 36 + col * 270;
            const y = 94 + row * 80;
            return (
              <g key={i}>
                <rect x={x} y={y} width={258} height={66} rx={10} fill={i % 2 === 0 ? WHITE : GOLD} fillOpacity={i % 2 === 0 ? 1 : 0.1} stroke={NAVY} strokeWidth={1.8} />
                <text x={x + 14} y={y + 24} fontSize={12} fontWeight={800} fill={NAVY}>{name}</text>
                <text x={x + 14} y={y + 42} fontSize={9.6} fontWeight={700} fill={NAVY} fillOpacity={0.8}>{comp}</text>
                <text x={x + 244} y={y + 56} textAnchor="end" fontSize={8.8} fontWeight={800} fill={GOLD}>{unit}</text>
              </g>
            );
          })}
          <LabelBar labels={spec.labels} />
        </Box>
      );

    case 't-rj-chair-stand':
    case 't-rj-arm-curl':
    case 't-rj-chair-sit-reach':
    case 't-rj-back-scratch':
    case 't-rj-8ft-up-go': {
      const info: Record<string, { t: string; s: string; left: string; right: string; note: string }> = {
        't-rj-chair-stand': {
          t: 'CHAIR STAND TEST (30 SECONDS)',
          s: 'Lower Body Strength · Chair 44 cm (17 in) high · Arms crossed on chest',
          left: 'START: Seated (Feet Flat)',
          right: 'FINISH: Full Stand Up',
          note: 'Count total full stands in 30 seconds (unit: repetitions)'
        },
        't-rj-arm-curl': {
          t: 'ARM CURL TEST (30 SECONDS)',
          s: 'Upper Body Strength · Men: 8 lb (3.6 kg) · Women: 5 lb (2.3 kg)',
          left: 'START: Arm Hanging Straight',
          right: 'FINISH: Full Flex to Shoulder',
          note: 'Keep upper arm steady beside ribs · Count curls in 30 seconds'
        },
        't-rj-chair-sit-reach': {
          t: 'CHAIR SIT AND REACH TEST',
          s: 'Lower Body Flexibility · 1 leg bent, 1 leg extended straight (heel down)',
          left: 'GAP (− cm): Short of Toes',
          right: 'OVERLAP (+ cm): Past Toes',
          note: 'Touching toes = 0 cm · Hold 2 seconds · Measure in cm'
        },
        't-rj-back-scratch': {
          t: 'BACK SCRATCH TEST',
          s: 'Upper Body (Shoulder) Flexibility · Standing upright',
          left: '1 Hand Over Shoulder',
          right: '1 Hand Up From Waist',
          note: 'Gap = − cm · Touch = 0 cm · Overlap = + cm'
        },
        't-rj-8ft-up-go': {
          t: 'EIGHT FOOT UP AND GO TEST',
          s: 'Agility & Dynamic Balance · Chair to Cone = 8 ft (2.44 m)',
          left: 'CHAIR (44 cm) — START',
          right: 'CONE AT 2.44 m (8 ft)',
          note: 'Stand → Walk briskly around cone → Sit back down · Time (seconds)'
        }
      };
      const d = info[key];
      return (
        <Box title={d.t} sub={d.s}>
          <rect x={44} y={96} width={230} height={206} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={2} />
          <text x={159} y={120} textAnchor="middle" fontSize={10.2} fontWeight={800} fill={NAVY}>{d.left}</text>
          <rect x={326} y={96} width={230} height={206} rx={10} fill={GOLD} fillOpacity={0.1} stroke={GOLD} strokeWidth={2} />
          <text x={441} y={120} textAnchor="middle" fontSize={10.2} fontWeight={800} fill={NAVY}>{d.right}</text>
          {/* Chair / cone / figure graphic */}
          {key === 't-rj-8ft-up-go' ? (
            <g>
              <rect x={120} y={178} width={78} height={82} rx={6} fill={NAVY} fillOpacity={0.12} stroke={NAVY} strokeWidth={2.4} />
              <line x1={120} y1={142} x2={120} y2={260} stroke={NAVY} strokeWidth={4} />
              <polygon points="441,164 410,260 472,260" fill={GOLD} stroke={NAVY} strokeWidth={2.4} />
              <line x1={210} y1={214} x2={394} y2={214} stroke={NAVY} strokeWidth={2.8} strokeDasharray="6 4" />
              <rect x={256} y={198} width={88} height={26} rx={6} fill={WHITE} stroke={GOLD} strokeWidth={1.6} />
              <text x={300} y={215} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>2.44 m (8 ft)</text>
            </g>
          ) : (
            <g strokeLinecap="round" strokeLinejoin="round">
              {/* Left figure */}
              <circle cx={159} cy={156} r={13} fill={WHITE} stroke={NAVY} strokeWidth={3} />
              <line x1={159} y1={169} x2={159} y2={224} stroke={NAVY} strokeWidth={9} />
              <polyline points="159,224 196,224 196,274" fill="none" stroke={NAVY} strokeWidth={7} />
              <line x1={159} y1={182} x2={182} y2={212} stroke={GOLD} strokeWidth={5.5} />
              <line x1={118} y1={276} x2={214} y2={276} stroke={NAVY} strokeWidth={2} />
              {/* Arrow */}
              <line x1={282} y1={200} x2={318} y2={200} stroke={GOLD} strokeWidth={3.5} />
              <polyline points="309,192 319,200 309,208" fill="none" stroke={GOLD} strokeWidth={3} />
              {/* Right figure */}
              <circle cx={441} cy={146} r={13} fill={WHITE} stroke={NAVY} strokeWidth={3} />
              <line x1={441} y1={159} x2={441} y2={214} stroke={NAVY} strokeWidth={9} />
              <line x1={441} y1={214} x2={441} y2={274} stroke={NAVY} strokeWidth={7.5} />
              <polyline points="441,174 470,188 456,160" fill="none" stroke={GOLD} strokeWidth={5.5} />
              <line x1={400} y1={276} x2={494} y2={276} stroke={NAVY} strokeWidth={2} />
            </g>
          )}
          <rect x={44} y={314} width={512} height={30} rx={6} fill={NAVY} />
          <text x={300} y={333} textAnchor="middle" fontSize={9.6} fontWeight={800} fill={GOLD}>{d.note}</text>
          <LabelBar labels={spec.labels} />
        </Box>
      );
    }

    case 't-jm-intro': return <JmMatGrid mode="intro" />;
    case 't-jm-front-roll': return <JmMatGrid mode="front" />;
    case 't-jm-back-roll': return <JmMatGrid mode="back" />;
    case 't-jm-half-turns': return <JmMatGrid mode="half" />;
    case 't-jm-full-turns': return <JmMatGrid mode="full" />;
    default:
      return null;
  }
}

export interface RecordFileDiagramProps {
  diagram: SpreadDiagramSpec;
  className?: string;
}

export const RecordFileDiagram: React.FC<RecordFileDiagramProps> = ({ diagram, className = '' }) => {
  const key = diagram.diagramKey;
  const content =
    renderCoreDiagram(key, diagram) ??
    renderYogaDiagram(key, diagram) ??
    renderSportDiagram(key, diagram);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 600 420"
      role="img"
      aria-label={diagram.alt}
      data-diagram-key={key}
      fontFamily="Poppins, Arial, Helvetica, sans-serif"
      className={`w-full h-auto block bg-white font-sans ${className}`}
    >
      <rect x={0} y={0} width={600} height={420} fill={WHITE} />
      {content}
    </svg>
  );
};
