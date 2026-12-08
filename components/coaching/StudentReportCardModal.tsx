import React, { useMemo, useRef, useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { toJpeg } from 'html-to-image';
import {
  X,
  Printer,
  Download,
  Loader2,
  Trophy,
  TrendingUp,
  Target,
  Activity,
  Video,
  Award,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { SPORT_TEMPLATES, CoachingSportId } from '../../services/academyService';
import { academicCoachingCloudService } from '../../services/academicCoachingCloudService';
import { localAcademyStore, StoredSkillAssessmentRecord } from '../../services/localAcademyStore';
import {
  buildStudentReportCardData,
  collectLocalPhysicalFitnessRecords,
  ReportCardDeltaItem,
} from '../../services/studentReportCardService';
import type { PlayerProfileData } from '../../services/academyService';
import { showToast } from '../../services/toast';

interface StudentReportCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  player: PlayerProfileData;
  skillAssessments: StoredSkillAssessmentRecord[];
}

export const StudentReportCardModal: React.FC<StudentReportCardModalProps> = ({
  isOpen,
  onClose,
  player,
  skillAssessments,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [playingClipUrl, setPlayingClipUrl] = useState<string | null>(null);
  const [playingClipTitle, setPlayingClipTitle] = useState<string>('');

  useEffect(() => {
    return () => {
      if (playingClipUrl) {
        URL.revokeObjectURL(playingClipUrl);
      }
    };
  }, [playingClipUrl]);

  const reportData = useMemo(() => {
    const { saiAssessments, offlineFitnessResults } = collectLocalPhysicalFitnessRecords(
      player.id,
      player.name
    );
    return buildStudentReportCardData({
      player,
      skillAssessments,
      saiAssessments,
      offlineFitnessResults,
    });
  }, [player, skillAssessments]);

  if (!isOpen) return null;

  const program = academicCoachingCloudService.getLocalProgram();
  const academyName = program?.programName || 'SmartPE Sports Academy';
  const sportTemplate =
    SPORT_TEMPLATES[player.sport as CoachingSportId] || SPORT_TEMPLATES.football;

  const handlePlayLocalClip = async (item: ReportCardDeltaItem) => {
    if (!item.latestAssessmentId) return;
    try {
      const clip = await localAcademyStore.getVideoClip(item.latestAssessmentId);
      if (!clip) {
        showToast('Local video clip is not stored on this browser.', 'info');
        return;
      }
      if (playingClipUrl) URL.revokeObjectURL(playingClipUrl);
      setPlayingClipUrl(URL.createObjectURL(clip.blob));
      setPlayingClipTitle(item.title);
    } catch {
      showToast('Unable to open local IndexedDB video clip.', 'error');
    }
  };

  const handlePrint = () => {
    const content = printRef.current;
    if (!content) {
      window.print();
      return;
    }

    try {
      const iframe = document.createElement('iframe');
      iframe.setAttribute(
        'style',
        'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;z-index:-1;'
      );
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html lang="en">
            <head>
              <meta charset="UTF-8" />
              <title>${player.name} - Student Progress Report Card</title>
              <style>
                @page { size: A4 portrait; margin: 12mm; }
                * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                body { font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif; color: #0f172a; background: #fff; margin: 0; padding: 12px; font-size: 11px; line-height: 1.45; }
                .no-print, button, video { display: none !important; }
                table { width: 100%; border-collapse: collapse; margin-top: 8px; }
                th, td { padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: left; }
                th { border-bottom: 2px solid #0f172a; font-size: 9px; text-transform: uppercase; color: #475569; }
              </style>
            </head>
            <body>${content.innerHTML}</body>
          </html>
        `);
        doc.close();
        setTimeout(() => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            window.print();
          } finally {
            setTimeout(() => {
              try {
                document.body.removeChild(iframe);
              } catch {
                // ignore
              }
            }, 1000);
          }
        }, 300);
        return;
      }
      window.print();
    } catch {
      window.print();
    }
  };

  const handleDownloadPDF = async () => {
    const element = printRef.current;
    if (!element) return;
    setIsExportingPdf(true);
    try {
      const imgData = await toJpeg(element, {
        quality: 0.95,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        skipFonts: true,
        filter: (node) => {
          if (node instanceof HTMLElement) {
            return !(
              node.classList?.contains('no-print') ||
              node.tagName === 'BUTTON' ||
              node.tagName === 'VIDEO'
            );
          }
          return true;
        },
      });
      const img = new Image();
      img.src = imgData;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const imgHeight = (img.height * pageWidth) / img.width;
      pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, Math.min(297, imgHeight), undefined, 'FAST');
      const safeName = player.name.replace(/\s+/g, '_');
      pdf.save(`${safeName}_Progress_Report_Card.pdf`);
      showToast('Report Card PDF downloaded.', 'success');
    } catch {
      handlePrint();
    } finally {
      setIsExportingPdf(false);
    }
  };

  const trajectoryTone =
    reportData.trajectoryStatus === 'Significant Improvement'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
      : reportData.trajectoryStatus === 'Steady Progress'
      ? 'bg-blue-100 text-blue-900 border-blue-400'
      : reportData.trajectoryStatus === 'Plateaued'
      ? 'bg-amber-100 text-amber-900 border-amber-400'
      : 'bg-rose-100 text-rose-900 border-rose-400';

  const pillars = [
    { label: 'Fitness AI', value: reportData.fourPillars.fitnessAiScore, bar: 'bg-blue-600' },
    { label: 'Skill Test AI', value: reportData.fourPillars.skillTestAiScore, bar: 'bg-emerald-600' },
    { label: 'Form Score', value: reportData.fourPillars.formScore, bar: 'bg-cyan-600' },
    { label: 'Coach Rubric', value: reportData.fourPillars.coachRubricScore, bar: 'bg-amber-500' },
  ];

  const renderDeltaTable = (title: string, rows: ReportCardDeltaItem[], emptyText: string) => (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">{title}</h3>
        <span className="text-[11px] font-semibold text-slate-500">{rows.length} tests</span>
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse tabular-nums">
            <thead>
              <tr className="border-b-2 border-slate-900 text-[10px] font-black uppercase text-slate-500">
                <th className="py-2 pr-3">Assessment</th>
                <th className="py-2 px-2">Baseline</th>
                <th className="py-2 px-2">Latest</th>
                <th className="py-2 px-2">Trend Delta</th>
                <th className="py-2 pl-2 text-right">Standing / Form</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 pr-3 font-bold text-slate-900">
                    <div>{row.title}</div>
                    <div className="text-[10px] font-normal text-slate-500">
                      {row.sessionCount} sessions · {row.latestDate}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-slate-700">
                    {row.baselineValue} {row.unit}
                  </td>
                  <td className="py-2.5 px-2 font-black text-slate-900">
                    {row.latestValue} {row.unit}
                  </td>
                  <td className="py-2.5 px-2">
                    {row.sessionCount < 2 ? (
                      <span className="text-slate-500 font-semibold">Baseline</span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-0.5 font-black ${
                          row.improved ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {row.improved ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        )}
                        {row.deltaValue > 0 ? `+${row.deltaValue}` : row.deltaValue} {row.unit} (
                        {row.deltaPercent > 0 ? `+${row.deltaPercent}%` : `${row.deltaPercent}%`})
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pl-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-slate-700 font-semibold">
                        {row.latestFormScore !== undefined
                          ? `Form ${row.latestFormScore}/100`
                          : row.latestPercentile
                          ? `${row.latestPercentile}th pct`
                          : row.latestLevelLabel || 'Evaluated'}
                      </span>
                      {row.hasLocalClip && row.latestAssessmentId && (
                        <button
                          type="button"
                          onClick={() => handlePlayLocalClip(row)}
                          className="no-print px-2 py-1 bg-slate-900 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 hover:bg-slate-800"
                        >
                          <Video className="w-3 h-3 text-emerald-400" />
                          <span>Clip</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );

  return (
    <div className="fixed inset-0 z-[320] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-white border-2 border-slate-900 rounded-3xl max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-2xl print:max-h-none print:border-none print:shadow-none">
        {/* Top Action Bar (hidden in print) */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-black">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider">
                Unified Student Report Card
              </h2>
              <p className="text-[11px] text-slate-300">
                {player.name} · {sportTemplate.name} · Physical Fitness &amp; Skill Analytics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isExportingPdf}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-50"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Share</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-300 hover:text-white rounded-xl hover:bg-slate-800"
              aria-label="Close Report Card"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Body */}
        <div
          ref={printRef}
          className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6 bg-white text-slate-900"
        >
          {/* Header Block */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-500">
                {academyName} · SmartPE India Performance Record · Generated {reportData.generatedAt}
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                {player.name}
              </h1>
              <div className="text-xs font-semibold text-slate-600 flex flex-wrap items-center gap-2">
                <span>Age {player.age} yrs ({player.gender})</span>
                <span aria-hidden="true">·</span>
                <span>{sportTemplate.name}</span>
                <span aria-hidden="true">·</span>
                <span>{player.position}</span>
                <span aria-hidden="true">·</span>
                <span>{player.batchOrTeam || 'Academy Squad'}</span>
              </div>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                AI Trajectory Status
              </span>
              <span
                className={`px-3 py-1.5 rounded-xl border text-xs font-black uppercase tracking-wider ${trajectoryTone}`}
              >
                {reportData.trajectoryStatus}
              </span>
              <span className="text-xs font-bold text-slate-700 tabular-nums">
                Overall Composite: {reportData.fourPillars.overallCompositeScore}/100
              </span>
            </div>
          </div>

          {/* 4-Pillar Score Summary */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>4-Pillar Performance Summary</span>
              </h3>
              <span className="text-xs font-bold text-slate-600 tabular-nums">
                Baseline-to-Latest Delta:{' '}
                {reportData.baselineToLatestOverallDelta > 0
                  ? `+${reportData.baselineToLatestOverallDelta}`
                  : reportData.baselineToLatestOverallDelta}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
              {pillars.map((pillar) => (
                <div
                  key={pillar.label}
                  className="p-3.5 rounded-2xl border border-slate-300 bg-slate-50/70 space-y-2"
                >
                  <div className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                    {pillar.label}
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-2xl font-black text-slate-900">{pillar.value}</span>
                    <span className="text-xs font-bold text-slate-500">/ 100</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-2 rounded-full ${pillar.bar}`}
                      style={{ width: `${pillar.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Physical Fitness Tests Section */}
          {renderDeltaTable(
            'Physical Fitness Tests (Push-Ups, 50m Dash & SAI Benchmarks)',
            reportData.physicalFitnessTests,
            'No Physical Fitness AI Camera tests (Push-ups, 50m Dash, etc.) recorded on this device for this student yet.'
          )}

          {/* Sport Skill Tests Section */}
          {renderDeltaTable(
            'Sport Skill Assessments (IndexedDB Skill & Video Benchmarks)',
            reportData.sportSkillTests,
            'No Sport Skill Assessments recorded yet for this athlete.'
          )}

          {/* Optional Same-Device Clip Replay */}
          {playingClipUrl && (
            <div className="no-print bg-slate-900 text-white rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-emerald-400">
                  Same-Device IndexedDB Video Replay · {playingClipTitle}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(playingClipUrl);
                    setPlayingClipUrl(null);
                  }}
                  className="text-slate-300 hover:text-white font-bold"
                >
                  Close Video
                </button>
              </div>
              <video src={playingClipUrl} controls autoPlay className="w-full max-h-60 rounded-xl bg-black" />
            </div>
          )}

          {/* Next Target Benchmark & Sports Scientist Summary */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
            <div className="p-4 rounded-2xl border border-slate-300 bg-slate-50 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-800">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span>Progress &amp; Technical Diagnosis</span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900">Curve Delta:</strong> {reportData.personalDeltaSummary}
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong className="text-slate-900">Technical Diagnosis:</strong> {reportData.technicalDiagnosis}
              </p>
              <p className="text-xs text-slate-700 italic pt-1">
                &ldquo;{reportData.parentReportNote}&rdquo;
              </p>
            </div>

            <div className="p-4 rounded-2xl border border-slate-900 bg-slate-900 text-white space-y-2">
              <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-emerald-400">
                <span className="flex items-center gap-1.5">
                  <Target className="w-4 h-4" />
                  <span>Next Target Benchmark</span>
                </span>
                <span className="text-slate-300">{reportData.nextTargetHorizon}</span>
              </div>
              <p className="text-lg font-black text-white tabular-nums">
                {reportData.nextTargetBenchmark}
              </p>
              <div className="pt-1 border-t border-slate-700">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 block">
                  Recommended Corrective Drill
                </span>
                <p className="text-xs text-slate-200 leading-relaxed mt-0.5">
                  {reportData.recommendedDrill}
                </p>
              </div>
            </div>
          </section>

          {/* Verification Footer */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Evaluated by {player.coachName || 'Academy Coach'} · Video stored strictly locally</span>
            </span>
            <span>{academyName}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
