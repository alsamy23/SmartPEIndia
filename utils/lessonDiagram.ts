// Sport-specific lesson-plan diagrams (pure SVG, brand navy/gold).
// Replaces the old one-size-fits-all football-field drawing: a Badminton
// plan now shows a badminton court, Basketball a basketball court, etc.

export type DiagramSport =
  | 'badminton' | 'tennis' | 'basketball' | 'football' | 'volleyball'
  | 'cricket' | 'kabaddi' | 'kho-kho' | 'athletics' | 'yoga'
  | 'table-tennis' | 'hockey' | 'generic';

export type DiagramContext = 'warmup' | 'explanation' | 'game';

export type DiagramPattern =
  | 'passing' | 'cone-weave' | 'dribbling-slalom' | 'shooting' | 'service'
  | 'relay' | 'circle-game' | 'tag-chase' | 'small-sided' | 'stations' | 'drill';

/** Choose layout from the actual activity text, not just the sport. */
export function detectDiagramPattern(text = '', context = ''): DiagramPattern {
  const s = `${context} ${text}`.toLowerCase();
  if (/\b(serve|service|serving)\b/.test(s)) return 'service';
  if (/shoot|finishing|strike at goal|target zone/.test(s)) return 'shooting';
  if (/dribbl/.test(s) && /slalom|weave|zigzag|cone/.test(s)) return 'dribbling-slalom';
  if (/pass/.test(s)) return 'passing';
  if (/relay|baton/.test(s)) return 'relay';
  if (/\btag\b|chase|chasing|kho|kabaddi raid|raid/.test(s)) return 'tag-chase';
  if (/circle/.test(s)) return 'circle-game';
  if (/weave|zigzag|slalom|agility ladder|ladder drill/.test(s)) return 'cone-weave';
  if (/small[- ]sided|\d\s*v\s*\d|match|game/.test(s)) return 'small-sided';
  if (/station|circuit|grid|warm/.test(s)) return 'stations';
  return 'drill';
}

const PATTERN_LABEL: Record<DiagramPattern, string> = {
  passing: 'PASSING LANES', 'cone-weave': 'CONE WEAVE', 'dribbling-slalom': 'DRIBBLING SLALOM',
  shooting: 'SHOOTING TARGETS', service: 'SERVICE TO DIAGONAL BOX', relay: 'RELAY LANES',
  'circle-game': 'CIRCLE GAME', 'tag-chase': 'TAG / CHASE ZONES', 'small-sided': 'SMALL-SIDED GAME',
  stations: 'CONE STATIONS', drill: 'SKILL DRILL',
};

const NAVY = '#0D2B52';
const GOLD = '#D4A017';
const WHITE = '#ffffff';

const SPORT_PATTERNS: Array<[DiagramSport, RegExp]> = [
  ['badminton', /badminton|shuttle/i],
  ['table-tennis', /table\s*tennis|ping\s*pong/i],
  ['tennis', /\btennis\b/i],
  ['basketball', /basketball|dribbl|layup|hoop/i],
  ['volleyball', /volleyball/i],
  ['cricket', /cricket|wicket|batting|bowling/i],
  ['kabaddi', /kabaddi/i],
  ['kho-kho', /kho[\s-]*kho/i],
  ['hockey', /hockey/i],
  ['football', /football|soccer|futsal/i],
  ['athletics', /athletic|track|sprint|running race|long jump|high jump|shot put|javelin|relay/i],
  ['yoga', /yoga|asana|pranayama|fitness|strength|flexibility|aerobic|zumba|calisthenic/i],
];

export function detectDiagramSport(sport = '', topic = '', prompt = ''): DiagramSport {
  for (const text of [sport, topic, prompt]) {
    for (const [name, pattern] of SPORT_PATTERNS) {
      if (pattern.test(text || '')) return name;
    }
  }
  return 'generic';
}

export function diagramContextKind(context = ''): DiagramContext {
  const c = context.toLowerCase();
  if (c.includes('warm')) return 'warmup';
  if (c.includes('game')) return 'game';
  return 'explanation';
}

