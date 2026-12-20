import React from 'react';
import type { SpreadDiagramSpec } from './recordFileTypes.ts';
import { ALL_GAME_SPECS, GAME_SPECS_BY_SLUG, type GameSpec } from './recordFileGamesData.ts';

const NAVY = '#0D2B52';
const GOLD = '#D4A017';
const WHITE = '#FFFFFF';

const SUFFIXES = [
  'intro', 'court', 'equipment', 'rules',
  'skill-1', 'skill-2', 'skill-3', 'skill-4',
  'terms', 'players', 'viva'
] as const;

export const SPORT_DIAGRAM_KEYS = new Set<string>(
  ALL_GAME_SPECS.flatMap((g) => SUFFIXES.map((sf) => `sport-${g.slug}-${sf}`))
);

const clip = (text: string, max: number) => (text.length > max ? text.slice(0, max - 1) + '…' : text);

const DimH: React.FC<{ x1: number; x2: number; y: number; label: string }> = ({ x1, x2, y, label }) => {
  const mid = (x1 + x2) / 2;
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={GOLD} strokeWidth={1.8} />
      <polyline points={`${x1 + 6},${y - 4} ${x1},${y} ${x1 + 6},${y + 4}`} fill="none" stroke={GOLD} strokeWidth={1.8} />
      <polyline points={`${x2 - 6},${y - 4} ${x2},${y} ${x2 - 6},${y + 4}`} fill="none" stroke={GOLD} strokeWidth={1.8} />
      <rect x={mid - Math.max(38, label.length * 3.5)} y={y - 9} width={Math.max(76, label.length * 7)} height={17} rx={4} fill={WHITE} stroke={GOLD} strokeWidth={1} />
      <text x={mid} y={y + 3} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>{label}</text>
    </g>
  );
};

const DimV: React.FC<{ x: number; y1: number; y2: number; label: string }> = ({ x, y1, y2, label }) => {
  const mid = (y1 + y2) / 2;
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={GOLD} strokeWidth={1.8} />
      <polyline points={`${x - 4},${y1 + 6} ${x},${y1} ${x + 4},${y1 + 6}`} fill="none" stroke={GOLD} strokeWidth={1.8} />
      <polyline points={`${x - 4},${y2 - 6} ${x},${y2} ${x + 4},${y2 - 6}`} fill="none" stroke={GOLD} strokeWidth={1.8} />
      <g transform={`translate(${x}, ${mid}) rotate(-90)`}>
        <rect x={-36} y={-9} width={72} height={17} rx={4} fill={WHITE} stroke={GOLD} strokeWidth={1} />
        <text x={0} y={3} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>{label}</text>
      </g>
    </g>
  );
};

const Frame: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
  <g>
    <rect x={16} y={16} width={568} height={388} rx={14} fill={WHITE} stroke={NAVY} strokeWidth={2.5} />
    <rect x={32} y={28} width={536} height={subtitle ? 44 : 36} rx={8} fill={NAVY} />
    <text x={300} y={subtitle ? 47 : 51} textAnchor="middle" fontSize={13.5} fontWeight={800} fill={WHITE}>
      {clip(title, 60)}
    </text>
    {subtitle && (
      <text x={300} y={63} textAnchor="middle" fontSize={9.8} fontWeight={700} fill={GOLD}>
        {clip(subtitle, 74)}
      </text>
    )}
    {children}
  </g>
);

