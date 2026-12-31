import React from 'react';
import type { RecordFileSpread, StudentCoverDetails } from './recordFileTypes.ts';
import { RecordFileDiagram } from './recordFileDiagrams.tsx';

const PRINT_CSS = `
@media print {
  @page {
    size: A4 landscape;
    margin: 7mm 8mm;
  }
  footer,
  .rf-screen-only {
    display: none !important;
  }
  #record-file-print-root {
    display: block !important;
    width: 100% !important;
    background: #ffffff !important;
    color: #0D2B52 !important;
  }
  .rf-print-spread {
    display: flex !important;
    flex-direction: column !important;
    justify-content: space-between !important;
    width: 100% !important;
    min-height: 192mm !important;
    background: #ffffff !important;
    page-break-after: always !important;
    break-after: page !important;
    box-sizing: border-box !important;
  }
  .rf-print-spread:last-child {
    page-break-after: auto !important;
    break-after: auto !important;
  }
  .rf-print-header {
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    border-bottom: 1.5px solid #D4A017 !important;
    padding-bottom: 2mm !important;
    margin-bottom: 2.5mm !important;
    font-size: 7.5pt !important;
    font-weight: 700 !important;
    color: #0D2B52 !important;
  }
  .rf-print-student {
    border: 1px solid #0D2B52 !important;
    border-radius: 3px !important;
    padding: 1.8mm 3mm !important;
    margin-bottom: 2.5mm !important;
    font-size: 8pt !important;
    font-weight: 700 !important;
    color: #0D2B52 !important;
    background: #f8fafc !important;
    break-inside: avoid !important;
  }
  .rf-print-cols {
    display: flex !important;
    flex-direction: row !important;
    gap: 5mm !important;
    align-items: flex-start !important;
    flex: 1 1 auto !important;
  }
  .rf-print-left {
    width: 55% !important;
    font-size: 7.2pt !important;
    line-height: 1.3 !important;
    color: #1e293b !important;
    padding-right: 2mm !important;
    border-right: 0.75px solid #cbd5e1 !important;
    box-sizing: border-box !important;
  }
  .rf-print-right {
    width: 45% !important;
    box-sizing: border-box !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
  .rf-print-block,
  .rf-print-spread table,
  .rf-print-spread tr,
  .rf-print-diagram-box {
    break-inside: avoid !important;
    page-break-inside: avoid !important;
  }
  .rf-print-spread table {
    width: 100% !important;
    border-collapse: collapse !important;
    margin: 1.5mm 0 2mm 0 !important;
    font-size: 6.4pt !important;
  }
  .rf-print-spread th {
    background: #0D2B52 !important;
    color: #ffffff !important;
    padding: 1mm 1.5mm !important;
    border: 0.5px solid #0D2B52 !important;
    text-align: left !important;
    font-weight: 700 !important;
  }
  .rf-print-spread td {
    padding: 0.9mm 1.5mm !important;
    border: 0.5px solid #94a3b8 !important;
    vertical-align: top !important;
    min-height: 4mm !important;
  }
  .rf-print-footer {
    text-align: center !important;
    font-size: 7.2pt !important;
    color: #475569 !important;
    padding-top: 2mm !important;
    border-top: 0.5px solid #cbd5e1 !important;
    margin-top: 2.5mm !important;
  }
  .rf-print-diagram-box svg {
    width: 100% !important;
    height: auto !important;
    max-height: 118mm !important;
    display: block !important;
  }
}
`;

export interface RecordFilePrintSheetsProps {
  spreads: RecordFileSpread[];
  cover: StudentCoverDetails;
  observations: Record<string, string>;
  isExample: boolean;
}

