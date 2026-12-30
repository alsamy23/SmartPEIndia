import React, { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Download, Printer, TrendingUp, Users } from 'lucide-react';
import type { FitnessResult, Student } from '../../types.ts';
import { getAcademicYearLabel } from '../../utils/academicYear.ts';
import { buildBaselineComparison, comparisonCsv, resultAcademicYear, STATUS_LABEL } from '../../utils/baselineComparison.ts';
import { downloadBlobFile } from '../../utils/safeBrowser.ts';
import { groupClasses, normalizedClassKey } from '../../utils/teacherFlow.ts';
import { pageOf, registerSummary } from '../../utils/registerView.ts';

const statusClass: Record<string, string> = {
  improved: 'bg-emerald-100 text-emerald-800', same: 'bg-slate-100 text-slate-700',
  needs_attention: 'bg-amber-100 text-amber-800', not_tested: 'bg-rose-50 text-rose-600',
  baseline_only: 'bg-indigo-50 text-indigo-700', recorded: 'bg-slate-100 text-slate-700',
};
const fmt = (n: number | null) => n === null ? 'Not tested' : (Math.round(n * 100) / 100).toString();

export const BaselineComparisonReport: React.FC<{ students: Student[]; results: FitnessResult[] }> = ({ students, results }) => {
  const summary = useMemo(() => registerSummary(students, results), [students, results]);
  const classes = summary.classes;
  const [classKey, setClassKey] = useState('');
  const years = useMemo(() => [...new Set([getAcademicYearLabel(), ...results.map(resultAcademicYear)])].sort().reverse(), [results]);
  const [yearChoice, setYearChoice] = useState('');
  // Default to a year that actually has entered results, not an empty current year.
  const year = yearChoice || (results.some(r => resultAcademicYear(r) === getAcademicYearLabel()) ? getAcademicYearLabel() : years.find(y => results.some(r => resultAcademicYear(r) === y)) || getAcademicYearLabel());
  const setYear = setYearChoice;
  // Default to the class with entered results (Roman/numeric grades merged),
  // not the alphabetically-first class which may have no tests yet.
  const activeClass = classKey || summary.defaultClassKey;
  const classStudents = useMemo(() => students.filter(s => normalizedClassKey(s.grade, s.section) === activeClass)
    .sort((a, b) => String(a.rollNumber).localeCompare(String(b.rollNumber), undefined, { numeric: true })), [students, activeClass]);
  const comparison = useMemo(() => buildBaselineComparison(classStudents, results, year), [classStudents, results, year]);
  const classLabel = activeClass ? `Class ${activeClass}` : 'Class';
  const [visibleRows, setVisibleRows] = useState(100);
  const rowsPage = pageOf(comparison.rows, visibleRows);

  if (students.length === 0) return (
    <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-8 print:hidden">
      <h3 className="text-xl font-black uppercase">Baseline Comparison</h3>
      <ol className="mt-4 space-y-2 text-sm font-semibold text-slate-600 list-decimal list-inside">
        <li>Add your class register once in Student Management (name, class, roll — no date of birth or medical details).</li>
        <li>Record Baseline (Term 1) fitness tests — students load from the register, no retyping.</li>
        <li>Record Term 2 / Term 3 tests for the same class.</li>
        <li>Come back here for the improved / same / needs-attention comparison.</li>
      </ol>
    </div>
  );

  const downloadPdf = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFontSize(15); doc.text(`Baseline Comparison — ${classLabel} (${year})`, 14, 16);
    doc.setFontSize(10);
    doc.text(`Students: ${comparison.totalStudents} | With baseline: ${comparison.studentsWithBaseline} | With term test: ${comparison.studentsWithLatest} | Improved: ${comparison.counts.improved} | Needs attention: ${comparison.counts.needs_attention} | Not tested: ${comparison.counts.not_tested}`, 14, 24);
    let y = 34;
    doc.setFontSize(9);
    for (const r of comparison.rows) {
      if (y > 195) { doc.addPage(); y = 16; }
      doc.text(`${r.rollNumber} ${r.studentName} — ${r.testName}: Baseline ${r.baselineValue ?? 'Not tested'} -> ${r.latestTerm ?? 'Latest'} ${r.latestValue ?? 'Not tested'} ${r.unit} (${STATUS_LABEL[r.status]})`, 14, y);
      y += 6;
    }
    doc.save(`baseline-comparison-${classLabel.replace(/\s+/g, '-')}-${year}.pdf`);
  };

  return (
    <div className="bg-white border-2 border-slate-900 rounded-[2rem] p-6 sm:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h3 className="text-2xl font-black uppercase tracking-tight flex items-center gap-2"><TrendingUp /> Baseline Comparison</h3>
          <p className="text-sm text-slate-500 font-medium">{summary.totalStudents} students already registered in {summary.classCount} classes · {summary.totalResults} results entered. Baseline (Term 1) vs latest term test. Missing tests stay “Not tested” — never estimated.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select aria-label="Class" className="p-3 border border-slate-300 rounded-xl font-bold text-sm" value={activeClass} onChange={e => setClassKey(e.target.value)}>
            {classes.map(c => <option key={c.key} value={c.key}>{c.label} ({c.count} students{c.withResults ? `, ${c.withResults} tested` : ''})</option>)}
          </select>
          <select aria-label="Academic year" className="p-3 border border-slate-300 rounded-xl font-bold text-sm" value={year} onChange={e => setYear(e.target.value)}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button className="p-3 bg-slate-900 text-white rounded-xl font-bold text-sm flex items-center gap-1" onClick={() => downloadBlobFile(new Blob([comparisonCsv(comparison, classLabel, year)], { type: 'text/csv' }), `baseline-comparison-${year}.csv`)}><Download size={16} /> CSV</button>
          <button className="p-3 bg-[#0D2B52] text-white rounded-xl font-bold text-sm flex items-center gap-1" onClick={downloadPdf}><Download size={16} /> PDF</button>
          <button className="p-3 border-2 border-slate-900 rounded-xl font-bold text-sm flex items-center gap-1" onClick={() => window.print()}><Printer size={16} /> Print</button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center">
        {[
          ['Students', comparison.totalStudents], ['With baseline', comparison.studentsWithBaseline],
          ['With term test', comparison.studentsWithLatest], ['Improved', comparison.counts.improved],
          ['Needs attention', comparison.counts.needs_attention],
        ].map(([label, value]) => (
          <div key={label as string} className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <div className="text-2xl font-black">{value}</div><div className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      {comparison.rows.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-sm font-semibold text-amber-900">
          <Users className="inline mr-2" size={18} />
          No fitness results for {classLabel} in {year} yet. Next step: open Fitness Tests, choose this class from the register, select <strong>Baseline (Term 1)</strong> and record the first test. Later record Term 2 / Term 3 and this comparison fills automatically.
        </div>
      ) : (<>
        {comparison.topImprovers.length > 0 && (
          <div><h4 className="font-black uppercase text-sm mb-2">Top improvers</h4>
            <div className="flex flex-wrap gap-2">{comparison.topImprovers.map(t => (
              <span key={t.studentId} className="bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1 text-sm font-bold">{t.studentName} · +{t.averageImprovementPct.toFixed(1)}% avg ({t.testsImproved} tests)</span>
            ))}</div></div>
        )}
        <div><h4 className="font-black uppercase text-sm mb-2">Class averages (students tested in both)</h4>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-[10px] uppercase tracking-widest text-slate-500"><th className="p-2">Test</th><th className="p-2">Students</th><th className="p-2">Baseline avg</th><th className="p-2">Latest avg</th><th className="p-2">Status</th></tr></thead>
            <tbody>{comparison.averages.map(a => (
              <tr key={a.testId} className="border-t border-slate-100"><td className="p-2 font-bold">{a.testName}</td><td className="p-2">{a.pairedStudents}</td>
                <td className="p-2">{fmt(a.baselineAverage)} {a.unit}</td><td className="p-2">{fmt(a.latestAverage)} {a.unit}</td>
                <td className="p-2"><span className={`px-2 py-1 rounded-full text-xs font-bold ${statusClass[a.status]}`}>{STATUS_LABEL[a.status]}</span></td></tr>
            ))}</tbody></table></div></div>
        <div><h4 className="font-black uppercase text-sm mb-2">Student-wise comparison</h4>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="text-left text-[10px] uppercase tracking-widest text-slate-500"><th className="p-2">Roll</th><th className="p-2">Student</th><th className="p-2">Test</th><th className="p-2">Baseline (Term 1)</th><th className="p-2">Latest</th><th className="p-2">Change</th><th className="p-2">Status</th></tr></thead>
            <tbody>{rowsPage.page.map((r, i) => (
              <tr key={`${r.studentId}-${r.testId}-${i}`} className="border-t border-slate-100">
                <td className="p-2">{r.rollNumber}</td><td className="p-2 font-bold">{r.studentName}</td><td className="p-2">{r.testName}</td>
                <td className="p-2">{r.baselineValue ?? 'Not tested'} {r.baselineValue ? r.unit : ''}</td>
                <td className="p-2">{r.latestValue ?? 'Not tested'} {r.latestValue ? `${r.unit} (${r.latestTerm})` : ''}</td>
                <td className="p-2">{r.change === null ? '—' : `${r.change > 0 ? '+' : ''}${fmt(r.change)} ${r.unit}`}</td>
                <td className="p-2"><span className={`px-2 py-1 rounded-full text-xs font-bold ${statusClass[r.status]}`}>{STATUS_LABEL[r.status]}</span></td></tr>
            ))}</tbody></table></div>{rowsPage.hasMore && <button className="mt-3 p-3 border-2 border-slate-900 rounded-xl font-bold text-sm print:hidden" onClick={() => setVisibleRows(v => v + 100)}>Show more students ({rowsPage.remaining} remaining)</button>}</div>
      </>)}
    </div>
  );
};
