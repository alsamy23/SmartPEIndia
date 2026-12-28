// Indian academic year runs April–March.
// Apr–Dec: YYYY–YYYY+1 · Jan–Mar: YYYY-1–YYYY
export function getAcademicYearStart(date: Date = new Date()): number {
  const year = date.getFullYear();
  return date.getMonth() >= 3 ? year : year - 1; // month 3 = April
}

export function getAcademicYearLabel(date: Date = new Date()): string {
  const start = getAcademicYearStart(date);
  return `${start}–${start + 1}`;
}

export function getAcademicYearShort(date: Date = new Date()): string {
  const start = getAcademicYearStart(date);
  return `${start}-${String(start + 1).slice(2)}`;
}