export const RecordFilePrintSheets: React.FC<RecordFilePrintSheetsProps> = ({
  spreads,
  cover,
  observations,
  isExample
}) => {
  const sName = !isExample && cover.studentName.trim() ? cover.studentName.trim() : '____________________';
  const sClass = !isExample && cover.className.trim() ? cover.className.trim() : '________';
  const sRoll = !isExample && cover.rollNo.trim() ? cover.rollNo.trim() : '________';
  const sSchool = !isExample && cover.schoolName.trim() ? cover.schoolName.trim() : '________________________';

  return (
    <>
      <style>{PRINT_CSS}</style>
      <div id="record-file-print-root" className="hidden print:block" aria-hidden="true">
        {spreads.map((sp, idx) => (
          <section key={sp.id} className="rf-print-spread">
            <div>
              {/* Small print header */}
              <div className="rf-print-header">
                <span>SMART PE INDIA · Plan Smarter. Teach Better. · Your Digital PE Department</span>
                {isExample && <span>Preview only sample — not saved</span>}
              </div>

              {/* First print page ONLY: student cover details */}
              {idx === 0 && (
                <div className="rf-print-student">
                  Student Name: {sName} &nbsp;&nbsp; Class: {sClass} &nbsp;&nbsp; Roll No: {sRoll} &nbsp;&nbsp; School: {sSchool}
                </div>
              )}

              {/* Side-by-side 55% writing / 45% image */}
              <div className="rf-print-cols">
                <div className="rf-print-left space-y-1.5">
                  <div>
                    <h2 className="text-sm font-black text-[#0D2B52] leading-tight">{sp.title}</h2>
                    <p className="text-[7pt] font-bold text-[#D4A017]">{sp.subtitle}</p>
                  </div>

                  <div className="rf-print-block">
                    <p className="font-bold text-[#0D2B52]">1. Aim:</p>
                    <p>{sp.aim}</p>
                  </div>

                  <div className="rf-print-block">
                    <p className="font-bold text-[#0D2B52]">2. Equipment Required:</p>
                    <ul className="list-disc pl-4">
                      {sp.equipment.map((eq, i) => (
                        <li key={i}>{eq}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rf-print-block">
                    <p className="font-bold text-[#0D2B52]">3. Procedure:</p>
                    <ol className="list-decimal pl-4">
                      {sp.procedure.map((st, i) => (
                        <li key={i}>{st}</li>
                      ))}
                    </ol>
                  </div>

                  {(sp.formulas?.length || sp.scoringNotes?.length || sp.normsTables?.length) ? (
                    <div>
                      <p className="font-bold text-[#0D2B52]">
                        4. {sp.scoringHeading || 'Scoring, Formula, or Norms Table'}:
                      </p>
                      {sp.formulas?.map((f, i) => (
                        <p key={i} className="font-bold">
                          {f.label}: {f.expression}
                          {f.note ? ` (${f.note})` : ''}
                        </p>
                      ))}
                      {sp.scoringNotes?.map((n, i) => (
                        <p key={i}>• {n}</p>
                      ))}
                      {sp.normsTables?.map((tbl, ti) => (
                        <div key={ti} className="rf-print-block">
                          {tbl.title && <p className="font-bold mt-1">{tbl.title}</p>}
                          <table>
                            <thead>
                              <tr>
                                {tbl.headers.map((h, hi) => (
                                  <th key={hi}>{h}</th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {tbl.rows.map((r, ri) => (
                                <tr key={ri}>
                                  {r.map((c, ci) => (
                                    <td key={ci}>{c}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {tbl.footnote && <p className="italic text-[6pt]">{tbl.footnote}</p>}
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {sp.observationTable && (
                    <div className="rf-print-block">
                      <p className="font-bold text-[#0D2B52]">5. Observation Table:</p>
                      <table>
                        <thead>
                          <tr>
                            {sp.observationTable.columns.map((col) => (
                              <th key={col.key}>
                                {col.unit ? `${col.label} (${col.unit})` : col.label}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {sp.observationTable.rowLabels.map((rl, rIdx) => (
                            <tr key={rIdx}>
                              {sp.observationTable!.columns.map((col, cIdx) => (
                                <td key={col.key}>
                                  {cIdx === 0
                                    ? rl
                                    : isExample
                                    ? '\u00A0'
                                    : observations[`${sp.id}__${rIdx}__${col.key}`] || '\u00A0'}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="rf-print-block">
                    <p className="font-bold text-[#0D2B52]">6. Result and Conclusion:</p>
                    {sp.resultLines.map((rl, i) => (
                      <p key={i}>{rl}</p>
                    ))}
                  </div>

                  {sp.showBenefits && (
                    <div className="rf-print-block">
                      {sp.mergedDiseaseBenefits && sp.mergedDiseaseBenefits.length > 0 ? (
                        <>
                          <p className="font-bold text-[#0D2B52]">7. Benefits (By Selected Lifestyle Disease):</p>
                          {sp.mergedDiseaseBenefits.map((blk, bi) => (
                            <div key={bi} className="mt-0.5">
                              <p className="font-bold">For {blk.diseaseName}:</p>
                              <ul className="list-disc pl-4">
                                {blk.benefits.map((b, i) => (
                                  <li key={i}>{b}</li>
                                ))}
                              </ul>
                            </div>
                          ))}
                        </>
                      ) : sp.benefits?.length ? (
                        <>
                          <p className="font-bold text-[#0D2B52]">7. Benefits:</p>
                          <ul className="list-disc pl-4">
                            {sp.benefits.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </>
                      ) : null}
                    </div>
                  )}

                  {sp.safetyAndContraindications?.length ? (
                    <div className="rf-print-block">
                      <p className="font-bold text-[#0D2B52]">8. Safety and Contraindications:</p>
                      <ul className="list-disc pl-4">
                        {sp.safetyAndContraindications.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="rf-print-block">
                    <p className="font-bold text-[#0D2B52]">9. Viva Points:</p>
                    <ol className="list-decimal pl-4">
                      {sp.vivaPoints.map((vp, i) => (
                        <li key={i}>
                          <strong>{vp.q}</strong> {vp.a}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                {/* Right 45%: Diagram, caption, draw notes, teacher check */}
                <div className="rf-print-right">
                  <div className="rf-print-diagram-box border border-[#0D2B52] rounded p-1.5 bg-white">
                    <RecordFileDiagram diagram={sp.diagram} />
                  </div>
                  <p className="font-bold text-[#0D2B52] text-[8pt] mt-2">{sp.diagram.caption}</p>
                  <div className="mt-2 border-t border-slate-300 pt-1.5 text-[7pt] text-slate-800">
                    <p className="font-bold text-[#0D2B52]">What to draw or paste in record file:</p>
                    <ul className="list-disc pl-4 mt-0.5 space-y-0.5">
                      {sp.diagram.drawInstructions.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-4 pt-2 border-t border-[#D4A017] text-[7.8pt] font-bold text-[#0D2B52]">
                    Teacher Signature ___________________ &nbsp;&nbsp; Date __________
                  </div>
                </div>
              </div>
            </div>

            {/* Footer: page number only */}
            <div className="rf-print-footer">Page {idx + 1}</div>
          </section>
        ))}
      </div>
    </>
  );
};
