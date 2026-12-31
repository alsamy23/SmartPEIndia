import { jsPDF } from 'jspdf';
import type { RecordFileSpread, SpreadTable, StudentCoverDetails } from './recordFileTypes.ts';

const NAVY: [number, number, number] = [13, 43, 82]; // #0D2B52
const GOLD: [number, number, number] = [212, 160, 23]; // #D4A017
const INK: [number, number, number] = [30, 41, 59];
const MUTED: [number, number, number] = [85, 98, 117];

/**
 * Normalises Unicode punctuation/math symbols so jsPDF built-in Helvetica (WinAnsi)
 * prints crisp, legible text with zero garbled glyphs.
 */
function pdfText(raw: string): string {
  return String(raw ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00F7/g, '/')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u00B0/g, ' deg')
    .replace(/\u00B2/g, '^2')
    .replace(/\u2082/g, '2')
    .replace(/\u2192/g, '->')
    .replace(/\u00B7/g, '|')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u00D8/g, 'Dia ')
    .replace(/\u2026/g, '...')
    .replace(/\u2713|\u2714/g, '[ok]')
    .replace(/\u25B2/g, '^')
    .replace(/\u25BC/g, 'v')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ');
}

async function svgElementToPngDataUrl(svgEl: SVGSVGElement): Promise<string | null> {
  try {
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '1200');
    clone.setAttribute('height', '840');
    clone.removeAttribute('class');

    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const image = new Image();
        image.decoding = 'async';
        image.onload = () => resolve(image);
        image.onerror = (err) => reject(err);
        image.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 840;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}

export interface ExportRecordFilePdfOptions {
  spreads: RecordFileSpread[];
  cover: StudentCoverDetails;
  observations: Record<string, string>;
  selectedGame: string;
  isExample: boolean;
}