export function escapeXml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/** Word-wrap caption to at most 2 lines that fit the 640px board. */
export function wrapCaption(text: string, maxChars = 88): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (lines.length === 2) break;
    if ((line + ' ' + word).trim().length > maxChars) {
      lines.push(line.trim());
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  }
  if (line && lines.length < 2) lines.push(line.trim());
  if (lines.length === 2 && clean.length > lines.join(' ').length + 1) {
    lines[1] = lines[1].slice(0, maxChars - 1).trimEnd() + '…';
  }
  return lines;
}

// Court area: x 28..612, y 64..304 (centre 320,184)
// Helpers merge `extra` attributes over defaults: an extra stroke /
// stroke-width / fill REPLACES the default instead of duplicating it.
// Duplicate attributes make the SVG invalid XML, and browsers then
// refuse to render the data-URL image at all (alt text only on phones).
function shape(tag: string, geometry: Record<string, number>, defaults: Record<string, string>, extra = ''): string {
  const attrs = new Map<string, string>();
  for (const [name, value] of Object.entries(geometry)) attrs.set(name, String(value));
  for (const [name, value] of Object.entries(defaults)) attrs.set(name, value);
  for (const match of extra.matchAll(/([\w-]+)="([^"]*)"/g)) attrs.set(match[1], match[2]);
  const rendered = [...attrs].map(([name, value]) => `${name}="${value}"`).join(' ');
  return `<${tag} ${rendered}/>`;
}
const L = (x1: number, y1: number, x2: number, y2: number, extra = '') =>
  shape('line', { x1, y1, x2, y2 }, { stroke: WHITE, 'stroke-width': '2.5' }, extra);
const R = (x: number, y: number, w: number, h: number, extra = '') =>
  shape('rect', { x, y, width: w, height: h }, { fill: 'none', stroke: WHITE, 'stroke-width': '2.5' }, extra);
const C = (cx: number, cy: number, r: number, extra = '') =>
  shape('circle', { cx, cy, r }, { fill: 'none', stroke: WHITE, 'stroke-width': '2.5' }, extra);

