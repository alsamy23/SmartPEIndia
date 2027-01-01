// Privacy-safe first-party activity for Founder CRM v2.
// Teacher/visitor product usage only. No student names, scores, emails,
// phone numbers, raw IP addresses, or child/parent-report tracking.
export const ACTIVITY_EVENTS = [
  'page_view','tool_used','tool_start','tool_complete','lesson_plan_generated',
  'resource_downloaded','pdf_download','resource_shared','whatsapp_click',
  'search','search_no_results','login_success','sign_up','pilot_enquiry',
  'lead_click','print_click','contact_click','free_plan_generated'
] as const;
export type ActivityEventName = typeof ACTIVITY_EVENTS[number];

export interface ActivityEventRecord {
  event: string;
  path?: string;
  tool?: string;
  topic?: string;
  grade?: string;
  format?: string;
  channel?: string;
  query?: string;
  source?: string;
  method?: string;
  workspace?: string;
  resultCount?: number;
  visitorHash?: string;
  sessionHash?: string;
  uidHash?: string;
  isNewVisitor?: boolean;
  signedIn?: boolean;
  createdAt: string;
}

const clean = (v: unknown, max = 100): string | undefined => {
  if (typeof v !== 'string' && typeof v !== 'number') return undefined;
  let s = String(v).trim().replace(/\s+/g, ' ').slice(0, max);
  // Strip obvious personal identifiers from any free-text field.
  s = s.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
       .replace(/\+?\d[\d\s-]{7,}\d/g, '[number]');
  return s || undefined;
};

export function normalizeActivityPath(raw: unknown): string | undefined {
  const s = clean(raw, 200);
  if (!s) return undefined;
  let p = s.split('?')[0].split('#')[0].toLowerCase();
  if (!p.startsWith('/')) p = `/${p}`;
  // Never store record tokens/slugs/ids.
  if (/^\/(parent-report|academy|live)(\/|$)/.test(p)) return undefined;
  p = p.replace(/\/[a-z0-9_-]{16,}(?=\/|$)/g, '/:id');
  return p.slice(0, 120);
}

export function sanitizeActivityEvent(input: any): Omit<ActivityEventRecord, 'createdAt'|'visitorHash'|'sessionHash'|'uidHash'> | null {
  if (!input || typeof input !== 'object') return null;
  const event = clean(input.event, 40);
  if (!event || !(ACTIVITY_EVENTS as readonly string[]).includes(event)) return null;
  const path = normalizeActivityPath(input.path);
  if (input.path && !path) return null; // parent/academy/live excluded entirely
  const out: any = { event };
  if (path) out.path = path;
  const tool = clean(input.tool || input.tool_name || input.resource_name || input.resource_type, 100);
  if (tool) out.tool = tool;
  const topic = clean(input.topic, 100); if (topic) out.topic = topic;
  const grade = clean(input.grade, 20); if (grade) out.grade = grade;
  const format = clean(input.format, 30); if (format) out.format = format;
  const channel = clean(input.channel, 30); if (channel) out.channel = channel;
  if (event === 'search' || event === 'search_no_results') {
    const query = clean(input.query, 60); if (query) out.query = query.toLowerCase();
  }
  const source = clean(input.source, 60); if (source) out.source = source;
  const method = clean(input.method, 40); if (method) out.method = method;
  if (input.workspace === 'school' || input.workspace === 'academy') out.workspace = input.workspace;
  if (typeof input.resultCount === 'number' && Number.isFinite(input.resultCount)) {
    out.resultCount = Math.max(0, Math.min(10000, Math.round(input.resultCount)));
  }
  if (typeof input.isNewVisitor === 'boolean') out.isNewVisitor = input.isNewVisitor;
  if (typeof input.signedIn === 'boolean') out.signedIn = input.signedIn;
  return out;
}

const istDay = (iso: string) => {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
};
const top = (m: Map<string, number>, n = 8) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([label, count]) => ({ label, count }));
const bump = (m: Map<string, number>, k?: string) => { if (k) m.set(k, (m.get(k) || 0) + 1); };

