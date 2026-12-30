// Legacy Firestore docs (350-student registers entered over time) can carry
// malformed shapes: Timestamp objects, numeric/object values, missing fields,
// studentIds as a string, etc. Rendering must never throw on them.
const str = (v: any, fallback = ''): string => {
  if (v === null || v === undefined) return fallback;
  if (typeof v === 'string') return v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'object') {
    // Firestore Timestamp {seconds,nanoseconds} or {toDate()}
    try {
      if (typeof v.toDate === 'function') { const d = v.toDate(); if (d instanceof Date && !isNaN(d.getTime())) return d.toISOString(); }
      if (typeof v.seconds === 'number') return new Date(v.seconds * 1000).toISOString();
      if (v.value !== undefined) return str(v.value, fallback);
      if (v.name !== undefined) return str(v.name, fallback);
    } catch { /* fall through */ }
    return fallback;
  }
  return fallback;
};
export const safeDateString = (v: any): string => {
  const s = str(v, '');
  if (!s) return '';
  const d = new Date(s);
  return isNaN(d.getTime()) ? '' : s;
};
export const safeStudent = (s: any) => ({
  ...(s && typeof s === 'object' ? s : {}),
  id: str(s?.id), name: str(s?.name, 'Student') || 'Student',
  grade: str(s?.grade), section: str(s?.section), rollNumber: str(s?.rollNumber),
  gender: str(s?.gender), schoolId: str(s?.schoolId) || undefined,
});
export const safeResult = (r: any) => ({
  ...(r && typeof r === 'object' ? r : {}),
  id: str(r?.id), studentId: str(r?.studentId),
  testId: str(r?.testId, 'test') || 'test',
  testName: str(r?.testName) || str(r?.testId, 'Test') || 'Test',
  value: str(r?.value), term: str(r?.term, 'Baseline') || 'Baseline',
  date: safeDateString(r?.date ?? r?.createdAt ?? r?.timestamp),
  academicYear: str(r?.academicYear) || undefined,
});
export const safeTeam = (t: any) => ({
  ...(t && typeof t === 'object' ? t : {}),
  id: str(t?.id), name: str(t?.name, 'Team') || 'Team',
  grade: str(t?.grade), section: str(t?.section),
  studentIds: Array.isArray(t?.studentIds) ? t.studentIds.map((x: any) => str(x)).filter(Boolean) : [],
});
/** Ensure every field the report preview renders exists with the right type,
 *  whatever scope (individual/class/school) produced the data. */
export const normalizeReportData = (data: any) => {
  const d = data && typeof data === 'object' ? data : {};
  const arr = (v: any) => (Array.isArray(v) ? v : []);
  const obj = (v: any) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  return {
    ...d,
    title: str(d.title, 'Fitness Report') || 'Fitness Report',
    subtitle: str(d.subtitle),
    studentResults: arr(d.studentResults).map(safeResult),
    byTerm: obj(d.byTerm), terms: arr(d.terms).map((t: any) => str(t)).filter(Boolean),
    strengths: arr(d.strengths).map((t: any) => str(t)),
    improvements: arr(d.improvements).map((t: any) => str(t)),
    feedbackItems: arr(d.feedbackItems), radarData: arr(d.radarData),
    progressData: arr(d.progressData), comparisonData: arr(d.comparisonData),
    latestByTest: obj(d.latestByTest),
    testDistribution: obj(d.testDistribution), gradeStats: obj(d.gradeStats),
    topPerformers: arr(d.topPerformers).map(safeStudent),
    hasNoTestResults: Boolean(d.hasNoTestResults),
  };
};
