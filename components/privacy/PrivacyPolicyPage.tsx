import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  FileText,
  Lock,
  Mail,
  Database,
  Brain,
  WifiOff,
  Scale,
  ArrowRight,
  Users,
  AlertCircle,
  Building2
} from 'lucide-react';

interface PrivacyPolicyPageProps {
  initialTab?: 'privacy' | 'terms';
  onNavigate?: (tabId: any) => void;
}

const resolveTabFromLocation = (fallback: 'privacy' | 'terms'): 'privacy' | 'terms' => {
  if (typeof window === 'undefined') return fallback;
  const path = window.location.pathname.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
  const hash = window.location.hash.replace(/^#+/, '').toLowerCase();
  if (path === 'terms' || hash === 'terms') return 'terms';
  if (path === 'privacy' || path === 'privacy-policy') return 'privacy';
  return fallback;
};

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({
  initialTab = 'privacy',
  onNavigate
}) => {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms'>(() =>
    resolveTabFromLocation(initialTab)
  );

  useEffect(() => {
    setActiveTab(resolveTabFromLocation(initialTab));
  }, [initialTab]);

  useEffect(() => {
    const syncFromUrl = () => {
      setActiveTab(resolveTabFromLocation(initialTab));
    };
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener('hashchange', syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener('hashchange', syncFromUrl);
    };
  }, [initialTab]);

  const handleSwitchTab = (nextTab: 'privacy' | 'terms') => {
    setActiveTab(nextTab);
    if (onNavigate) {
      onNavigate(nextTab);
    } else if (typeof window !== 'undefined') {
      const targetPath = nextTab === 'terms' ? '/terms' : '/privacy';
      if (window.location.pathname !== targetPath || window.location.hash) {
        window.history.pushState({ tab: nextTab }, '', targetPath);
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4 md:py-8">
      {/* Header Banner */}
      <div className="bg-[#0D2B52] text-white rounded-[2rem] p-6 sm:p-10 border-2 border-[#0D2B52] shadow-xl space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4A017]/20 border border-[#D4A017]/50 text-[#F5D061] rounded-full text-[10px] font-black uppercase tracking-widest">
          <Scale size={14} />
          <span>India DPDP Act, 2023 &amp; School Trust</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-tight">
          {activeTab === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
        </h1>
        <p className="text-white/80 text-xs sm:text-sm max-w-2xl leading-relaxed font-medium">
          SmartPE India is a Physical Education digital platform built for educators. Schools and academies retain full ownership of all student records, fitness assessments, and uploaded institutional branding.
        </p>

        {/* Tab Switcher */}
        <div className="flex flex-wrap gap-2 pt-2" role="tablist" aria-label="Legal documents">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'privacy'}
            onClick={() => handleSwitchTab('privacy')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'privacy'
                ? 'bg-white text-[#0D2B52] shadow-md'
                : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
            }`}
          >
            <ShieldCheck size={16} />
            <span>Privacy Policy</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'terms'}
            onClick={() => handleSwitchTab('terms')}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer ${
              activeTab === 'terms'
                ? 'bg-white text-[#0D2B52] shadow-md'
                : 'bg-white/10 text-white/80 hover:bg-white/20 hover:text-white'
            }`}
          >
            <FileText size={16} />
            <span>Terms of Service</span>
          </button>
        </div>
      </div>

      {/* Document Metadata & Legal Entity Strip */}
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-slate-800">
        <div className="flex items-start gap-2.5">
          <AlertCircle size={16} className="text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-black uppercase tracking-wider text-[10px] text-[#0D2B52]">
              Last Updated / Effective Date
            </p>
            <p className="font-semibold text-amber-950 mt-0.5">
              [TODO: Insert effective / last updated date, e.g., DD Month YYYY]
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Building2 size={16} className="text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-black uppercase tracking-wider text-[10px] text-[#0D2B52]">
              Registered Legal Entity &amp; Address
            </p>
            <p className="font-semibold text-amber-950 mt-0.5">
              [TODO: Insert registered legal entity name and full postal address]
            </p>
          </div>
        </div>
      </div>

      {activeTab === 'privacy' ? (
        <div className="space-y-6">
          {/* 4 Pillar Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 space-y-2 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]">
              <Lock size={20} className="text-emerald-600" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">School Isolation</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Database security rules isolate student and assessment data strictly within your assigned school or academy.
              </p>
            </div>
            <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 space-y-2 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]">
              <Brain size={20} className="text-[#0D2B52]" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">Zero Student PII to AI</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                AI lesson and question paper generators only receive curriculum grade/sport inputs—never student names or scores.
              </p>
            </div>
            <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 space-y-2 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]">
              <WifiOff size={20} className="text-[#D4A017]" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">Session-Scoped Cache</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Active-session records stay in <code className="text-[11px] font-bold">sessionStorage</code> and clear when closing the tab, signing out, or after idle timeout.
              </p>
            </div>
            <div className="bg-white border-2 border-[#0D2B52] rounded-2xl p-5 space-y-2 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]">
              <Database size={20} className="text-sky-600" />
              <h2 className="text-xs font-black uppercase tracking-wider text-[#0D2B52]">Delete Anytime</h2>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Export JSON/CSV archives or permanently delete school/account data immediately anytime—no request needed.
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-10 space-y-6 text-[#333333] text-xs sm:text-sm leading-relaxed">
            <section className="space-y-2">
              <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
                1. Legal Roles &amp; Data We Process (India DPDP Act, 2023)
              </h3>
              <p>
                SmartPE India operates under India’s Digital Personal Data Protection (DPDP) Act, 2023 principles:
              </p>
              <ul className="list-disc list-inside pl-2 space-y-1 text-slate-600">
                <li><strong>Educator Account Data (SmartPE India as Data Fiduciary):</strong> Display name, institutional email address, school/academy affiliation, role, and timestamped Terms &amp; Privacy acceptance recorded on login and signup.</li>
                <li><strong>Student Educational Records (School as Data Fiduciary / SmartPE India as Data Processor):</strong> Name/identifier, roll number, grade, section, age, gender, and PE assessment metrics entered by authorized school staff.</li>
              </ul>
            </section>

            <section className="space-y-2 p-4 sm:p-5 bg-[#F5F7FA] border border-slate-200 rounded-2xl">
              <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52] flex items-center gap-2">
                <Users size={18} className="text-[#D4A017]" />
                <span>2. Children&apos;s / Student (Minor) Data &amp; Parental Consent</span>
              </h3>
              <p className="text-slate-700">
                SmartPE India is designed for use by authorized adult educators, coaches, and school administrators—not directly by children under 18. In accordance with Section 9 of India’s DPDP Act, 2023:
              </p>
              <ul className="list-disc list-inside pl-2 space-y-1 text-slate-600">
                <li><strong>School Authorization &amp; Consent:</strong> The enrolling school or academy acts as the Data Fiduciary and is responsible for providing transparent notice and obtaining verifiable parent or lawful guardian consent before entering minor student records.</li>
                <li><strong>No Tracking or Targeted Ads:</strong> We do not undertake tracking, behavioral monitoring, or targeted advertising directed at children or students.</li>
                <li><strong>Data Minimization &amp; Parental Requests:</strong> Schools should record only information needed for PE instruction and fitness assessments. Parents or guardians seeking access, correction, or deletion of a child’s record may contact their school administrator or write to us directly (handled within 72 hours).</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
                3. Zero Advertising, Zero Sale &amp; Sanitized Analytics
              </h3>
              <p>
                We <strong>never sell student data</strong>, share it for marketing, run behavioral tracking, or serve targeted advertisements. Product usage analytics strip student names, roll numbers, emails, phone numbers, dates of birth, and individual marks before recording aggregated feature usage in Google Analytics 4.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
                4. Infrastructure &amp; Sub-Processors
              </h3>
              <p>
                Data is processed solely by the following service providers to deliver SmartPE India:
              </p>
              <ul className="list-disc list-inside pl-2 space-y-1 text-slate-600">
                <li><strong>Google Cloud &amp; Firebase:</strong> Authentication, hosting, and encrypted cloud database storage (Google Cloud maintains SOC 2 Type II and ISO 27001 certifications).</li>
                <li><strong>Google Gemini AI:</strong> Curriculum and question-paper drafting using de-identified pedagogical prompts only (zero student PII).</li>
                <li><strong>Brevo Transactional Email:</strong> Account onboarding confirmations and administrator-triggered teacher invitations.</li>
                <li><strong>Google Analytics 4 (Sanitized &amp; Aggregated Only):</strong> Privacy-redacted, aggregated page and feature usage analytics with student identifiers stripped prior to transmission.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
                5. Browser Caching, Shared Devices &amp; Session Timeout
              </h3>
              <p>
                To keep ground assessments responsive while protecting shared school computers, active-session student rosters, fitness results, and member profiles are stored in browser <code className="text-xs font-bold">sessionStorage</code> and cleared automatically when you close the browser tab/window, sign out, or expire an idle session. Educators can configure the automatic idle sign-out timer (15, 30, or 60 minutes, or Off; default 30 minutes) and manually wipe local caches anytime in <strong>School Settings → Data &amp; Privacy</strong>.
              </p>
            </section>

            <section className="space-y-2">
              <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
                6. Anytime Data Export &amp; Immediate Self-Deletion
              </h3>
              <p>
                If an educator, school, or academy chooses not to continue using SmartPE India, they may export their full records in JSON/CSV and <strong>permanently delete their data immediately anytime</strong> directly from <strong>School Settings → Data &amp; Privacy</strong>. School Administrators hold direct deletion privileges—no waiting period or manual approval request is required.
              </p>
            </section>

            <section className="space-y-3">
              <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
                7. Grievance Officer (DPDP Act, 2023) &amp; Privacy Contact
              </h3>
              <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl space-y-1 text-xs">
                <p className="font-black uppercase tracking-wider text-[10px] text-[#0D2B52]">
                  Designated Grievance Officer
                </p>
                <p className="font-semibold text-amber-950">
                  [TODO: Insert Grievance Officer full name, designation, and dedicated grievance email address]
                </p>
              </div>
              <p>
                For general support or school onboarding enquiries, we typically respond <strong>within 12–24 working hours</strong>. For privacy, institutional DPA, parental opt-out, or data-deletion requests, we respond <strong>within 72 hours</strong>.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="mailto:contact@smartpeindia.app"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#0D2B52] text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-[#164077] transition-colors"
                >
                  <Mail size={15} />
                  <span>contact@smartpeindia.app</span>
                </a>
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('school-admin')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#D4A017]/15 text-[#0D2B52] border border-[#D4A017] rounded-xl text-xs font-black uppercase tracking-wider hover:bg-[#D4A017]/25 transition-colors cursor-pointer"
                  >
                    <span>Open School Data &amp; Privacy Portal</span>
                    <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-[2rem] p-6 sm:p-10 space-y-6 text-[#333333] text-xs sm:text-sm leading-relaxed">
          <section className="space-y-2">
            <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
              1. Acceptance on Login &amp; Institutional Authority
            </h3>
            <p>
              Every user reads and accepts these Terms of Service and our Privacy Policy before logging into or creating an account on SmartPE India. If registering or acting on behalf of a school or academy, you confirm institutional authority and compliance with applicable parent/guardian consent requirements under India’s DPDP Act, 2023.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
              2. Permitted Educational Use &amp; Independent Platform Notice
            </h3>
            <p>
              SmartPE India is an independent, assistive Physical Education platform designed for lesson planning, CBSE/ICSE theory and practical scoring, fitness test tracking, and sports event fixtures. SmartPE India is not endorsed by CBSE, SAI, or Khelo India. Users must enter only legitimate academic and physical education data.
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
              3. Account Security &amp; Shared Devices
            </h3>
            <p>
              Educators are responsible for safeguarding their login credentials and using strong passwords (minimum 8 characters; 10–12+ character passphrases recommended). On shared school computers, enable the 15-minute idle sign-out option and sign out after each session. Report suspected unauthorized access immediately to{' '}
              <a href="mailto:contact@smartpeindia.app" className="text-[#0D2B52] underline font-bold">
                contact@smartpeindia.app
              </a>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
              4. Data Ownership &amp; Immediate Termination Anytime
            </h3>
            <p>
              Schools and academies retain 100% ownership of their student records, assessment histories, and institutional logos. Users and workspace administrators may discontinue using SmartPE India at any time, export records, and permanently delete their workspace or account data immediately via <strong>School Settings → Data &amp; Privacy</strong> or by contacting{' '}
              <a href="mailto:contact@smartpeindia.app" className="text-[#0D2B52] underline font-bold">
                contact@smartpeindia.app
              </a>{' '}
              (general replies within 12–24 working hours; privacy and deletion requests within 72 hours).
            </p>
          </section>

          <section className="space-y-2 p-4 bg-amber-50 border border-amber-300 rounded-2xl">
            <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
              5. Refund &amp; Billing Terms
            </h3>
            <p className="text-amber-950 font-semibold">
              [TODO: Insert billing cycle, GST/invoicing terms, renewal notice, and refund/cancellation policy details for paid school plans and pilots.]
            </p>
          </section>

          <section className="space-y-2 p-4 bg-amber-50 border border-amber-300 rounded-2xl">
            <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
              6. Limitation of Liability
            </h3>
            <p className="text-amber-950 font-semibold">
              [TODO: Insert counsel-reviewed warranty disclaimer and limitation of liability clause, including applicable liability cap and statutory exclusions under Indian law.]
            </p>
          </section>

          <section className="space-y-2 p-4 bg-amber-50 border border-amber-300 rounded-2xl">
            <h3 className="text-base font-black uppercase tracking-tight text-[#0D2B52]">
              7. Governing Law &amp; Jurisdiction
            </h3>
            <p className="text-amber-950 font-semibold">
              These Terms are governed by the laws of India. [TODO: Insert governing city and state courts in India with exclusive jurisdiction.]
            </p>
          </section>
        </div>
      )}
    </div>
  );
};

export default PrivacyPolicyPage;
