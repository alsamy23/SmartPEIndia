
/**
 * Utility for exporting content to PDF and Word
 */

import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';
import { toast } from '../services/toast';
import {
  BLOB_URL_LIFETIME_MS,
  PDF_RENDER_TIMEOUT_MS,
  choosePixelRatio,
  normalizeExportText,
  sanitizeExportFilename
} from '../utils/exportHelpers.ts';

export interface ExportPdfOptions {
  /** Plain-text content for the reliable text-PDF fallback. */
  fallbackText?: string;
  fallbackTitle?: string;
}

/** Trigger a blob download; keep the URL alive long enough for mobile
 *  browsers to actually start the download (150ms revocation cancelled
 *  downloads on phones). */
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    if (link.parentNode) document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, BLOB_URL_LIFETIME_MS);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_resolve, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${Math.round(ms / 1000)}s`)), ms)
    )
  ]);
}

/**
 * Reliable text-based PDF: no DOM rasterization, so it works on low-end
 * phones where canvas rendering of a 9-page lesson plan fails/hangs.
 */
export const exportTextToPdf = (title: string, text: string, filename: string): boolean => {
  const clean = normalizeExportText(text);
  if (!clean) return false;
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      pdf.addPage();
      y = margin;
    }
  };

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(15);
  for (const line of pdf.splitTextToSize(title || 'SmartPE India', maxWidth)) {
    ensureSpace(8);
    pdf.text(line, margin, y);
    y += 8;
  }
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(100);
  ensureSpace(6);
  pdf.text('SmartPE India · Plan Smarter. Teach Better. · smartpeindia.app', margin, y);
  y += 8;
  pdf.setTextColor(30);
  pdf.setFontSize(11);

  for (const paragraph of clean.split('\n')) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      y += 3;
      continue;
    }
    // Short ALL-CAPS / heading-like lines render bold for scannability.
    const isHeading = trimmed.length <= 70 && trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed);
    pdf.setFont('helvetica', isHeading ? 'bold' : 'normal');
    pdf.setFontSize(isHeading ? 12 : 11);
    for (const line of pdf.splitTextToSize(trimmed, maxWidth)) {
      ensureSpace(6);
      pdf.text(line, margin, y);
      y += 6;
    }
    y += 1.5;
  }

  downloadBlob(pdf.output('blob'), sanitizeExportFilename(filename, 'pdf'));
  return true;
};

export const exportToPdf = async (
  element: HTMLElement | null,
  filename: string,
  options: ExportPdfOptions = {}
): Promise<boolean> => {
  const safeFilename = sanitizeExportFilename(filename, 'pdf');
  const fallbackText = normalizeExportText(
    options.fallbackText || element?.innerText || element?.textContent || ''
  );
  const fallbackTitle = options.fallbackTitle || safeFilename.replace(/\.pdf$/i, '').replace(/_/g, ' ');

  if (!element) {
    if (fallbackText && exportTextToPdf(fallbackTitle, fallbackText, safeFilename)) {
      toast.success('PDF downloaded.');
      return true;
    }
    toast.error('Nothing to download yet. Generate the plan first, then tap Download PDF again.');
    return false;
  }

  try {
    const rect = element.getBoundingClientRect();
    const width = Math.max(element.scrollWidth, rect.width, 1);
    const height = Math.max(element.scrollHeight, rect.height, 1);
    // html-to-image (not html2canvas) for Tailwind v4 oklch support.
    // Bounded pixel ratio: pixelRatio 2 on a tall plan exceeds mobile
    // canvas limits and the export silently died on phones.
    const imgData = await withTimeout(
      htmlToImage.toJpeg(element, {
        quality: 0.92,
        backgroundColor: '#ffffff',
        pixelRatio: choosePixelRatio(width, height),
        cacheBust: false,
        // Web-font embedding fetches cross-origin CSS and can fail the
        // whole render on mobile; system fonts in PDF are acceptable.
        skipFonts: true,
        imagePlaceholder:
          'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
        filter: (node: HTMLElement) => {
          if (node.classList?.contains('print:hidden')) return false;
          // Cross-origin images taint/fail canvas export; data/blob and
          // same-origin images (lesson diagrams) are kept.
          if (node.tagName === 'IMG') {
            const src = (node as HTMLImageElement).src || '';
            return (
              src.startsWith('data:') ||
              src.startsWith('blob:') ||
              src.startsWith(window.location.origin)
            );
          }
          return true;
        }
      }),
      PDF_RENDER_TIMEOUT_MS,
      'PDF render'
    );

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const img = new Image();
    await withTimeout(
      new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load rendered image for PDF export'));
        img.src = imgData;
      }),
      10000,
      'PDF image load'
    );

    const margin = 10;
    const imgWidth = pdfWidth - margin * 2;
    const imgHeight = (img.height * imgWidth) / img.width;
    let heightLeft = imgHeight;
    let position = margin;
    pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight - margin * 2;
    while (heightLeft > 0) {
      position = heightLeft - imgHeight + margin;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', margin, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight - margin * 2;
    }

    downloadBlob(pdf.output('blob'), safeFilename);
    toast.success('PDF downloaded.');
    return true;
  } catch (err: any) {
    console.error('PDF canvas export failed, using text PDF fallback:', err);
    // Never leave the teacher with nothing: text PDF from plan content.
    try {
      if (fallbackText && exportTextToPdf(fallbackTitle, fallbackText, safeFilename)) {
        toast.success('PDF downloaded (simple text format).');
        return true;
      }
    } catch (fallbackErr) {
      console.error('Text PDF fallback failed:', fallbackErr);
    }
    toast.error('PDF download failed. Please tap Print, or try Download PDF again.');
    return false;
  }
};

export const exportToWord = (htmlContent: string, filename: string): boolean => {
  try {
    if (!htmlContent?.trim()) {
      toast.error('Nothing to download yet. Generate the plan first, then try again.');
      return false;
    }
    const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword' });
    downloadBlob(blob, sanitizeExportFilename(filename, 'doc'));
    toast.success('Word file downloaded.');
    return true;
  } catch (err) {
    console.error('Word export failed:', err);
    toast.error('Word download failed. Please try again, or use Download PDF.');
    return false;
  }
};

/**
 * Escapes text according to iCalendar RFC 5545 specifications
 */
const escapeIcsText = (str: string | undefined | null): string => {
  if (!str) return '';
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
};

/**
 * Formats a Date object to iCalendar DATE format (YYYYMMDD)
 */
const formatIcsDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
};

/**
 * Formats a Date object to iCalendar UTC timestamp (YYYYMMDDTHHMMSSZ)
 */
const formatIcsDateTimeUtc = (date: Date): string => {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  const s = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${h}${min}${s}Z`;
};

