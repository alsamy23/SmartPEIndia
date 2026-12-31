import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Download, 
  Printer, 
  CheckCircle2, 
  X, 
  FileText, 
  Lock, 
  Building2, 
  Calendar, 
  UserCheck,
  AlertCircle
} from 'lucide-react';
import { DPA_VERSION } from '../../services/privacyAuditService';

interface SchoolDPAModalProps {
  isOpen: boolean;
  onClose: () => void;
  schoolName?: string;
  isAccepted: boolean;
  acceptedAt?: string | null;
  acceptedBy?: string | null;
  onAccept?: () => Promise<void>;
}

export const SchoolDPAModal: React.FC<SchoolDPAModalProps> = ({
  isOpen,
  onClose,
  schoolName = 'Partner Educational Institution',
  isAccepted,
  acceptedAt,
  acceptedBy,
  onAccept
}) => {
  const [isAccepting, setIsAccepting] = useState(false);
  const [acceptConfirmed, setAcceptConfirmed] = useState(false);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleAcceptAgreement = async () => {
    if (!onAccept) return;
    setIsAccepting(true);
    try {
      await onAccept();
      setAcceptConfirmed(true);
    } catch (err) {
      console.error('Error accepting DPA:', err);
    } finally {
      setIsAccepting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-[2.5rem] border-4 border-slate-900 max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto">
        {/* Modal Header */}
        <div className="p-6 sm:p-8 bg-slate-900 text-white flex items-center justify-between border-b-4 border-slate-900 relative">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center text-emerald-400">
              <ShieldCheck size={28} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 bg-emerald-400/20 text-emerald-300 border border-emerald-400/40 rounded text-[9px] font-black uppercase tracking-widest">
                  Agreement Text {DPA_VERSION}
                </span>
                {isAccepted && (
                  <span className="px-2.5 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-400/40 rounded text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                    <CheckCircle2 size={10} />
                    Active on Record
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white mt-1">
                School Data Processing Agreement (DPA)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold"
              title="Print or Save as PDF"
            >
              <Printer size={16} />
              <span className="hidden sm:inline">Print / PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Scrollable Agreement Content */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-slate-700 text-xs sm:text-sm leading-relaxed font-medium bg-slate-50">
          {/* Institutional Header Card */}
          <div className="bg-white border-2 border-slate-900 rounded-2xl p-5 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Data Fiduciary / Institution</span>
                <span className="font-black text-slate-900 text-sm sm:text-base">{schoolName}</span>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Data Processor</span>
                <span className="font-black text-slate-900 text-sm sm:text-base">SmartPE India</span>
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">Effective Version</span>
                <span className="font-black text-indigo-600 text-sm">{DPA_VERSION}</span>
              </div>
            </div>

            {isAccepted && (
              <div className="pt-1 flex items-center gap-2 text-xs text-emerald-700 font-bold">
                <CheckCircle2 size={16} className="text-emerald-600" />
                <span>
                  Acceptance recorded on {acceptedAt ? new Date(acceptedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Record'} by {acceptedBy || 'School Administrator'}.
                </span>
              </div>
            )}
          </div>

          {/* Agreement Clauses */}
          <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <section className="space-y-2">
              <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs">1</span>
                Scope, Purpose & Legal Roles
              </h3>
              <p>
                This Data Processing Agreement ("<strong>Agreement</strong>") governs the processing of student, educator, and physical education assessment data by <strong>SmartPE India</strong> ("<strong>Data Processor</strong>") on behalf of the partnering school, academy, or educational institution ("<strong>Data Fiduciary</strong>").
              </p>
              <p>
                SmartPE India processes student records on the institution's instructions for the PE purposes the institution enables, such as curriculum delivery, fitness assessment and progress reporting, practical examination records, academy/coaching records, parent reports, and tournament administration. A purpose may be used for a child only where the institution's parent notice and consent, or another lawful basis confirmed by its counsel, covers that purpose.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs">2</span>
                Categories of Student Data Processed
              </h3>
              <p>
                Data processing should be limited to the minimum needed for the enabled educational PE purpose:
              </p>
              <ul className="list-disc list-inside pl-2 space-y-1 text-slate-600 font-semibold text-xs">
                <li><strong>Student Identifiers:</strong> Name or student enrollment/roll number, Grade, and Section.</li>
                <li><strong>Demographics for Standardized Norms:</strong> Age, Gender (strictly required to compute Khelo India and WHO percentile fitness benchmarks).</li>
                <li><strong>Physical Assessment Metrics:</strong> Height, Weight (for automated BMI percentiles), Sit-and-Reach (flexibility), Curl-ups / Push-ups (strength), Shuttle Run / 600m Run (endurance).</li>
                <li><strong>CBSE Practical Exam Records:</strong> 30-Mark Board practical assessments, portfolio logs, teacher observations.</li>
                <li><strong>Academy Records (only if entered):</strong> Parent/guardian contact, medical notes, and fee status/amounts.</li>
                <li><strong>Educator &amp; Log Data:</strong> Educator name/email/role, login activity, and tool-usage events (including browser user-agent/platform) for security, support, and product understanding.</li>
                <li><strong>AI Insight Inputs:</strong> Names are kept out of AI prompts and redacted again server-side, but coaching/physical-development insights may send age, gender, scores, rubrics, and numeric camera metrics to Google Gemini; lesson-plan prompts may go to Groq as backup. Voice-note audio is uploaded for Gemini transcription, so staff must not speak student names into recordings.</li>
              </ul>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs font-bold">
                🔒 <strong>Data Minimisation:</strong> SmartPE India does not require student home addresses or Aadhaar numbers. Academy tools let staff enter parent/guardian contact, medical notes, and fee details — enter those only if genuinely needed and consented. Do not enter unrelated medical or financial details.
              </div>
              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-950 text-xs font-semibold">
                👨‍👩‍👧 <strong>Parental &amp; Guardian Consent (DPDP Act Sec. 9):</strong> Because school students are under 18 years of age, the Partner Institution (<strong>Data Fiduciary</strong>) confirms that, before authorising educators to record a child's data for a purpose in SmartPE India, it has given the parent/lawful guardian a clear, specific notice and obtained and recorded verifiable consent for that purpose, or has another lawful basis confirmed by its counsel. A general admission form or school policy is not treated as consent for every purpose unless it clearly covers that purpose. The in-app declaration only records the institution's confirmation; it is not parent consent. Children not covered for a purpose must not be entered for that purpose, and refusals/withdrawals must be honoured.
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs">3</span>
                Strict Prohibitions (No Sale, No Targeted Ads)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                  <div className="font-black text-rose-800 text-xs uppercase tracking-wider">Zero Sale of Data</div>
                  <p className="text-[11px] text-rose-900/90 mt-1 font-medium">SmartPE India will never sell, lease, monetize, or trade student records or school rosters to any third party.</p>
                </div>
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                  <div className="font-black text-rose-800 text-xs uppercase tracking-wider">No Targeted Advertising</div>
                  <p className="text-[11px] text-rose-900/90 mt-1 font-medium">Student data is not used for behavioural profiling, advertising tracking, or targeted marketing advertisements to children. This safeguard does not remove DPDP duties for the educational records themselves. Analytics and login/usage logs about adult educator use are described in the Privacy Policy and must not be used to track a child.</p>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs">4</span>
                Security, Access Control & Encryption
              </h3>
              <p>
                SmartPE India implements organisational and technical safeguards designed for this service:
              </p>
              <ul className="list-disc list-inside pl-2 space-y-1 text-slate-600 font-semibold text-xs">
                <li><strong>Role-Based Access Control (RBAC):</strong> Student records are intended to be accessible to authenticated teachers and administrators belonging to the specific school, plus SmartPE India administrators and listed service providers only as needed to operate, secure, and support the service (see the Privacy Policy).</li>
                <li><strong>Tenant Isolation:</strong> Firestore database security rules are designed to isolate each school workspace and prevent cross-school access.</li>
                <li><strong>Encryption:</strong> Data is encrypted in transit over HTTPS and stored with Google Cloud / Firebase infrastructure.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs">5</span>
                Data Retention, Export & Safe Deletion
              </h3>
              <p>
                As between the School and SmartPE India, the School retains ownership of the records it enters. The School Administrator can:
              </p>
              <ul className="list-disc list-inside pl-2 space-y-1 text-slate-600 font-semibold text-xs">
                <li><strong>Export Data:</strong> Download a structured export (students, fitness results, practical assessments, teams, and workloads in JSON; students in CSV). It may not include composites, interventions, academy/coaching records, tournaments, logs, or on-device clips.</li>
                <li><strong>Self-Service Deletion:</strong> School Administrators can delete the main school workspace records or close the workspace from School Settings → Data &amp; Privacy without a waiting period. Deletion can partially fail and does not remove downloads, shared copies, records on other devices' local storage/IndexedDB, or every log/provider copy — the school should verify deletion and contact SmartPE India if anything remains.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm sm:text-base font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs">6</span>
                Breach Notification &amp; Support Cooperation
              </h3>
              <p>
                If SmartPE India confirms a security incident impacting school data, it will notify the designated School Administrator without undue delay and aim to do so within 72 hours of verification, providing available details and remedial actions taken. Sub-processors and AI/analytics/device-storage details are in the Privacy Policy at /privacy, which forms part of this agreement's transparency information.
              </p>
              <p className="text-xs text-slate-500">
                Official Privacy &amp; Data Protection Contact: <a href="mailto:contact@smartpeindia.app" className="font-bold text-indigo-600 underline">contact@smartpeindia.app</a>
              </p>
            </section>
          </div>
        </div>

        {/* Modal Footer / Acceptance Action */}
        <div className="p-6 bg-white border-t-2 border-slate-900 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            {isAccepted ? (
              <span className="font-bold text-emerald-600 flex items-center gap-1.5">
                <CheckCircle2 size={16} />
                Acceptance is recorded for {schoolName}.
              </span>
            ) : (
              <span>Review and accept this agreement to record institutional acceptance. Acceptance alone does not prove legal compliance; the school should take its own legal advice.</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            >
              Close
            </button>

            {!isAccepted && onAccept && (
              <button
                onClick={handleAcceptAgreement}
                disabled={isAccepting}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isAccepting ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Accept Data Processing Agreement</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