function renderCourt(g: GameSpec): React.ReactNode {
  const s = g.slug;
  return (
    <Frame title={`${g.name.toUpperCase()} — ${g.surfaceLabel.toUpperCase()} DIAGRAM`} subtitle={g.dimensionsSummary}>
      {s === 'basketball' && (
        <g>
          <rect x={80} y={108} width={440} height={236} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.5} />
          <line x1={300} y1={108} x2={300} y2={344} stroke={NAVY} strokeWidth={2} />
          <circle cx={300} cy={226} r={28} fill={GOLD} fillOpacity={0.14} stroke={NAVY} strokeWidth={2} />
          {/* Left key + 3pt */}
          <rect x={80} y={187} width={91} height={78} fill={NAVY} fillOpacity={0.1} stroke={NAVY} strokeWidth={2} />
          <circle cx={171} cy={226} r={28} fill="none" stroke={NAVY} strokeWidth={1.8} />
          <path d="M 80 124 L 128 124 A 104 104 0 0 1 128 328 L 80 328" fill="none" stroke={NAVY} strokeWidth={2} />
          <circle cx={104} cy={226} r={6} fill={GOLD} stroke={NAVY} strokeWidth={1.8} />
          {/* Right key + 3pt */}
          <rect x={429} y={187} width={91} height={78} fill={NAVY} fillOpacity={0.1} stroke={NAVY} strokeWidth={2} />
          <circle cx={429} cy={226} r={28} fill="none" stroke={NAVY} strokeWidth={1.8} />
          <path d="M 520 124 L 472 124 A 104 104 0 0 0 472 328 L 520 328" fill="none" stroke={NAVY} strokeWidth={2} />
          <circle cx={496} cy={226} r={6} fill={GOLD} stroke={NAVY} strokeWidth={1.8} />
          <text x={300} y={266} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>r = 1.80 m</text>
          <text x={125} y={230} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={NAVY}>Key 5.8×4.9 m</text>
          <text x={475} y={230} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={NAVY}>Ring 3.05 m</text>
          <text x={225} y={142} fontSize={8.5} fontWeight={700} fill={NAVY}>3-Pt Arc 6.75 m</text>
          <DimH x1={80} x2={520} y={368} label="Length: 28 m (Line width 5 cm)" />
          <DimV x={54} y1={108} y2={344} label="Width: 15 m" />
        </g>
      )}
      {s === 'football' && (
        <g>
          <rect x={80} y={102} width={440} height={248} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.5} />
          <line x1={300} y1={102} x2={300} y2={350} stroke={NAVY} strokeWidth={2} />
          <circle cx={300} cy={226} r={34} fill="none" stroke={NAVY} strokeWidth={2} />
          <circle cx={300} cy={226} r={3.5} fill={GOLD} />
          {/* Left penalty & goal area */}
          <rect x={80} y={154} width={69} height={144} fill={NAVY} fillOpacity={0.07} stroke={NAVY} strokeWidth={2} />
          <rect x={80} y={193} width={24} height={66} fill="none" stroke={NAVY} strokeWidth={1.8} />
          <circle cx={126} cy={226} r={3} fill={GOLD} />
          <path d="M 149 200 A 30 30 0 0 1 149 252" fill="none" stroke={NAVY} strokeWidth={1.8} />
          <rect x={72} y={208} width={8} height={36} fill={GOLD} fillOpacity={0.5} stroke={NAVY} strokeWidth={1.8} />
          {/* Right penalty & goal area */}
          <rect x={451} y={154} width={69} height={144} fill={NAVY} fillOpacity={0.07} stroke={NAVY} strokeWidth={2} />
          <rect x={496} y={193} width={24} height={66} fill="none" stroke={NAVY} strokeWidth={1.8} />
          <circle cx={474} cy={226} r={3} fill={GOLD} />
          <path d="M 451 200 A 30 30 0 0 0 451 252" fill="none" stroke={NAVY} strokeWidth={1.8} />
          <rect x={520} y={208} width={8} height={36} fill={GOLD} fillOpacity={0.5} stroke={NAVY} strokeWidth={1.8} />
          <text x={300} y={272} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={NAVY}>Centre Circle r = 9.15 m</text>
          <text x={115} y={148} textAnchor="middle" fontSize={8.2} fontWeight={700} fill={NAVY}>Penalty 40.32×16.5 m</text>
          <text x={132} y={244} fontSize={8} fontWeight={700} fill={NAVY}>11 m</text>
          <text x={485} y={148} textAnchor="middle" fontSize={8.2} fontWeight={700} fill={NAVY}>Goal 7.32×2.44 m</text>
          <text x={300} y={120} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={NAVY}>Corner Arc r = 1 m · Goal Area 5.5 m</text>
          <DimH x1={80} x2={520} y={372} label="Length: 105 m (90–120 m)" />
          <DimV x={54} y1={102} y2={350} label="Width: 68 m" />
        </g>
      )}
      {s === 'volleyball' && (
        <g>
          <rect x={68} y={96} width={464} height={248} fill="none" stroke={GOLD} strokeWidth={1.4} strokeDasharray="5 4" />
          <rect x={96} y={122} width={408} height={196} fill={GOLD} fillOpacity={0.08} stroke={NAVY} strokeWidth={2.5} />
          <line x1={300} y1={110} x2={300} y2={330} stroke={NAVY} strokeWidth={4} />
          <circle cx={300} cy={110} r={5} fill={GOLD} stroke={NAVY} strokeWidth={1.5} />
          <circle cx={300} cy={330} r={5} fill={GOLD} stroke={NAVY} strokeWidth={1.5} />
          <line x1={232} y1={122} x2={232} y2={318} stroke={NAVY} strokeWidth={2} />
          <line x1={368} y1={122} x2={368} y2={318} stroke={NAVY} strokeWidth={2} />
          <text x={164} y={224} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>Back Zone (6 m)</text>
          <text x={266} y={224} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>Front</text>
          <text x={266} y={236} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>3 m</text>
          <text x={334} y={224} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>Front</text>
          <text x={334} y={236} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>3 m</text>
          <text x={436} y={224} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>Back Zone (6 m)</text>
          <text x={300} y={102} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>Net: Men 2.43 m · Women 2.24 m · Antenna 1.80 m</text>
          <text x={164} y={114} textAnchor="middle" fontSize={8.2} fontWeight={700} fill={NAVY}>Free Zone (min 3 m)</text>
          <DimH x1={96} x2={504} y={368} label="Length: 18 m (Two 9 m × 9 m halves)" />
          <DimV x={50} y1={122} y2={318} label="Width: 9 m" />
        </g>
      )}
      {s === 'badminton' && (
        <g>
          <rect x={84} y={114} width={432} height={198} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.5} />
          {/* Singles side lines */}
          <line x1={84} y1={130} x2={516} y2={130} stroke={NAVY} strokeWidth={1.6} />
          <line x1={84} y1={296} x2={516} y2={296} stroke={NAVY} strokeWidth={1.6} />
          {/* Doubles back service lines */}
          <line x1={108} y1={114} x2={108} y2={312} stroke={NAVY} strokeWidth={1.6} />
          <line x1={492} y1={114} x2={492} y2={312} stroke={NAVY} strokeWidth={1.6} />
          {/* Short service lines */}
          <line x1={236} y1={114} x2={236} y2={312} stroke={NAVY} strokeWidth={2} />
          <line x1={364} y1={114} x2={364} y2={312} stroke={NAVY} strokeWidth={2} />
          {/* Centre lines */}
          <line x1={84} y1={213} x2={236} y2={213} stroke={NAVY} strokeWidth={1.6} />
          <line x1={364} y1={213} x2={516} y2={213} stroke={NAVY} strokeWidth={1.6} />
          {/* Net */}
          <line x1={300} y1={106} x2={300} y2={320} stroke={GOLD} strokeWidth={4} />
          <text x={172} y={176} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Left Service Court</text>
          <text x={172} y={258} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Right Service Court</text>
          <text x={268} y={216} textAnchor="middle" fontSize={8.2} fontWeight={800} fill={NAVY}>1.98 m</text>
          <text x={332} y={216} textAnchor="middle" fontSize={8.2} fontWeight={800} fill={NAVY}>1.98 m</text>
          <text x={428} y={176} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Right Service Court</text>
          <text x={428} y={258} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Left Service Court</text>
          <text x={300} y={100} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>Net: 1.55 m Posts / 1.524 m Centre · Side Alley 46 cm</text>
          <text x={300} y={334} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={NAVY}>Doubles Long Service: 76 cm from back · Singles Width: 5.18 m</text>
          <DimH x1={84} x2={516} y={368} label="Length: 13.40 m (Line width 4 cm)" />
          <DimV x={54} y1={114} y2={312} label="6.10 m (D)" />
        </g>
      )}
      {s === 'cricket' && (
        <g>
          {/* Oval ground */}
          <ellipse cx={300} cy={222} rx={220} ry={124} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.5} />
          {/* 30-yard circle */}
          <ellipse cx={300} cy={222} rx={118} ry={70} fill="none" stroke={NAVY} strokeWidth={1.8} strokeDasharray="5 4" />
          {/* Pitch */}
          <rect x={236} y={208} width={128} height={28} fill={GOLD} fillOpacity={0.3} stroke={NAVY} strokeWidth={2.2} />
          <line x1={250} y1={204} x2={250} y2={240} stroke={NAVY} strokeWidth={1.8} />
          <line x1={350} y1={204} x2={350} y2={240} stroke={NAVY} strokeWidth={1.8} />
          <circle cx={243} cy={222} r={2.5} fill={NAVY} />
          <circle cx={357} cy={222} r={2.5} fill={NAVY} />
          <text x={300} y={225} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={NAVY}>Pitch: 20.12 m × 3.05 m</text>
          <text x={300} y={142} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>30-Yard Circle (r = 27.43 m Men / 23 m Women)</text>
          <text x={300} y={310} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Popping Crease: 1.22 m · Bowling Crease: 2.64 m · Stumps: 71.1 cm</text>
          <text x={450} y={190} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={NAVY}>Boundary</text>
          <text x={450} y={202} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={NAVY}>65–75 m</text>
          <DimH x1={80} x2={520} y={370} label="Boundary Radius: 59.43–82.29 m (Typical 65–75 m)" />
        </g>
      )}
      {s === 'kho-kho' && (
        <g>
          <rect x={80} y={114} width={440} height={212} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.5} />
          {/* Free zones 1.5 m */}
          <rect x={80} y={114} width={28} height={212} fill={NAVY} fillOpacity={0.08} stroke={NAVY} strokeWidth={1.6} />
          <rect x={492} y={114} width={28} height={212} fill={NAVY} fillOpacity={0.08} stroke={NAVY} strokeWidth={1.6} />
          {/* Central lane */}
          <rect x={108} y={211} width={384} height={18} fill={GOLD} fillOpacity={0.28} stroke={NAVY} strokeWidth={1.6} />
          {/* 2 Posts */}
          <circle cx={108} cy={220} r={6} fill={NAVY} />
          <circle cx={492} cy={220} r={6} fill={NAVY} />
          {/* 8 Cross lanes & squares */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const x = 148 + i * 42;
            return (
              <g key={i}>
                <line x1={x} y1={114} x2={x} y2={326} stroke={NAVY} strokeWidth={1.2} strokeOpacity={0.65} />
                <rect x={x - 6} y={211} width={12} height={18} fill={WHITE} stroke={NAVY} strokeWidth={1.8} />
                <text x={x} y={i % 2 === 0 ? 204 : 242} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={GOLD}>
                  {i % 2 === 0 ? '▲' : '▼'}
                </text>
              </g>
            );
          })}
          <text x={300} y={102} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={NAVY}>
            Post-to-Post: 24 m · 8 Squares (30 × 35 cm) · Posts: 1.20–1.25 m high
          </text>
          <text x={94} y={160} textAnchor="middle" fontSize={7.8} fontWeight={700} fill={NAVY} transform="rotate(-90 94 160)">Free 1.5 m</text>
          <text x={506} y={160} textAnchor="middle" fontSize={7.8} fontWeight={700} fill={NAVY} transform="rotate(-90 506 160)">Free 1.5 m</text>
          <DimH x1={80} x2={520} y={366} label="Total Length: 27 m (1.5 m + 24 m + 1.5 m)" />
          <DimV x={54} y1={114} y2={326} label="Width: 16 m" />
        </g>
      )}
      {s === 'kabaddi' && (
        <g>
          <rect x={92} y={108} width={416} height={224} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.5} />
          {/* Lobbies 1 m */}
          <rect x={92} y={108} width={416} height={26} fill={NAVY} fillOpacity={0.1} stroke={NAVY} strokeWidth={1.6} />
          <rect x={92} y={306} width={416} height={26} fill={NAVY} fillOpacity={0.1} stroke={NAVY} strokeWidth={1.6} />
          {/* Mid line */}
          <line x1={300} y1={108} x2={300} y2={332} stroke={NAVY} strokeWidth={3} />
          {/* Baulk lines */}
          <line x1={182} y1={134} x2={182} y2={306} stroke={NAVY} strokeWidth={2} />
          <line x1={418} y1={134} x2={418} y2={306} stroke={NAVY} strokeWidth={2} />
          {/* Bonus lines */}
          <line x1={146} y1={134} x2={146} y2={306} stroke={GOLD} strokeWidth={2.2} strokeDasharray="5 3" />
          <line x1={454} y1={134} x2={454} y2={306} stroke={GOLD} strokeWidth={2.2} strokeDasharray="5 3" />
          {/* Sitting blocks */}
          <rect x={54} y={136} width={22} height={168} fill={GOLD} fillOpacity={0.18} stroke={NAVY} strokeWidth={1.4} />
          <rect x={524} y={136} width={22} height={168} fill={GOLD} fillOpacity={0.18} stroke={NAVY} strokeWidth={1.4} />
          <text x={300} y={125} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={NAVY}>Lobby (1 m) — active only after touch/struggle</text>
          <text x={300} y={323} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={NAVY}>Lobby (1 m)</text>
          <text x={241} y={224} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>3.75 m (M) / 3 m (W)</text>
          <text x={359} y={224} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>3.75 m (M) / 3 m (W)</text>
          <text x={182} y={298} textAnchor="middle" fontSize={7.8} fontWeight={800} fill={NAVY}>Baulk</text>
          <text x={146} y={286} textAnchor="middle" fontSize={7.8} fontWeight={800} fill={NAVY}>Bonus</text>
          <text x={164} y={224} textAnchor="middle" fontSize={8} fontWeight={800} fill={NAVY}>1 m</text>
          <text x={436} y={224} textAnchor="middle" fontSize={8} fontWeight={800} fill={NAVY}>1 m</text>
          <text x={65} y={222} textAnchor="middle" fontSize={7.5} fontWeight={700} fill={NAVY} transform="rotate(-90 65 222)">Sitting Block</text>
          <text x={535} y={222} textAnchor="middle" fontSize={7.5} fontWeight={700} fill={NAVY} transform="rotate(-90 535 222)">Sitting Block</text>
          <DimH x1={92} x2={508} y={368} label="Men: 13 m × 10 m · Women: 12 m × 8 m" />
        </g>
      )}
      {s === 'athletics' && (
        <g>
          {/* Outer & inner 400 m oval */}
          <rect x={80} y={102} width={440} height={224} rx={112} fill={GOLD} fillOpacity={0.14} stroke={NAVY} strokeWidth={2.5} />
          <rect x={100} y={122} width={400} height={184} rx={92} fill="none" stroke={NAVY} strokeWidth={1} strokeOpacity={0.5} />
          <rect x={118} y={140} width={364} height={148} rx={74} fill={WHITE} stroke={NAVY} strokeWidth={2.2} />
          {/* Straight length indicator */}
          <line x1={192} y1={140} x2={192} y2={288} stroke={GOLD} strokeWidth={1.6} strokeDasharray="4 3" />
          <line x1={408} y1={140} x2={408} y2={288} stroke={GOLD} strokeWidth={1.6} strokeDasharray="4 3" />
          <DimH x1={192} x2={408} y={214} label="Straight: 84.39 m" />
          <text x={148} y={214} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>r = 36.50 m</text>
          <text x={452} y={214} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>r = 36.50 m</text>
          <line x1={408} y1={288} x2={408} y2={326} stroke={NAVY} strokeWidth={3} />
          <text x={408} y={339} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>Finish Line</text>
          <text x={300} y={168} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>8 Lanes × 1.22 m wide (Total 400 m Oval)</text>
          <text x={300} y={252} textAnchor="middle" fontSize={8.2} fontWeight={700} fill={NAVY}>Not compulsory in standard file — only for Athletics choice</text>
          <DimH x1={80} x2={520} y={370} label="2 × 84.39 m straights + 2 × 115.61 m curves = 400 m" />
        </g>
      )}
      {s === 'table-tennis' && (
        <g>
          {/* Top view table */}
          <rect x={100} y={102} width={400} height={198} fill={NAVY} fillOpacity={0.1} stroke={NAVY} strokeWidth={3} />
          <rect x={106} y={108} width={388} height={186} fill="none" stroke={WHITE} strokeWidth={2} />
          <line x1={100} y1={201} x2={500} y2={201} stroke={NAVY} strokeWidth={1.5} strokeDasharray="4 2" />
          <line x1={300} y1={88} x2={300} y2={314} stroke={GOLD} strokeWidth={4} />
          <text x={200} y={160} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>Left Half-Court</text>
          <text x={200} y={248} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>Right Half-Court</text>
          <text x={400} y={160} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>Right Half-Court</text>
          <text x={400} y={248} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>Left Half-Court</text>
          <text x={300} y={330} textAnchor="middle" fontSize={9} fontWeight={800} fill={NAVY}>
            Net Height: 15.25 cm (Overhang 15.25 cm) · Table Height: 76 cm · Ball: Ø 40 mm (2.7 g)
          </text>
          <DimH x1={100} x2={500} y={368} label="Table Length: 2.74 m (274 cm)" />
          <DimV x={62} y1={102} y2={300} label="1.525 m" />
        </g>
      )}
      {s === 'handball' && (
        <g>
          <rect x={80} y={114} width={440} height={220} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.5} />
          <line x1={300} y1={114} x2={300} y2={334} stroke={NAVY} strokeWidth={2} />
          {/* Left 6m & 9m D */}
          <path d="M 80 158 L 106 158 A 66 66 0 0 1 106 290 L 80 290" fill={NAVY} fillOpacity={0.12} stroke={NAVY} strokeWidth={2.2} />
          <path d="M 80 130 L 106 130 A 94 94 0 0 1 106 318 L 80 318" fill="none" stroke={NAVY} strokeWidth={1.8} strokeDasharray="6 4" />
          <line x1={154} y1={216} x2={154} y2={232} stroke={GOLD} strokeWidth={3} />
          <rect x={72} y={208} width={8} height={32} fill={GOLD} stroke={NAVY} strokeWidth={1.6} />
          {/* Right 6m & 9m D */}
          <path d="M 520 158 L 494 158 A 66 66 0 0 0 494 290 L 520 290" fill={NAVY} fillOpacity={0.12} stroke={NAVY} strokeWidth={2.2} />
          <path d="M 520 130 L 494 130 A 94 94 0 0 0 494 318 L 520 318" fill="none" stroke={NAVY} strokeWidth={1.8} strokeDasharray="6 4" />
          <line x1={446} y1={216} x2={446} y2={232} stroke={GOLD} strokeWidth={3} />
          <rect x={520} y={208} width={8} height={32} fill={GOLD} stroke={NAVY} strokeWidth={1.6} />
          <text x={118} y={228} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>6 m D</text>
          <text x={164} y={208} fontSize={8} fontWeight={800} fill={NAVY}>7 m</text>
          <text x={206} y={228} fontSize={8.5} fontWeight={700} fill={NAVY}>9 m</text>
          <text x={482} y={228} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={NAVY}>Goal 3×2 m</text>
          <text x={300} y={102} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={NAVY}>6 m Goal Area · 7 m Penalty · 9 m Dashed Free-Throw · 4 m GK Line</text>
          <DimH x1={80} x2={520} y={368} label="Length: 40 m (Line width 5 cm)" />
          <DimV x={50} y1={114} y2={334} label="Width: 20 m" />
        </g>
      )}
      {s === 'hockey' && (
        <g>
          <rect x={80} y={106} width={440} height={240} fill={GOLD} fillOpacity={0.07} stroke={NAVY} strokeWidth={2.5} />
          <line x1={300} y1={106} x2={300} y2={346} stroke={NAVY} strokeWidth={2} />
          <line x1={190} y1={106} x2={190} y2={346} stroke={NAVY} strokeWidth={1.8} />
          <line x1={410} y1={106} x2={410} y2={346} stroke={NAVY} strokeWidth={1.8} />
          {/* Left D (14.63 m) */}
          <path d="M 80 158 L 92 158 A 68 68 0 0 1 92 294 L 80 294" fill={NAVY} fillOpacity={0.12} stroke={NAVY} strokeWidth={2.2} />
          <path d="M 80 136 L 92 136 A 90 90 0 0 1 92 316 L 80 316" fill="none" stroke={NAVY} strokeWidth={1.5} strokeDasharray="5 4" />
          <circle cx={112} cy={226} r={3.5} fill={GOLD} />
          <rect x={72} y={210} width={8} height={32} fill={GOLD} stroke={NAVY} strokeWidth={1.6} />
          {/* Right D */}
          <path d="M 520 158 L 508 158 A 68 68 0 0 0 508 294 L 520 294" fill={NAVY} fillOpacity={0.12} stroke={NAVY} strokeWidth={2.2} />
          <path d="M 520 136 L 508 136 A 90 90 0 0 0 508 316 L 520 316" fill="none" stroke={NAVY} strokeWidth={1.5} strokeDasharray="5 4" />
          <circle cx={488} cy={226} r={3.5} fill={GOLD} />
          <rect x={520} y={210} width={8} height={32} fill={GOLD} stroke={NAVY} strokeWidth={1.6} />
          <text x={118} y={248} fontSize={8} fontWeight={800} fill={NAVY}>6.475 m</text>
          <text x={116} y={212} fontSize={8.2} fontWeight={800} fill={NAVY}>D: 14.63 m</text>
          <text x={200} y={124} fontSize={8.2} fontWeight={700} fill={NAVY}>22.90 m</text>
          <text x={400} y={124} textAnchor="end" fontSize={8.2} fontWeight={700} fill={NAVY}>22.90 m</text>
          <text x={300} y={228} textAnchor="middle" fontSize={8.8} fontWeight={800} fill={NAVY}>Goal: 3.66 × 2.14 m</text>
          <DimH x1={80} x2={520} y={370} label="Length: 91.40 m (100 yards)" />
          <DimV x={50} y1={106} y2={346} label="55.00 m" />
        </g>
      )}
      {s === 'yoga-gymnastics' && (
        <g>
          {/* Left: Gymnastics 12x12 floor */}
          <rect x={52} y={102} width={220} height={220} fill={NAVY} fillOpacity={0.07} stroke={GOLD} strokeWidth={1.8} strokeDasharray="5 3" />
          <rect x={72} y={122} width={180} height={180} fill={WHITE} stroke={NAVY} strokeWidth={2.5} />
          <line x1={72} y1={122} x2={252} y2={302} stroke={GOLD} strokeWidth={1.4} strokeDasharray="4 4" />
          <text x={162} y={208} textAnchor="middle" fontSize={12} fontWeight={800} fill={NAVY}>Gymnastics Floor</text>
          <text x={162} y={226} textAnchor="middle" fontSize={10} fontWeight={700} fill={NAVY}>12 m × 12 m</text>
          <text x={162} y={114} textAnchor="middle" fontSize={8.2} fontWeight={700} fill={NAVY}>+ 1 m Safety Border</text>
          <DimH x1={72} x2={252} y={346} label="12 m × 12 m" />

          {/* Right: Balance beam + Yoga mat */}
          <rect x={312} y={102} width={246} height={106} rx={10} fill={GOLD} fillOpacity={0.08} stroke={NAVY} strokeWidth={1.8} />
          <text x={435} y={124} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>Balance Beam (Side View)</text>
          <rect x={342} y={144} width={186} height={12} rx={3} fill={GOLD} stroke={NAVY} strokeWidth={1.8} />
          <line x1={372} y1={156} x2={372} y2={192} stroke={NAVY} strokeWidth={4} />
          <line x1={498} y1={156} x2={498} y2={192} stroke={NAVY} strokeWidth={4} />
          <text x={435} y={180} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>5.00 m × 10 cm · Height 1.25 m</text>

          <rect x={312} y={222} width={246} height={100} rx={10} fill={NAVY} fillOpacity={0.05} stroke={NAVY} strokeWidth={1.8} />
          <text x={435} y={244} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={NAVY}>Standard Yoga Mat</text>
          <rect x={352} y={258} width={166} height={42} rx={5} fill={GOLD} fillOpacity={0.25} stroke={NAVY} strokeWidth={2} />
          <text x={435} y={283} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>1.83 m × 0.61 m (4–6 mm)</text>
          <text x={435} y={350} textAnchor="middle" fontSize={9} fontWeight={700} fill={NAVY}>Yogasana Square: 2 m × 2 m</text>
        </g>
      )}
    </Frame>
  );
}