/**
 * Parses academic year and dates string to determine valid start and end dates
 */
const resolveWeekDates = (
  weekDatesStr: string | undefined,
  monthName: string,
  weekNumber: number,
  academicYearStr?: string,
  baseStartDateStr?: string
): { startDate: Date; endDate: Date } => {
  // Determine base starting year
  let startYear = new Date().getFullYear();
  if (baseStartDateStr) {
    const parsed = new Date(baseStartDateStr);
    if (!isNaN(parsed.getFullYear())) {
      startYear = parsed.getFullYear();
    }
  } else if (academicYearStr) {
    const yearMatch = academicYearStr.match(/\b(20\d\d)\b/);
    if (yearMatch) {
      startYear = parseInt(yearMatch[1], 10);
    }
  }

  // Month map
  const monthMap: Record<string, number> = {
    jan: 0, january: 0,
    feb: 1, february: 1,
    mar: 2, march: 2,
    apr: 3, april: 3,
    may: 4,
    jun: 5, june: 5,
    jul: 6, july: 6,
    aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    oct: 9, october: 9,
    nov: 10, november: 10,
    dec: 11, december: 11,
  };

  // Check if month is in the second half of Indian academic year (Jan-Mar)
  const normalizedMonth = (monthName || '').toLowerCase().trim();
  let monthIdx = 3; // Default to April
  for (const [key, idx] of Object.entries(monthMap)) {
    if (normalizedMonth.includes(key)) {
      monthIdx = idx;
      break;
    }
  }

  const effectiveYear = monthIdx < 3 ? startYear + 1 : startYear;

  // Attempt to extract start and end day from weekDatesStr (e.g. "01 Apr - 05 Apr" or "01.04.2026 - 05.04.2026")
  if (weekDatesStr) {
    // Check for DD.MM.YYYY or YYYY-MM-DD
    const isoMatches = weekDatesStr.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/g);
    if (isoMatches && isoMatches.length >= 1) {
      const s = new Date(isoMatches[0]);
      let e = isoMatches.length >= 2 ? new Date(isoMatches[1]) : new Date(s.getTime() + 5 * 86400000);
      e = new Date(e.getTime() + 86400000); // DTEND is non-inclusive
      return { startDate: s, endDate: e };
    }

    // Check for "01 Apr - 05 Apr" or "1 - 5 Apr" or "15 Aug"
    const rangeMatch = weekDatesStr.match(/(\d{1,2})\s*([A-Za-z]+)?\s*[-–to]+\s*(\d{1,2})\s*([A-Za-z]+)?/);
    if (rangeMatch) {
      const startDay = parseInt(rangeMatch[1], 10);
      const startMonthStr = (rangeMatch[2] || monthName || '').toLowerCase().trim();
      let startMIdx = monthIdx;
      for (const [k, idx] of Object.entries(monthMap)) {
        if (startMonthStr.includes(k)) {
          startMIdx = idx;
          break;
        }
      }
      const sYear = startMIdx < 3 ? startYear + 1 : startYear;

      const endDay = parseInt(rangeMatch[3], 10);
      const endMonthStr = (rangeMatch[4] || rangeMatch[2] || monthName || '').toLowerCase().trim();
      let endMIdx = startMIdx;
      for (const [k, idx] of Object.entries(monthMap)) {
        if (endMonthStr.includes(k)) {
          endMIdx = idx;
          break;
        }
      }
      const eYear = endMIdx < 3 ? startYear + 1 : startYear;

      const startDate = new Date(sYear, startMIdx, startDay);
      // DTEND is exclusive for VALUE=DATE in RFC 5545, so end day + 1
      const endDate = new Date(eYear, endMIdx, endDay + 1);
      if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
        return { startDate, endDate };
      }
    }
  }

  // Fallback: calculate standard week block based on weekNumber from April 1st
  const baseStart = baseStartDateStr ? new Date(baseStartDateStr) : new Date(startYear, 3, 1);
  const weekOffset = Math.max(0, (weekNumber || 1) - 1);
  const calculatedStart = new Date(baseStart.getTime() + weekOffset * 7 * 86400000);
  const calculatedEnd = new Date(calculatedStart.getTime() + 6 * 86400000); // Mon-Fri/Sat exclusive

  return { startDate: calculatedStart, endDate: calculatedEnd };
};