function court(sport: DiagramSport): { fill: string; body: string } {
  switch (sport) {
    case 'badminton':
      return { fill: '#15803d', body: [
        R(70, 84, 500, 200), R(70, 104, 500, 160), // doubles + singles sidelines
        L(320, 84, 320, 284, 'stroke-width="5"'), // net
        L(205, 84, 205, 284), L(435, 84, 435, 284), // short service lines
        L(95, 84, 95, 284), L(545, 84, 545, 284), // long service lines
        L(205, 184, 435, 184), // centre line between service boxes
      ].join('') };
    case 'tennis':
      return { fill: '#2563eb', body: [
        R(60, 84, 520, 200), R(60, 112, 520, 144),
        L(320, 78, 320, 290, 'stroke-width="5"'),
        L(190, 112, 190, 256), L(450, 112, 450, 256),
        L(190, 184, 450, 184),
      ].join('') };
    case 'basketball':
      return { fill: '#d97706', body: [
        R(48, 80, 544, 208), L(320, 80, 320, 288), C(320, 184, 42),
        R(48, 134, 110, 100), R(482, 134, 110, 100),
        C(158, 184, 36), C(482, 184, 36),
        `<path d="M48 104 L150 104 A110 110 0 0 1 150 264 L48 264" fill="none" stroke="${WHITE}" stroke-width="2.5"/>`,
        `<path d="M592 104 L490 104 A110 110 0 0 0 490 264 L592 264" fill="none" stroke="${WHITE}" stroke-width="2.5"/>`,
        C(72, 184, 9, `stroke="${GOLD}" stroke-width="4"`), C(568, 184, 9, `stroke="${GOLD}" stroke-width="4"`),
      ].join('') };
    case 'volleyball':
      return { fill: '#f59e0b', body: [
        R(70, 84, 500, 200), L(320, 78, 320, 290, 'stroke-width="6"'),
        L(220, 84, 220, 284), L(420, 84, 420, 284), // attack lines
        L(70, 284, 570, 284, 'stroke-dasharray="8 6"'),
      ].join('') };
    case 'cricket':
      return { fill: '#16a34a', body: [
        `<ellipse cx="320" cy="184" rx="272" ry="108" fill="none" stroke="${WHITE}" stroke-width="3"/>`,
        `<ellipse cx="320" cy="184" rx="150" ry="74" fill="none" stroke="${WHITE}" stroke-width="2" stroke-dasharray="8 6"/>`,
        `<rect x="292" y="104" width="56" height="160" fill="#e7d8a8" stroke="${WHITE}" stroke-width="2"/>`,
        L(292, 122, 348, 122), L(292, 246, 348, 246),
        `<g stroke="${GOLD}" stroke-width="4"><line x1="310" y1="112" x2="310" y2="126"/><line x1="320" y1="112" x2="320" y2="126"/><line x1="330" y1="112" x2="330" y2="126"/><line x1="310" y1="242" x2="310" y2="256"/><line x1="320" y1="242" x2="320" y2="256"/><line x1="330" y1="242" x2="330" y2="256"/></g>`,
      ].join('') };
    case 'kabaddi':
      return { fill: '#b45309', body: [
        R(80, 84, 480, 200), L(320, 84, 320, 284, 'stroke-width="4"'),
        L(245, 84, 245, 284), L(395, 84, 395, 284), // baulk lines
        L(205, 84, 205, 284, 'stroke-dasharray="8 5"'), L(435, 84, 435, 284, 'stroke-dasharray="8 5"'), // bonus lines
        R(80, 84, 34, 200), R(526, 84, 34, 200), // lobbies
      ].join('') };
    case 'kho-kho':
      return { fill: '#a16207', body: [
        R(60, 84, 520, 200), L(60, 184, 580, 184, 'stroke-width="5"'),
        ...[140, 210, 280, 360, 430, 500].map((x) => L(x, 104, x, 264)),
        C(80, 184, 10, `fill="${GOLD}"`), C(560, 184, 10, `fill="${GOLD}"`),
      ].join('') };
    case 'athletics':
      return { fill: '#dc2626', body: [
        `<rect x="70" y="92" width="500" height="184" rx="92" fill="none" stroke="${WHITE}" stroke-width="3"/>`,
        `<rect x="98" y="112" width="444" height="144" rx="72" fill="none" stroke="${WHITE}" stroke-width="2"/>`,
        `<rect x="126" y="132" width="388" height="104" rx="52" fill="none" stroke="${WHITE}" stroke-width="2"/>`,
        L(320, 92, 320, 132, 'stroke-width="5"'),
      ].join('') };
    case 'yoga':
      return { fill: '#0f766e', body: [0, 1, 2].flatMap((col) => [0, 1].map((row) =>
        `<rect x="${110 + col * 155}" y="${96 + row * 96}" width="120" height="76" rx="10" fill="${row ? GOLD : NAVY}" opacity="0.85" stroke="${WHITE}" stroke-width="2"/>`
      )).join('') };
    case 'table-tennis':
      return { fill: '#1d4ed8', body: [
        R(110, 94, 420, 180), L(320, 88, 320, 280, 'stroke-width="5"'),
        L(110, 184, 530, 184),
        C(180, 140, 22, `fill="${NAVY}"`), C(460, 228, 22, `fill="#dc2626"`),
      ].join('') };
    case 'hockey':
      return { fill: '#15803d', body: [
        R(48, 80, 544, 208), L(320, 80, 320, 288),
        L(160, 80, 160, 288, 'stroke-dasharray="8 6"'), L(480, 80, 480, 288, 'stroke-dasharray="8 6"'),
        `<path d="M48 104 A90 90 0 0 1 48 264" fill="none" stroke="${WHITE}" stroke-width="2.5"/>`,
        `<path d="M592 104 A90 90 0 0 0 592 264" fill="none" stroke="${WHITE}" stroke-width="2.5"/>`,
        R(34, 158, 16, 52, `stroke="${GOLD}"`), R(590, 158, 16, 52, `stroke="${GOLD}"`),
      ].join('') };
    case 'football':
      return { fill: '#16a34a', body: [
        R(48, 80, 544, 208), L(320, 80, 320, 288), C(320, 184, 44),
        R(48, 124, 86, 120), R(506, 124, 86, 120),
        R(48, 152, 34, 64), R(558, 152, 34, 64),
        R(32, 160, 16, 48, `stroke="${GOLD}"`), R(592, 160, 16, 48, `stroke="${GOLD}"`),
      ].join('') };
    default:
      return { fill: '#334155', body: [
        R(70, 84, 500, 200), L(320, 84, 320, 284, 'stroke-dasharray="8 6"'), C(320, 184, 42),
      ].join('') };
  }
}