export async function generateRecordFileSpreadsPdf(options: ExportRecordFilePdfOptions): Promise<void> {
  const { spreads, cover, observations, selectedGame, isExample } = options;
  if (!spreads.length) return;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = 297;
  const pageH = 210;
  const marginX = 9;
  const leftX = marginX;
  const leftW = 152;
  const rightX = 167;
  const rightW = 121;
  const maxY = 197;

  // Rasterise every unique diagram SVG from the mounted print root (no raw HTML injection)
  const pngCache = new Map<string, string | null>();
  const printRoot = typeof document !== 'undefined' ? document.getElementById('record-file-print-root') : null;
  for (const sp of spreads) {
    const key = sp.diagram.diagramKey;
    if (pngCache.has(key)) continue;
    const svgEl =
      (printRoot?.querySelector(`svg[data-diagram-key="${CSS.escape(key)}"]`) as SVGSVGElement | null) ??
      (typeof document !== 'undefined'
        ? (document.querySelector(`svg[data-diagram-key="${CSS.escape(key)}"]`) as SVGSVGElement | null)
        : null);
    pngCache.set(key, svgEl ? await svgElementToPngDataUrl(svgEl) : null);
  }

  let totalPageCount = 0;

  const drawPageChrome = (isFirstOverallPage: boolean) => {
    totalPageCount += 1;
    // Small brand header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...NAVY);
    doc.text(
      'SMART PE INDIA  |  Plan Smarter. Teach Better.  |  Your Digital PE Department',
      marginX,
      8.2
    );
    if (isExample) {
      doc.setTextColor(...GOLD);
      doc.text('PREVIEW ONLY SAMPLE - NOT SAVED', pageW - marginX, 8.2, { align: 'right' });
    }
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.5);
    doc.line(marginX, 10, pageW - marginX, 10);

    // First print page ONLY: student cover line
    let contentStartY = 14.5;
    if (isFirstOverallPage) {
      const sName = !isExample && cover.studentName.trim() ? pdfText(cover.studentName.trim()) : '______________________';
      const sClass = !isExample && cover.className.trim() ? pdfText(cover.className.trim()) : '________';
      const sRoll = !isExample && cover.rollNo.trim() ? pdfText(cover.rollNo.trim()) : '________';
      const sSchool = !isExample && cover.schoolName.trim() ? pdfText(cover.schoolName.trim()) : '__________________________';
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(...NAVY);
      doc.setLineWidth(0.25);
      doc.roundedRect(marginX, 11.8, pageW - marginX * 2, 7.2, 1.2, 1.2, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...NAVY);
      doc.text(
        `Student Name: ${sName}   Class: ${sClass}   Roll No: ${sRoll}   School: ${sSchool}`,
        marginX + 2.5,
        16.4
      );
      contentStartY = 22.5;
    }

    // Subtle vertical divider between writing (left 55%) and image (right 45%)
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.line(164, contentStartY - 1, 164, maxY);

    // Footer: page number ONLY
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(`Page ${totalPageCount}`, pageW / 2, pageH - 5.5, { align: 'center' });

    return contentStartY;
  };

  const drawRightDiagramPanel = (sp: RecordFileSpread, startY: number, isContinuation: boolean) => {
    let ry = startY;
    const png = pngCache.get(sp.diagram.diagramKey) ?? null;

    if (isContinuation) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(...MUTED);
      doc.text(pdfText(`${sp.diagram.figNumber} (continued reference)`), rightX, ry + 3);
      ry += 6;
    }

    const imgW = rightW;
    const imgH = (imgW * 420) / 600; // 84.7 mm
    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.4);
    doc.rect(rightX, ry, imgW, imgH);
    if (png) {
      doc.addImage(png, 'PNG', rightX + 0.5, ry + 0.5, imgW - 1, imgH - 1);
    } else {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...NAVY);
      doc.text(pdfText(sp.diagram.caption), rightX + imgW / 2, ry + imgH / 2, { align: 'center', maxWidth: imgW - 8 });
    }
    ry += imgH + 4.5;

    // Caption
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.3);
    doc.setTextColor(...NAVY);
    const capLines = doc.splitTextToSize(pdfText(sp.diagram.caption), rightW);
    doc.text(capLines, rightX, ry);
    ry += capLines.length * 3.7 + 3;

    // What to draw or paste box
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...NAVY);
    doc.text('What to draw or paste in record file:', rightX, ry);
    ry += 3.6;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...INK);
    for (const line of sp.diagram.drawInstructions) {
      const wrapped = doc.splitTextToSize(pdfText(`- ${line}`), rightW - 2);
      if (ry + wrapped.length * 3.2 > maxY - 12) break;
      doc.text(wrapped, rightX + 1, ry);
      ry += wrapped.length * 3.2 + 0.8;
    }

    // Teacher signature line anchored near bottom of right column
    const sigY = maxY - 5;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.35);
    doc.line(rightX, sigY - 5, rightX + rightW, sigY - 5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(...NAVY);
    doc.text('Teacher Signature ___________________   Date __________', rightX, sigY);
  };

  const renderTable = (
    tbl: SpreadTable,
    y: number,
    ensureSpace: (needed: number) => number,
    fontSize: number
  ): number => {
    const colCount = tbl.headers.length;
    const colW = leftW / colCount;
    const lineH = fontSize * 0.44 + 0.5;

    const measureRow = (cells: string[], isHeader: boolean) => {
      doc.setFont('helvetica', isHeader ? 'bold' : 'normal');
      doc.setFontSize(fontSize - (isHeader ? 0.2 : 0.3));
      let maxLines = 1;
      const wrapped = cells.map((c) => {
        const lines = doc.splitTextToSize(pdfText(c), colW - 2.2) as string[];
        if (lines.length > maxLines) maxLines = lines.length;
        return lines;
      });
      return { wrapped, h: Math.max(4.4, maxLines * lineH + 1.8) };
    };

    const headerM = measureRow(tbl.headers, true);
    const bodyM = tbl.rows.map((r) => measureRow(r, false));
    const titleH = tbl.title ? 3.8 : 0;
    const totalH = titleH + headerM.h + bodyM.reduce((s, r) => s + r.h, 0) + (tbl.footnote ? 3.6 : 0) + 1.5;

    // Avoid cutting a table across pages whenever it fits cleanly on a new page
    if (y + totalH > maxY && totalH < maxY - 26) {
      y = ensureSpace(totalH);
    } else {
      y = ensureSpace(titleH + headerM.h + (bodyM[0]?.h || 5));
    }

    if (tbl.title) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSize - 0.1);
      doc.setTextColor(...NAVY);
      doc.text(pdfText(tbl.title), leftX, y + 2.6);
      y += titleH;
    }

    const drawHeaderRow = () => {
      doc.setFillColor(...NAVY);
      doc.rect(leftX, y, leftW, headerM.h, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fontSize - 0.2);
      doc.setTextColor(255, 255, 255);
      headerM.wrapped.forEach((lines, ci) => {
        doc.text(lines, leftX + ci * colW + 1.1, y + 2.9);
      });
      y += headerM.h;
    };

    drawHeaderRow();

    for (const row of bodyM) {
      if (y + row.h > maxY) {
        y = ensureSpace(headerM.h + row.h);
        drawHeaderRow();
      }
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.18);
      doc.rect(leftX, y, leftW, row.h);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(fontSize - 0.3);
      doc.setTextColor(...INK);
      row.wrapped.forEach((lines, ci) => {
        if (ci > 0) doc.line(leftX + ci * colW, y, leftX + ci * colW, y + row.h);
        doc.text(lines, leftX + ci * colW + 1.1, y + 2.8);
      });
      y += row.h;
    }

    if (tbl.footnote && y + 3.5 <= maxY) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(fontSize - 0.7);
      doc.setTextColor(...MUTED);
      const fn = doc.splitTextToSize(pdfText(tbl.footnote), leftW);
      doc.text(fn, leftX, y + 2.7);
      y += fn.length * 2.8 + 0.5;
    }

    return y + 1.8;
  };

  spreads.forEach((sp, spIdx) => {
    if (spIdx > 0) doc.addPage('a4', 'landscape');
    let y = drawPageChrome(spIdx === 0);
    drawRightDiagramPanel(sp, y, false);

    // Choose compact font scale for dense spreads (e.g., spreads with large norms tables)
    const tableRowCount =
      (sp.normsTables?.reduce((sum, t) => sum + t.rows.length, 0) || 0) +
      (sp.observationTable?.rowLabels.length || 0);
    const fs = tableRowCount > 12 ? 6.4 : tableRowCount > 6 ? 6.8 : 7.2;
    const lh = fs * 0.43 + 0.55;

    const ensureSpace = (needed: number): number => {
      if (y + needed <= maxY) return y;
      doc.addPage('a4', 'landscape');
      const nextY = drawPageChrome(false);
      drawRightDiagramPanel(sp, nextY, true);
      return nextY;
    };

    const drawHeading = (label: string) => {
      y = ensureSpace(8);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(fs + 0.35);
      doc.setTextColor(...NAVY);
      doc.text(pdfText(label), leftX, y + 2.6);
      y += 3.6;
    };

    const drawLines = (text: string, indent = 0, bold = false) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(fs);
      doc.setTextColor(...INK);
      const wrapped = doc.splitTextToSize(pdfText(text), leftW - indent) as string[];
      for (const line of wrapped) {
        y = ensureSpace(lh + 0.5);
        doc.text(line, leftX + indent, y + 2.3);
        y += lh;
      }
    };

    // Title block
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...NAVY);
    const titleLines = doc.splitTextToSize(pdfText(sp.title), leftW) as string[];
    doc.text(titleLines, leftX, y + 3.2);
    y += titleLines.length * 4.3 + 0.4;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.1);
    doc.setTextColor(...GOLD);
    const subLines = doc.splitTextToSize(pdfText(sp.subtitle), leftW) as string[];
    doc.text(subLines, leftX, y + 2.2);
    y += subLines.length * 3.1 + 1.5;

    doc.setDrawColor(...NAVY);
    doc.setLineWidth(0.3);
    doc.line(leftX, y, leftX + leftW, y);
    y += 2;

    // 1. Aim
    drawHeading('1. Aim:');
    drawLines(sp.aim);
    y += 1;

    // 2. Equipment Required
    drawHeading('2. Equipment Required:');
    sp.equipment.forEach((eq) => drawLines(`- ${eq}`, 1.5));
    y += 1;

    // 3. Procedure
    drawHeading('3. Procedure:');
    sp.procedure.forEach((step, idx) => drawLines(`${idx + 1}. ${step}`, 1.5));
    y += 1;

    // 4. Scoring, Formula, or Norms Table
    if (sp.formulas?.length || sp.scoringNotes?.length || sp.normsTables?.length) {
      drawHeading(`4. ${sp.scoringHeading || 'Scoring, Formula, or Norms Table'}:`);
      sp.formulas?.forEach((f) => {
        drawLines(`${f.label}: ${f.expression}`, 1.5, true);
        if (f.note) drawLines(f.note, 3);
      });
      sp.scoringNotes?.forEach((note) => drawLines(`- ${note}`, 1.5));
      sp.normsTables?.forEach((tbl) => {
        y = renderTable(tbl, y + 0.6, ensureSpace, fs);
      });
      y += 0.5;
    }

    // 5. Observation Table (blank unless user typed; never demo data)
    if (sp.observationTable) {
      drawHeading('5. Observation Table:');
      const obs = sp.observationTable;
      const obsTable: SpreadTable = {
        title: obs.title,
        headers: obs.columns.map((c) => (c.unit ? `${c.label} (${c.unit})` : c.label)),
        rows: obs.rowLabels.map((rowLbl, rIdx) =>
          obs.columns.map((col, cIdx) => {
            if (cIdx === 0) return rowLbl;
            if (isExample) return '';
            return observations[`${sp.id}__${rIdx}__${col.key}`] || '';
          })
        ),
        footnote: obs.note
      };
      y = renderTable(obsTable, y + 0.4, ensureSpace, fs);
    }

    // 6. Result and Conclusion
    drawHeading('6. Result and Conclusion:');
    sp.resultLines.forEach((rl) => drawLines(rl));
    y += 1;

    // 7. Benefits (Yoga and Practical 3 game skills ONLY)
    if (sp.showBenefits) {
      if (sp.mergedDiseaseBenefits && sp.mergedDiseaseBenefits.length > 0) {
        drawHeading('7. Benefits (Separate by Selected Lifestyle Disease):');
        sp.mergedDiseaseBenefits.forEach((blk) => {
          drawLines(`For ${blk.diseaseName}:`, 1, true);
          blk.benefits.forEach((b) => drawLines(`- ${b}`, 2.5));
        });
      } else if (sp.benefits && sp.benefits.length > 0) {
        drawHeading('7. Benefits:');
        sp.benefits.forEach((b) => drawLines(`- ${b}`, 1.5));
      }
      y += 1;
    }

    // 8. Safety and Contraindications
    if (sp.safetyAndContraindications?.length) {
      drawHeading('8. Safety and Contraindications:');
      sp.safetyAndContraindications.forEach((item) => drawLines(`- ${item}`, 1.5));
      y += 1;
    }

    // 9. Viva Points (5 short Q&As)
    drawHeading('9. Viva Points:');
    sp.vivaPoints.forEach((vp, idx) => {
      drawLines(`Q${idx + 1}: ${vp.q}  Ans: ${vp.a}`, 1);
    });
  });

  const slug = selectedGame ? `-${selectedGame.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` : '';
  const suffix = isExample ? '-preview' : '';
  doc.save(`SmartPE-India-Record-File${slug}${suffix}.pdf`);
}