function renderSkillIcon(slug: string, cx: number, cy: number): React.ReactNode {
  if (slug === 'badminton') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <ellipse cx={0} cy={-16} rx={11} ry={14} fill="none" stroke={NAVY} strokeWidth={2.2} />
        <line x1={0} y1={-2} x2={0} y2={20} stroke={NAVY} strokeWidth={2.5} />
        <polygon points="18,-20 26,-28 28,-16" fill={GOLD} stroke={NAVY} strokeWidth={1.2} />
        <circle cx={18} cy={-20} r={3} fill={NAVY} />
      </g>
    );
  }
  if (slug === 'cricket') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <rect x={-5} y={-8} width={10} height={28} rx={2} fill={GOLD} stroke={NAVY} strokeWidth={2} />
        <line x1={0} y1={-8} x2={0} y2={-24} stroke={NAVY} strokeWidth={3} />
        <circle cx={18} cy={-10} r={6} fill={NAVY} />
        <path d="M 14 -14 Q 18 -10 22 -6" stroke={GOLD} strokeWidth={1.5} fill="none" />
      </g>
    );
  }
  if (slug === 'hockey') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <path d="M -8 -24 L -8 10 Q -8 20 4 20 Q 12 20 12 12" fill="none" stroke={NAVY} strokeWidth={4} strokeLinecap="round" />
        <circle cx={20} cy={14} r={6} fill={GOLD} stroke={NAVY} strokeWidth={1.6} />
      </g>
    );
  }
  if (slug === 'table-tennis') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <circle cx={0} cy={-10} r={13} fill={NAVY} />
        <rect x={-4} y={2} width={8} height={18} rx={2} fill={GOLD} stroke={NAVY} strokeWidth={1.6} />
        <circle cx={22} cy={-14} r={5.5} fill={WHITE} stroke={NAVY} strokeWidth={1.8} />
      </g>
    );
  }
  if (slug === 'kho-kho') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <rect x={-5} y={-24} width={10} height={46} rx={3} fill={GOLD} stroke={NAVY} strokeWidth={2} />
        <rect x={-16} y={18} width={32} height={6} rx={2} fill={NAVY} />
      </g>
    );
  }
  if (slug === 'athletics') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <rect x={-20} y={-5} width={40} height={10} rx={5} fill={GOLD} stroke={NAVY} strokeWidth={2} />
        <circle cx={0} cy={18} r={7} fill={NAVY} />
      </g>
    );
  }
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle cx={0} cy={0} r={16} fill={GOLD} fillOpacity={0.3} stroke={NAVY} strokeWidth={2.4} />
      <path d="M -16 0 L 16 0 M 0 -16 L 0 16" stroke={NAVY} strokeWidth={1.6} />
      <path d="M -10 -12 Q 0 0 -10 12 M 10 -12 Q 0 0 10 12" stroke={NAVY} strokeWidth={1.4} fill="none" />
    </g>
  );
}