const dot = (x: number, y: number, fill: string) =>
  `<circle cx="${x}" cy="${y}" r="11" fill="${fill}" stroke="${WHITE}" stroke-width="2.5"/>`;
const cone = (x: number, y: number) =>
  `<polygon points="${x},${y - 10} ${x + 9},${y + 8} ${x - 9},${y + 8}" fill="#dc2626" stroke="${WHITE}" stroke-width="1.5"/>`;
const arrow = (x1: number, y1: number, x2: number, y2: number) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${GOLD}" stroke-width="3.5" stroke-dasharray="7 5" marker-end="url(#arr)"/>`;

function overlay(kind: DiagramContext): string {
  if (kind === 'warmup') {
    // Cone stations in rows, students rotating between them
    return [
      ...[130, 240, 350, 460].flatMap((x) => [cone(x, 124), cone(x, 244)]),
      dot(130, 184, NAVY), dot(240, 184, NAVY), dot(350, 184, GOLD), dot(460, 184, GOLD),
      arrow(150, 184, 215, 184), arrow(370, 184, 435, 184),
    ].join('');
  }
  if (kind === 'game') {
    return [
      dot(150, 124, NAVY), dot(150, 244, NAVY), dot(240, 184, NAVY), dot(190, 184, NAVY),
      dot(490, 124, GOLD), dot(490, 244, GOLD), dot(400, 184, GOLD), dot(450, 184, GOLD),
      `<circle cx="320" cy="184" r="8" fill="${WHITE}" stroke="${NAVY}" stroke-width="2.5"/>`,
    ].join('');
  }
  // explanation / drill: technique arrows from demonstrator to target cones
  return [
    dot(150, 184, NAVY), dot(150, 110, NAVY), dot(150, 258, NAVY),
    cone(430, 110), cone(470, 184), cone(430, 258),
    arrow(168, 176, 410, 118), arrow(168, 184, 445, 184), arrow(168, 192, 410, 250),
    `<circle cx="300" cy="184" r="8" fill="${WHITE}" stroke="${NAVY}" stroke-width="2.5"/>`,
  ].join('');
}


const label = (x: number, y: number, text: string) =>
  `<text x="${x}" y="${y}" font-family="sans-serif" font-size="13" font-weight="800" fill="${WHITE}" stroke="${NAVY}" stroke-width="0.6">${text}</text>`;

function patternOverlay(pattern: DiagramPattern): string {
  switch (pattern) {
    case 'passing':
      return [
        cone(320, 120), cone(220, 230), cone(420, 230),
        dot(320, 100, NAVY), dot(190, 255, NAVY), dot(450, 255, GOLD),
        arrow(305, 112, 215, 238), arrow(215, 262, 420, 262), arrow(435, 238, 335, 112),
        label(272, 88, 'PASS'), label(292, 282, 'PASS'), label(452, 170, 'PASS'),
      ].join('');
    case 'cone-weave':
    case 'dribbling-slalom': {
      const cones = [130, 210, 290, 370, 450].map((x, i) => cone(x, i % 2 ? 225 : 145)).join('');
      const path = 'M90,255 L130,165 L210,245 L290,165 L370,245 L450,165 L540,220';
      return [cones, `<path d="${path}" fill="none" stroke="${GOLD}" stroke-width="3.5" stroke-dasharray="7 5" marker-end="url(#arr)"/>`,
        dot(90, 255, NAVY), label(62, 285, 'START'), label(505, 205, 'FINISH')].join('');
    }
    case 'shooting':
      return [
        `<rect x="500" y="104" width="72" height="160" fill="${GOLD}" opacity="0.45" stroke="${WHITE}" stroke-width="3"/>`,
        L(500, 157, 572, 157), L(500, 210, 572, 210),
        dot(210, 184, NAVY), dot(300, 120, NAVY), dot(300, 248, GOLD),
        arrow(228, 178, 492, 130), arrow(228, 192, 492, 238),
        label(478, 94, 'TARGET ZONES'), label(170, 215, 'SHOOTER'),
      ].join('');
    case 'service':
      return [
        // Diagonal service box highlighted across the net
        `<rect x="320" y="184" width="115" height="72" fill="${GOLD}" opacity="0.55" stroke="${WHITE}" stroke-width="3"/>`,
        dot(215, 255, NAVY), arrow(232, 242, 400, 205),
        `<circle cx="410" cy="202" r="7" fill="${WHITE}" stroke="${NAVY}" stroke-width="2"/>`,
        label(168, 285, 'SERVER'), label(338, 276, 'DIAGONAL BOX'),
      ].join('');
    case 'relay':
      return [110, 160, 210, 260].map((y, i) => [
        L(70, y, 570, y), dot(120 + i * 30, y - 14, i % 2 ? GOLD : NAVY),
        arrow(180 + i * 30, y - 14, 430, y - 14),
      ].join('')).join('') + [
        `<rect x="430" y="84" width="60" height="200" fill="${GOLD}" opacity="0.35" stroke="${WHITE}" stroke-width="2.5" stroke-dasharray="7 5"/>`,
        label(408, 76, 'BATON EXCHANGE'), label(520, 285, 'FINISH'),
      ].join('');
    case 'circle-game': {
      const players = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return dot(Math.round(320 + 130 * Math.cos(a)), Math.round(184 + 82 * Math.sin(a)), i % 2 ? GOLD : NAVY);
      }).join('');
      return [C(320, 184, 92, 'stroke-dasharray="8 6"'), players, dot(320, 184, '#dc2626'), label(288, 214, 'CENTRE')].join('');
    }
    case 'tag-chase':
      return [
        `<rect x="70" y="84" width="150" height="200" fill="${GOLD}" opacity="0.3" stroke="${WHITE}" stroke-width="2.5" stroke-dasharray="8 5"/>`,
        `<rect x="420" y="84" width="150" height="200" fill="${NAVY}" opacity="0.25" stroke="${WHITE}" stroke-width="2.5" stroke-dasharray="8 5"/>`,
        dot(320, 184, '#dc2626'), dot(150, 130, NAVY), dot(150, 240, NAVY), dot(495, 130, GOLD), dot(495, 240, GOLD),
        arrow(302, 170, 185, 140), arrow(338, 198, 460, 232),
        label(288, 158, 'CHASER'), label(92, 76, 'SAFE ZONE'), label(452, 76, 'SAFE ZONE'),
      ].join('');
    case 'small-sided':
      return overlay('game');
    case 'stations':
      return overlay('warmup');
    default:
      return overlay('explanation');
  }
}