export function aggregateActivity(events: ActivityEventRecord[], users: Array<{ uid: string; lastLoginAt?: string; signupAt?: string }> = [], now = new Date(), uidHashOf: (uid: string) => string = (u) => u) {
  const today = istDay(now.toISOString());
  const dayMs = 86400000;
  const since = (days: number) => now.getTime() - days * dayMs;
  const inWindow = (e: ActivityEventRecord, days: number) => new Date(e.createdAt).getTime() >= since(days);
  const todayEvents = events.filter((e) => istDay(e.createdAt) === today);
  const visitorsToday = new Set(todayEvents.map((e) => e.visitorHash).filter(Boolean));
  const newToday = new Set(todayEvents.filter((e) => e.isNewVisitor).map((e) => e.visitorHash).filter(Boolean));
  const visitors7 = new Set(events.filter((e) => inWindow(e, 7)).map((e) => e.visitorHash).filter(Boolean));
  const count = (list: ActivityEventRecord[], names: string[]) => list.filter((e) => names.includes(e.event)).length;

  const pages = new Map<string, number>(), tools = new Map<string, number>(), topics = new Map<string, number>(),
    searches = new Map<string, number>(), failed = new Map<string, number>(), downloads = new Map<string, number>();
  for (const e of events.filter((x) => inWindow(x, 30))) {
    if (e.event === 'page_view') bump(pages, e.path);
    if (['tool_used','tool_start','tool_complete'].includes(e.event)) bump(tools, e.tool || e.path);
    if (e.event === 'lesson_plan_generated' || e.event === 'free_plan_generated') bump(topics, [e.topic, e.grade ? `Grade ${e.grade}` : ''].filter(Boolean).join(' · ') || e.tool);
    if (e.event === 'search') bump(searches, e.query);
    if (e.event === 'search_no_results') bump(failed, e.query);
    if (['resource_downloaded','pdf_download'].includes(e.event)) bump(downloads, e.tool || e.format);
  }
  // Tool buckets owner asked for, from tool/path text.
  const bucket = (re: RegExp) => events.filter((e) => inWindow(e, 30) && re.test(`${e.tool || ''} ${e.path || ''}`)).length;
  const activeUidHashes = new Set(events.filter((e) => inWindow(e, 30) && e.uidHash).map((e) => e.uidHash));
  const activeTeachers = users.filter((u) => activeUidHashes.has(uidHashOf(u.uid)) ||
    (u.lastLoginAt && new Date(u.lastLoginAt).getTime() >= since(30))).length;

  const last14: Array<{ day: string; visitors: number; events: number }> = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * dayMs);
    const key = istDay(d.toISOString());
    const dayEvents = events.filter((e) => istDay(e.createdAt) === key);
    last14.push({ day: key, visitors: new Set(dayEvents.map((e) => e.visitorHash).filter(Boolean)).size, events: dayEvents.length });
  }
  const funnel30 = events.filter((e) => inWindow(e, 30));
  return {
    trackingSince: events.length ? events.map((e) => e.createdAt).sort()[0] : null,
    visitorsToday: visitorsToday.size,
    newVisitorsToday: newToday.size,
    returningVisitorsToday: Math.max(0, visitorsToday.size - newToday.size),
    visitors7d: visitors7.size,
    pageViewsToday: count(todayEvents, ['page_view']),
    lessonPlans30d: count(funnel30, ['lesson_plan_generated','free_plan_generated']),
    downloads30d: count(funnel30, ['resource_downloaded','pdf_download']),
    shares30d: count(funnel30, ['resource_shared','whatsapp_click']),
    searches30d: count(funnel30, ['search','search_no_results']),
    toolBuckets30d: {
      lessonPlanner: bucket(/lesson|planner/i), khelo: bucket(/khelo/i),
      examiner: bucket(/examiner|practical/i), tournament: bucket(/tournament|fixture/i),
      reports: bucket(/report/i),
    },
    funnel30d: {
      visitors: new Set(funnel30.map((e) => e.visitorHash).filter(Boolean)).size,
      freePlans: count(funnel30, ['free_plan_generated','lesson_plan_generated']),
      logins: count(funnel30, ['login_success']),
      signups: count(funnel30, ['sign_up']),
      pilotEnquiries: count(funnel30, ['pilot_enquiry']),
    },
    activeTeachers30d: activeTeachers,
    inactiveTeachers30d: Math.max(0, users.length - activeTeachers),
    topPages: top(pages), topTools: top(tools), topLessonTopics: top(topics),
    topSearches: top(searches), failedSearches: top(failed), topDownloads: top(downloads),
    daily14: last14,
    recent: [...events].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30)
      .map((e) => ({ event: e.event, path: e.path, tool: e.tool, topic: e.topic, grade: e.grade, query: e.query, signedIn: Boolean(e.signedIn), createdAt: e.createdAt })),
  };
}