function renderSkill(g: GameSpec, skillIdx: number, spec: SpreadDiagramSpec): React.ReactNode {
  const sk = g.skills[skillIdx];
  const labels = (spec.labels || sk.labels).slice(0, 4);
  return (
    <Frame title={`${g.name.toUpperCase()} — SKILL ${skillIdx + 1}: ${sk.name.toUpperCase()}`} subtitle={sk.focus}>
      {/* 3-stage sequential action diagram */}
      {[
        { stage: '1. START POSITION', x: 34, sub: clip(sk.steps[0], 34), posture: 'start' as const },
        { stage: '2. ACTION / CONTACT', x: 214, sub: clip(sk.steps[1], 34), posture: 'mid' as const },
        { stage: '3. FINISH / FOLLOW', x: 394, sub: clip(sk.steps[3] || sk.steps[2], 34), posture: 'end' as const }
      ].map((st, i) => (
        <g key={i}>
          <rect
            x={st.x}
            y={88}
            width={172}
            height={230}
            rx={10}
            fill={i === 1 ? GOLD : WHITE}
            fillOpacity={i === 1 ? 0.08 : 1}
            stroke={i === 1 ? GOLD : NAVY}
            strokeWidth={i === 1 ? 2.2 : 1.6}
          />
          <rect x={st.x} y={88} width={172} height={26} rx={8} fill={NAVY} fillOpacity={i === 1 ? 1 : 0.1} />
          <text x={st.x + 86} y={105} textAnchor="middle" fontSize={10} fontWeight={800} fill={i === 1 ? WHITE : NAVY}>
            {st.stage}
          </text>

          {/* Ground line */}
          <line x1={st.x + 14} y1={270} x2={st.x + 158} y2={270} stroke={NAVY} strokeWidth={1.6} strokeOpacity={0.5} />

          {/* Dynamic athletic stick figure */}
          <g transform={`translate(${st.x + 68}, 146)`} strokeLinecap="round" strokeLinejoin="round">
            {st.posture === 'start' && (
              <>
                <circle cx={0} cy={14} r={12} fill={WHITE} stroke={NAVY} strokeWidth={3} />
                <line x1={0} y1={26} x2={-4} y2={70} stroke={NAVY} strokeWidth={9} />
                <polyline points="0,34 -18,54 -8,68" fill="none" stroke={NAVY} strokeWidth={5.5} />
                <polyline points="0,34 18,50 28,44" fill="none" stroke={NAVY} strokeWidth={5.5} />
                <polyline points="-4,70 -20,96 -22,122" fill="none" stroke={NAVY} strokeWidth={6.5} />
                <polyline points="-4,70 16,96 20,122" fill="none" stroke={NAVY} strokeWidth={6.5} />
              </>
            )}
            {st.posture === 'mid' && (
              <>
                <circle cx={10} cy={12} r={12} fill={WHITE} stroke={NAVY} strokeWidth={3} />
                <line x1={6} y1={24} x2={-10} y2={68} stroke={NAVY} strokeWidth={9} />
                <polyline points="4,32 -16,42 -26,34" fill="none" stroke={NAVY} strokeWidth={5.5} />
                <polyline points="6,32 28,28 42,18" fill="none" stroke={NAVY} strokeWidth={5.5} />
                <polyline points="-10,68 -28,96 -34,122" fill="none" stroke={NAVY} strokeWidth={6.5} />
                <polyline points="-10,68 14,94 26,122" fill="none" stroke={NAVY} strokeWidth={6.5} />
                <path d="M 38 14 Q 60 0 74 10" fill="none" stroke={GOLD} strokeWidth={2.5} strokeDasharray="4 3" />
                <polyline points="68,4 75,11 66,14" fill="none" stroke={GOLD} strokeWidth={2.2} />
              </>
            )}
            {st.posture === 'end' && (
              <>
                <circle cx={14} cy={10} r={12} fill={WHITE} stroke={NAVY} strokeWidth={3} />
                <line x1={10} y1={22} x2={-6} y2={66} stroke={NAVY} strokeWidth={9} />
                <polyline points="8,30 -12,48 -18,62" fill="none" stroke={NAVY} strokeWidth={5.5} />
                <polyline points="10,30 28,12 40,-4" fill="none" stroke={NAVY} strokeWidth={5.5} />
                <polyline points="-6,66 -22,94 -30,120" fill="none" stroke={NAVY} strokeWidth={6.5} />
                <polyline points="-6,66 12,92 16,122" fill="none" stroke={NAVY} strokeWidth={6.5} />
                <circle cx={58} cy={-4} r={6} fill={GOLD} stroke={NAVY} strokeWidth={1.6} />
              </>
            )}
          </g>

          {i === 0 && renderSkillIcon(g.slug, st.x + 132, 178)}
          {i < 2 && (
            <g stroke={GOLD} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <line x1={st.x + 174} y1={202} x2={st.x + 178} y2={202} />
              <polyline points={`${st.x + 174},196 ${st.x + 179},202 ${st.x + 174},208`} />
            </g>
          )}

          <text x={st.x + 86} y={292} textAnchor="middle" fontSize={8.4} fontWeight={700} fill={NAVY}>
            {clip(sk.labels[i] || st.stage, 26)}
          </text>
          <text x={st.x + 86} y={307} textAnchor="middle" fontSize={7.8} fontWeight={600} fill={NAVY} fillOpacity={0.78}>
            {st.sub}
          </text>
        </g>
      ))}

      {/* Key labels strip */}
      <g transform="translate(34, 336)">
        <text x={0} y={11} fontSize={9.5} fontWeight={800} fill={NAVY}>LABELS TO MARK IN RECORD FILE:</text>
        {labels.map((lbl, idx) => (
          <g key={idx} transform={`translate(${idx * 134}, 18)`}>
            <rect x={0} y={0} width={128} height={28} rx={6} fill={WHITE} stroke={NAVY} strokeWidth={1.3} />
            <circle cx={10} cy={14} r={3.2} fill={GOLD} />
            <text x={18} y={17.5} fontSize={8.5} fontWeight={700} fill={NAVY}>{clip(lbl, 20)}</text>
          </g>
        ))}
      </g>
    </Frame>
  );
}