/**
 * Export 40-week mapped curriculum yearly plan to standard iCalendar (.ics) format
 */
export const exportYearlyPlanToIcs = (
  plan: any,
  options?: {
    term1Focus?: string;
    term2Focus?: string;
    startDate?: string;
    filename?: string;
  }
) => {
  if (!plan || !plan.terms || !Array.isArray(plan.terms) || plan.terms.length === 0) {
    toast.error("No yearly plan curriculum available to export.");
    return;
  }

  const now = new Date();
  const dtStamp = formatIcsDateTimeUtc(now);
  const grade = plan.grade || 'All';
  const board = plan.board || 'CBSE';
  const academicYear = plan.academicYear || `${now.getFullYear()}-${now.getFullYear() + 1}`;
  const calName = `PE Yearly Plan - Grade ${grade} (${board})`;
  const calDesc = `Mapped 40-week physical education curriculum syllabus for Grade ${grade} (${board}) - Academic Session ${academicYear}`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SmartPE//PE Yearly Curriculum Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
    `X-WR-CALDESC:${escapeIcsText(calDesc)}`,
    'X-WR-TIMEZONE:Asia/Kolkata',
  ];

  let eventCount = 0;

  plan.terms.forEach((term: any, tIdx: number) => {
    const termName = term.termName || `Term ${tIdx + 1}`;
    const termFocus = tIdx === 0 ? (options?.term1Focus || 'Term 1 Core Skills') : (options?.term2Focus || 'Term 2 Team Games');

    term.months?.forEach((month: any) => {
      const monthName = month.monthName || '';

      month.weeks?.forEach((week: any) => {
        eventCount++;
        const weekNum = week.weekNumber || eventCount;
        const status = week.status || 'Instructional';
        const topic = week.topic || (status === 'Instructional' ? 'Physical Education Session' : status);
        const details = week.details || '';

        const { startDate, endDate } = resolveWeekDates(
          week.dates,
          monthName,
          weekNum,
          academicYear,
          options?.startDate || plan.startDate
        );

        const dtStartStr = formatIcsDate(startDate);
        const dtEndStr = formatIcsDate(endDate);
        const uid = `smartpe-pe-grade${grade}-t${tIdx + 1}-w${weekNum}-${dtStartStr}@smartpe.education`;

        // Rich description with educational metadata
        const descriptionLines = [
          `GRADE: Class ${grade} (${board})`,
          `TERM: ${termName}`,
          `MONTH: ${monthName}`,
          `WEEK: Week ${weekNum}`,
          `STATUS: ${status}`,
          `TOPIC: ${topic}`,
          `DISCIPLINE/FOCUS: ${termFocus}`,
          details ? `PEDAGOGICAL DETAILS: ${details}` : '',
          'ORGANIZATION: SmartPE Physical Education Academic Curriculum'
        ].filter(Boolean);

        const summary = status === 'Instructional'
          ? `PE [Gr ${grade}] Wk ${weekNum}: ${topic}`
          : `[${status.toUpperCase()}] PE Gr ${grade} Wk ${weekNum}: ${topic}`;

        lines.push('BEGIN:VEVENT');
        lines.push(`UID:${uid}`);
        lines.push(`DTSTAMP:${dtStamp}`);
        lines.push(`DTSTART;VALUE=DATE:${dtStartStr}`);
        lines.push(`DTEND;VALUE=DATE:${dtEndStr}`);
        lines.push(`SUMMARY:${escapeIcsText(summary)}`);
        lines.push(`DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`);
        lines.push(`STATUS:CONFIRMED`);
        lines.push(`TRANSP:${status === 'Holiday' ? 'TRANSPARENT' : 'OPAQUE'}`);
        lines.push(`CATEGORIES:${escapeIcsText(`Physical Education,Curriculum,Grade ${grade},${status}`)}`);
        lines.push(`LOCATION:${escapeIcsText('School Sports Ground / Gymnasium')}`);
        lines.push('END:VEVENT');
      });
    });
  });

  lines.push('END:VCALENDAR');

  const icsContent = lines.join('\r\n');
  const safeFilename = options?.filename || `PE_Yearly_Plan_Grade${grade}_${board}_40Weeks.ics`;

  try {
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeFilename;
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, BLOB_URL_LIFETIME_MS);
    console.log(`Calendar .ics export completed with ${eventCount} curriculum events.`);
  } catch (err) {
    console.error("Calendar .ics export failed:", err);
    toast.error("Failed to export calendar (.ics) file.");
  }
};

export const printElement = (element: HTMLElement | null) => {
   if (!element) return;
   window.print();
};