function legend(): string {
  return `<g font-family="sans-serif" font-size="12" font-weight="700" fill="${NAVY}">
    <rect x="442" y="10" width="170" height="40" rx="8" fill="${WHITE}" stroke="${NAVY}" stroke-width="1.5"/>
    <circle cx="466" cy="26" r="6" fill="${NAVY}"/><text x="476" y="30">Player</text>
    <circle cx="466" cy="41" r="6" fill="${GOLD}"/><text x="476" y="45">Partner</text>
    <polygon points="540,20 546,32 534,32" fill="#dc2626"/><text x="550" y="30">Cone</text>
    <line x1="534" y1="42" x2="552" y2="42" stroke="${GOLD}" stroke-width="3" stroke-dasharray="4 3"/><text x="556" y="45">Move</text>
  </g>`;
}

/**
 * Title sits left of the legend box (x=442) at 16px/800 weight, starting
 * x=28: ~414px available, roughly 9-10px per uppercase character.
 * Cap the whole title so it can never run under the legend (owner
 * screenshot: "...DRIBBLING SLALOM • DRIBBLING AND PASSING" overlapped).
 */
export const DIAGRAM_TITLE_MAX_CHARS = 42;

export function buildDiagramTitle(sport: DiagramSport, pattern: DiagramPattern, topic = ''): string {
  const base = `${SPORT_LABEL[sport]} • ${PATTERN_LABEL[pattern]}`;
  const cleanTopic = topic.replace(/\s+/g, ' ').trim().toUpperCase();
  const full = cleanTopic ? `${base} • ${cleanTopic}` : base;
  if (full.length <= DIAGRAM_TITLE_MAX_CHARS) return full;
  // Prefer dropping the topic over truncating the sport/pattern, which
  // carries the teaching information; caption below keeps full detail.
  if (base.length <= DIAGRAM_TITLE_MAX_CHARS) return base;
  return base.slice(0, DIAGRAM_TITLE_MAX_CHARS - 1).trimEnd() + '…';
}