export function renderSportDiagram(key: string, spec: SpreadDiagramSpec): React.ReactNode | null {
  if (!key.startsWith('sport-')) return null;
  const rest = key.slice(6);
  const g = ALL_GAME_SPECS.find((item) => rest.startsWith(item.slug + '-'));
  if (!g) return null;
  const suffix = rest.slice(g.slug.length + 1);
  const game = GAME_SPECS_BY_SLUG[g.slug];

  if (suffix === 'court') return renderCourt(game);
  if (suffix.startsWith('skill-')) {
    const idx = Number(suffix.slice(6)) - 1;
    if (idx >= 0 && idx < 4) return renderSkill(game, idx, spec);
  }

  if (suffix === 'intro') {
    const nodes = [
      ['1. ORIGIN', clip(game.origin, 62)],
      ['2. WORLD BODY', clip(game.governingWorld, 62)],
      ['3. INDIA BODY', clip(game.governingIndia, 62)],
      ['4. OLYMPIC / GLOBAL', clip(game.olympicNote, 62)]
    ];
    return (
      <Frame title={`${game.name.toUpperCase()} — HISTORY TIMELINE`} subtitle="Draw this neat summary card on the blank page">
        <line x1={74} y1={104} x2={74} y2={302} stroke={GOLD} strokeWidth={3.5} />
        {nodes.map(([heading, body], i) => {
          const y = 92 + i * 58;
          return (
            <g key={i}>
              <circle cx={74} cy={y + 20} r={10} fill={NAVY} stroke={GOLD} strokeWidth={3} />
              <text x={74} y={y + 23.5} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={WHITE}>{i + 1}</text>
              <rect x={98} y={y} width={460} height={44} rx={8} fill={i % 2 === 0 ? WHITE : GOLD} fillOpacity={i % 2 === 0 ? 1 : 0.1} stroke={NAVY} strokeWidth={1.6} />
              <text x={112} y={y + 17} fontSize={9.5} fontWeight={800} fill={GOLD}>{heading}</text>
              <text x={112} y={y + 33} fontSize={10.2} fontWeight={700} fill={NAVY}>{body}</text>
            </g>
          );
        })}
        <rect x={36} y={332} width={256} height={50} rx={8} fill={NAVY} />
        <text x={164} y={352} textAnchor="middle" fontSize={9} fontWeight={800} fill={GOLD}>PLAYERS / TEAM SIZE</text>
        <text x={164} y={369} textAnchor="middle" fontSize={9.2} fontWeight={700} fill={WHITE}>{clip(game.playersPerTeam, 42)}</text>
        <rect x={308} y={332} width={256} height={50} rx={8} fill={NAVY} />
        <text x={436} y={352} textAnchor="middle" fontSize={9} fontWeight={800} fill={GOLD}>MATCH DURATION / FORMAT</text>
        <text x={436} y={369} textAnchor="middle" fontSize={9.2} fontWeight={700} fill={WHITE}>{clip(game.matchDuration, 42)}</text>
      </Frame>
    );
  }

  if (suffix === 'equipment') {
    const cards = [
      ['1. Primary Playing Gear', game.equipment[0]],
      ['2. Arena / Net / Posts', game.equipment[1]],
      ['3. Referee & Time Tools', game.equipment[2]],
      ['4. Player Safety Kit', game.equipment[3] || game.equipment[2]]
    ];
    return (
      <Frame title={`${game.name.toUpperCase()} — EQUIPMENT SKETCH SHEET`} subtitle="Standard specs & protective gear">
        {cards.map(([hdr, desc], i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 36 + col * 270;
          const y = 92 + row * 144;
          return (
            <g key={i}>
              <rect x={x} y={y} width={258} height={130} rx={10} fill={WHITE} stroke={NAVY} strokeWidth={1.8} />
              <rect x={x} y={y} width={258} height={26} rx={8} fill={GOLD} fillOpacity={0.22} />
              <text x={x + 12} y={y + 17} fontSize={10.5} fontWeight={800} fill={NAVY}>{hdr}</text>
              {i === 0 && renderSkillIcon(game.slug, x + 46, y + 74)}
              {i === 1 && (
                <g transform={`translate(${x + 22}, ${y + 44})`}>
                  <rect x={0} y={0} width={48} height={46} fill="none" stroke={NAVY} strokeWidth={2.2} />
                  <line x1={16} y1={0} x2={16} y2={46} stroke={GOLD} strokeWidth={1.2} />
                  <line x1={32} y1={0} x2={32} y2={46} stroke={GOLD} strokeWidth={1.2} />
                  <line x1={0} y1={23} x2={48} y2={23} stroke={GOLD} strokeWidth={1.2} />
                </g>
              )}
              {i === 2 && (
                <g transform={`translate(${x + 46}, ${y + 68})`}>
                  <circle cx={0} cy={0} r={18} fill={WHITE} stroke={NAVY} strokeWidth={2.2} />
                  <line x1={0} y1={0} x2={0} y2={-11} stroke={GOLD} strokeWidth={2.2} />
                  <line x1={0} y1={0} x2={8} y2={4} stroke={NAVY} strokeWidth={2} />
                  <rect x={-5} y={-24} width={10} height={5} fill={NAVY} />
                </g>
              )}
              {i === 3 && (
                <g transform={`translate(${x + 46}, ${y + 68})`}>
                  <path d="M -14 -20 L 0 -24 L 14 -20 L 22 -8 L 14 -2 L 10 -8 L 10 18 L -10 18 L -10 -8 L -14 -2 L -22 -8 Z" fill={GOLD} fillOpacity={0.25} stroke={NAVY} strokeWidth={2} />
                  <text x={0} y={8} textAnchor="middle" fontSize={11} fontWeight={800} fill={NAVY}>10</text>
                </g>
              )}
              <text x={x + 86} y={y + 52} fontSize={8.8} fontWeight={700} fill={NAVY}>{clip(desc, 30)}</text>
              <text x={x + 86} y={y + 68} fontSize={8.5} fontWeight={600} fill={NAVY} fillOpacity={0.85}>{clip(desc.slice(30), 31)}</text>
              <text x={x + 86} y={y + 84} fontSize={8.5} fontWeight={600} fill={NAVY} fillOpacity={0.85}>{clip(desc.slice(61), 31)}</text>
              <text x={x + 12} y={y + 116} fontSize={8} fontWeight={800} fill={GOLD}>Check condition &amp; size before play</text>
            </g>
          );
        })}
      </Frame>
    );
  }

  if (suffix === 'rules') {
    const steps = [
      ['1. START / TOSS', clip(game.rules[0], 54)],
      ['2. LEGAL PLAY', clip(game.rules[1], 54)],
      ['3. SCORING', clip(game.scoringUnit, 54)],
      ['4. FOULS & FAIR PLAY', clip(game.rules[2] || game.rules[3], 54)]
    ];
    return (
      <Frame title={`${game.name.toUpperCase()} — RULES & MATCH FLOW`} subtitle={game.scoringUnit}>
        {steps.map(([hdr, desc], i) => {
          const y = 94 + i * 68;
          return (
            <g key={i}>
              <rect x={44} y={y} width={512} height={48} rx={10} fill={i % 2 === 0 ? GOLD : WHITE} fillOpacity={i % 2 === 0 ? 0.14 : 1} stroke={NAVY} strokeWidth={2} />
              <rect x={44} y={y} width={150} height={48} rx={8} fill={NAVY} />
              <text x={119} y={y + 28} textAnchor="middle" fontSize={10} fontWeight={800} fill={GOLD}>{hdr}</text>
              <text x={208} y={y + 28} fontSize={9.8} fontWeight={700} fill={NAVY}>{desc}</text>
              {i < 3 && (
                <g stroke={GOLD} strokeWidth={2.5} fill="none">
                  <line x1={300} y1={y + 49} x2={300} y2={y + 66} />
                  <polyline points="294,60 300,66 306,60" transform={`translate(0, ${y})`} />
                </g>
              )}
            </g>
          );
        })}
        <text x={300} y={376} textAnchor="middle" fontSize={10} fontWeight={800} fill={NAVY}>
          Respect the Referee’s Whistle · Fixed match order · Shake Hands After Play
        </text>
      </Frame>
    );
  }

  if (suffix === 'terms') {
    const list = game.terms.slice(0, 8);
    return (
      <Frame title={`${game.name.toUpperCase()} — VISUAL TERMINOLOGY MAP`} subtitle="8 key words to revise before viva">
        <rect x={222} y={196} width={156} height={54} rx={12} fill={NAVY} stroke={GOLD} strokeWidth={2.5} />
        <text x={300} y={219} textAnchor="middle" fontSize={11} fontWeight={800} fill={GOLD}>{clip(game.name, 20)}</text>
        <text x={300} y={235} textAnchor="middle" fontSize={9.5} fontWeight={700} fill={WHITE}>KEY TERMS</text>
        {list.map(([term, def], i) => {
          const positions: [number, number][] = [
            [36, 92], [218, 92], [400, 92],
            [36, 196], [400, 196],
            [36, 304], [218, 304], [400, 304]
          ];
          const [x, y] = positions[i];
          return (
            <g key={i}>
              <line x1={x + 82} y1={y + 28} x2={300} y2={223} stroke={GOLD} strokeWidth={1.6} strokeOpacity={0.7} />
              <rect x={x} y={y} width={164} height={56} rx={8} fill={WHITE} stroke={NAVY} strokeWidth={1.6} />
              <text x={x + 82} y={y + 22} textAnchor="middle" fontSize={10.2} fontWeight={800} fill={NAVY}>{clip(term, 22)}</text>
              <text x={x + 82} y={y + 39} textAnchor="middle" fontSize={7.8} fontWeight={600} fill={NAVY} fillOpacity={0.8}>{clip(def, 30)}</text>
            </g>
          );
        })}
      </Frame>
    );
  }

  if (suffix === 'players') {
    const tiers = [
      { label: 'WORLD / OLYMPICS', w: 180, y: 102, sub: clip(game.tournamentsRows[0][0], 26) },
      { label: 'ASIAN LEVEL', w: 240, y: 164, sub: clip(game.tournamentsRows[2]?.[0] || 'Asian Championship', 32) },
      { label: 'NATIONAL (INDIA)', w: 300, y: 226, sub: clip(game.tournamentsRows[3]?.[0] || 'Senior Nationals', 38) },
      { label: 'SCHOOL & DISTRICT', w: 360, y: 288, sub: 'Inter-House · Cluster · Fixed match order' }
    ];
    return (
      <Frame title={`${game.name.toUpperCase()} — TOURNAMENT PYRAMID`} subtitle="Competition pathway & Indian sports awards">
        {tiers.map((t, i) => (
          <g key={i}>
            <rect
              x={216 - t.w / 2}
              y={t.y}
              width={t.w}
              height={50}
              rx={8}
              fill={i === 0 ? NAVY : GOLD}
              fillOpacity={i === 0 ? 1 : 0.12 + (3 - i) * 0.12}
              stroke={NAVY}
              strokeWidth={2}
            />
            <text x={216} y={t.y + 21} textAnchor="middle" fontSize={10} fontWeight={800} fill={i === 0 ? GOLD : NAVY}>{t.label}</text>
            <text x={216} y={t.y + 38} textAnchor="middle" fontSize={8.6} fontWeight={700} fill={i === 0 ? WHITE : NAVY}>{t.sub}</text>
          </g>
        ))}

        {/* Indian Sports Awards side card */}
        <rect x={412} y={102} width={154} height={236} rx={10} fill={NAVY} />
        <text x={489} y={128} textAnchor="middle" fontSize={10.5} fontWeight={800} fill={GOLD}>NATIONAL AWARDS</text>
        <line x1={428} y1={138} x2={550} y2={138} stroke={GOLD} strokeWidth={1.2} />
        {[
          ['Khel Ratna', 'Highest player honour'],
          ['Arjuna Award', '4-yr top performance'],
          ['Dronacharya', 'Excellence in coaching'],
          ['Dhyan Chand', 'Lifetime achievement']
        ].map(([a, b], i) => (
          <g key={i} transform={`translate(426, ${156 + i * 44})`}>
            <circle cx={6} cy={8} r={4} fill={GOLD} />
            <text x={16} y={11} fontSize={9.5} fontWeight={800} fill={WHITE}>{a}</text>
            <text x={16} y={24} fontSize={7.8} fontWeight={600} fill={GOLD}>{b}</text>
          </g>
        ))}
        <text x={300} y={372} textAnchor="middle" fontSize={9.2} fontWeight={700} fill={NAVY}>
          Top Indian Stars: {clip(`${game.playersRows[0][0]}, ${game.playersRows[1][0]}, ${game.playersRows[2][0]}`, 68)}
        </text>
      </Frame>
    );
  }

  // viva
  const cards = [
    [`1. ${game.surfaceLabel} Size`, clip(game.dimensionsSummary, 52)],
    ['2. Players / Team', clip(game.playersPerTeam, 52)],
    ['3. Match Duration', clip(game.matchDuration, 52)],
    ['4. 4 Key Skills', game.skills.map((sk) => sk.shortName).join(' · ')],
    ['5. Top Tournament', clip(`${game.tournamentsRows[0][0]} / ${game.tournamentsRows[4]?.[0] || ''}`, 52)]
  ];
  return (
    <Frame title={`${game.name.toUpperCase()} — 5-POINT VIVA CHECKLIST`} subtitle="Tick each box once you can answer aloud">
      {cards.map(([k, v], i) => {
        const y = 92 + i * 56;
        return (
          <g key={i}>
            <rect x={40} y={y} width={520} height={46} rx={8} fill={WHITE} stroke={NAVY} strokeWidth={1.8} />
            <rect x={54} y={y + 13} width={20} height={20} rx={4} fill={GOLD} fillOpacity={0.2} stroke={NAVY} strokeWidth={1.8} />
            <text x={88} y={y + 20} fontSize={10} fontWeight={800} fill={GOLD}>{k}</text>
            <text x={88} y={y + 36} fontSize={9.8} fontWeight={700} fill={NAVY}>{clip(v, 68)}</text>
          </g>
        );
      })}
      <text x={300} y={386} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={NAVY}>
        Marking guide: Game Skill (7) + Record File (5) + Viva (5) · Always speak exact units!
      </text>
    </Frame>
  );
}