const SPORT_LABEL: Record<DiagramSport, string> = {
  badminton: 'BADMINTON COURT', tennis: 'TENNIS COURT', basketball: 'BASKETBALL COURT',
  football: 'FOOTBALL PITCH', volleyball: 'VOLLEYBALL COURT', cricket: 'CRICKET GROUND',
  kabaddi: 'KABADDI COURT', 'kho-kho': 'KHO-KHO COURT', athletics: 'ATHLETICS TRACK',
  yoga: 'YOGA / FITNESS MATS', 'table-tennis': 'TABLE TENNIS', hockey: 'HOCKEY PITCH',
  generic: 'ACTIVITY AREA',
};

export function buildLessonDiagramSvg(opts: {
  prompt: string; context?: string; sport?: string; topic?: string; activity?: string;
}): string {
  const sport = detectDiagramSport(opts.sport, opts.topic, opts.prompt);
  const kind = diagramContextKind(opts.context);
  const fromActivity = detectDiagramPattern(`${opts.prompt} ${opts.activity || ''}`, opts.context);
  const pattern = kind !== 'warmup' && (fromActivity === 'drill' || fromActivity === 'stations')
    ? detectDiagramPattern(opts.topic || '', opts.context) === 'drill' ? fromActivity
      : detectDiagramPattern(opts.topic || '', opts.context)
    : fromActivity;
  const { fill, body } = court(sport);
  const kindLabel = kind === 'warmup' ? 'WARM-UP' : kind === 'game' ? 'GAME' : 'DRILL';
  const title = buildDiagramTitle(sport, pattern, opts.topic || '');
  const captionLines = wrapCaption(opts.activity ? `${opts.activity} — ${opts.prompt}` : opts.prompt, 74);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360" role="img" aria-label="${escapeXml(SPORT_LABEL[sport] + ' ' + kindLabel.toLowerCase() + ' diagram')}">
  <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L7,3 L0,6 z" fill="${GOLD}"/></marker></defs>
  <rect width="640" height="360" rx="18" fill="${WHITE}" stroke="${NAVY}" stroke-width="4"/>
  <rect x="28" y="64" width="584" height="240" rx="12" fill="${fill}" stroke="${NAVY}" stroke-width="3"/>
  ${body}
  ${patternOverlay(pattern)}
  ${legend()}
  <text x="28" y="36" font-family="sans-serif" font-size="16" font-weight="800" fill="${NAVY}">${escapeXml(title)}</text>
  ${captionLines.map((line, i) => `<text x="28" y="${328 + i * 19}" font-family="sans-serif" font-size="14" font-weight="700" fill="#334155">${escapeXml(line)}</text>`).join('\n  ')}
</svg>`;
}

export function lessonDiagramDataUrl(opts: {
  prompt: string; context?: string; sport?: string; topic?: string; activity?: string;
}): string | undefined {
  if (!opts.prompt || opts.prompt.trim().length < 5) return undefined;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildLessonDiagramSvg(opts))}`;
}
