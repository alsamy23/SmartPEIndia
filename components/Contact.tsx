import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, CheckCircle2, MessageSquare, AlertCircle, FileText, Send, HelpCircle, Loader2 } from 'lucide-react';
import { BRAND_EMAILS } from '../types';
import { reportUserFeedback, sendPrivateSupportMessage } from '../services/telemetryService.ts';
import { auth } from '../services/firebase.ts';
import { submitTeacherFeedback } from '../services/superAdminService.ts';
import { toast } from '../services/toast.ts';
import { PageEditorialGuide } from './seo/PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './seo/pageGuidesData.ts';
import { DualActionButtons, SocialLinks } from './SiteNavigation.tsx';
import { trackEvent } from '../services/analytics.ts';
import { saveLead } from '../services/leadService.ts';
import { clearContactIntent, readContactIntent, validateLead } from '../utils/contactLead.ts';

interface ContactProps {
  onNavigate?: (tab: any) => void;
}

const Contact: React.FC<ContactProps> = ({ onNavigate }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: BRAND_EMAILS.contact, // default destination email
    senderEmail: '',
    schoolName: '',
    topic: 'Support',
    message: ''
  });

  const [isPilot, setIsPilot] = useState(false);
  useEffect(() => {
    if (readContactIntent() === 'pilot') {
      setIsPilot(true);
      setFormData((f) => ({ ...f, topic: 'pilot', message: f.message || 'Hello, we want to start the free 1-term school pilot. Please contact us with the next steps.' }));
      clearContactIntent();
    }
  }, []);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const leadCheck = validateLead({ name: formData.name, email: formData.senderEmail, schoolName: formData.schoolName, topic: formData.topic, message: formData.message });
    if (!leadCheck.ok) { toast.error(leadCheck.error); return; }
    setIsSubmitting(true);
    try {
      // Save the enquiry first so it is never lost, even if email delivery fails.
      const lead = await saveLead({ name: formData.name, email: formData.senderEmail, schoolName: formData.schoolName, topic: formData.topic, message: formData.message, source: isPilot ? 'pilot_cta' : 'contact_form' });
      let emailDelivered = false;
      try {
        await sendPrivateSupportMessage({
          senderName: formData.name.trim(),
          senderContact: formData.senderEmail.trim(),
          schoolName: formData.schoolName.trim(),
          topic: formData.topic,
          message: formData.message.trim(),
          channel: 'contact'
        });
        emailDelivered = true;
      } catch { /* lead is saved; email is best-effort */ }
      void reportUserFeedback(formData.message.trim(), formData.senderEmail.trim(), {
        name: formData.name.trim(), schoolName: formData.schoolName.trim(), topic: formData.topic, module: 'Contact Page'
      }).catch(() => null);
      if (auth.currentUser) {
        void submitTeacherFeedback({
          category: formData.topic, rating: 5, message: formData.message.trim(),
          teacherName: formData.name.trim(), teacherEmail: formData.senderEmail.trim(), schoolName: formData.schoolName.trim()
        }).catch(() => {});
      }
      if (!lead.ok && !emailDelivered) {
        toast.error(`We could not save your message. Please email us directly at ${BRAND_EMAILS.contact}.`);
        return;
      }
      setSubmitted(true);
      trackEvent('pilot_enquiry', { source: isPilot ? 'pilot_cta' : 'contact_form', topic: formData.topic });
      toast.success(isPilot
        ? 'Free school pilot request received. No payment or card needed. We will reply by email.'
        : 'Message received. We will reply by email.');
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = window.setTimeout(() => {
        setSubmitted(false);
        setFormData({ name: '', email: BRAND_EMAILS.contact, senderEmail: '', schoolName: '', topic: 'Support', message: '' });
      }, 6000);
    } catch (err: any) {
      console.error('Contact form submission failed:', err);
      toast.error(`Could not submit right now. Please email us directly at ${BRAND_EMAILS.contact}.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const navigateSafe = onNavigate || (() => {});

  return (
    <div className="space-y-12 pb-16 overflow-x-hidden">
      {/* Contact Hero Segment */}
      <header className="bg-[#0D2B52] text-white rounded-2xl border-2 border-[#D4A017] p-6 sm:p-10 lg:p-12 overflow-hidden">
        <div className="max-w-4xl space-y-5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
            SMART PE INDIA · Plan Smarter. Teach Better. · Direct Educator Support
          </p>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight font-display">
            Contact SmartPE India - Start Free School Pilot &amp; Support
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-3xl leading-relaxed font-medium">
            Whether you are a PE teacher with a question, a Principal looking to launch a 1-Term Free Pilot across a CBSE school, or a colleague requesting a feature — your message goes directly to L Samy, PE Teacher, 15+ years, Founder and Physical Education Lead.
          </p>

          <DualActionButtons
            onNavigate={navigateSafe}
            primaryLabel="Start Free School Pilot"
            primaryHref="#contact-form"
            primaryTabId="contact"
            className="pt-1"
          />

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-2">
            <a 
              href={`mailto:${BRAND_EMAILS.contact}`}
              className="min-h-[44px] px-5 py-3 bg-white/10 text-white rounded-xl font-bold text-xs uppercase tracking-wider border border-white/25 hover:bg-white/20 transition-all flex items-center gap-2.5"
            >
              <Mail size={16} className="text-[#D4A017]" />
              <span>{BRAND_EMAILS.contact}</span>
            </a>
            <span className="text-xs font-bold uppercase tracking-wider text-[#D4A017]">
              Typical response within 12–24 working hours (privacy requests within 72 hours)
            </span>
          </div>

          <SocialLinks variant="dark" className="pt-2" />
        </div>
      </header>

      {/* Grid of Reasons to Write */}
      <section className="space-y-8">
        <div className="text-center md:text-left space-y-2">
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#0D2B52]">Channels</span>
          <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight">Dedicated emails. Four ways to reach us.</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              num: "01",
              title: "General enquiries",
              desc: "Questions about school rollouts, board integration talks, seminars, or standard feature permissions.",
              email: BRAND_EMAILS.info
            },
            {
              num: "02",
              title: "Teacher support",
              desc: "Account management, class sign-in, or custom metrics calculations help is free for working PE teachers.",
              email: BRAND_EMAILS.contact
            },
            {
              num: "03",
              title: "Bug reports",
              desc: "Spotted a glitch on active screens? Submit details immediately to the developer for a near-instant hotfix.",
              email: BRAND_EMAILS.admin
            },
            {
              num: "04",
              title: "Feature requests",
              desc: "A specific sport diagram or special national test battery you want added? Let us know.",
              email: BRAND_EMAILS.contact
            }
          ].map((item, idx) => (
            <div 
              key={idx} 
              className="bg-white p-6 rounded-3xl border-2 border-slate-300 hover:border-slate-900 transition-all hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex flex-col justify-between"
            >
              <div className="space-y-4">
                <span className="text-lg font-black text-slate-300 block">{item.num}</span>
                <h4 className="font-black text-slate-900 uppercase tracking-wider text-sm">{item.title}</h4>
                <p className="text-xs text-slate-500 font-semibold leading-relaxed">{item.desc}</p>
              </div>
              <div className="pt-4 border-t border-slate-100 mt-6 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-400">{item.email}</span>
                <a 
                  href={`mailto:${item.email}?subject=[SmartPE India] ${item.title}`}
                  className="text-xs font-black text-[#FF6B00] hover:text-[#0D2B52] transition-colors uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <span>Email</span>
                  <span>&rarr;</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Form & Disclaimer row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        {/* Left Form */}
        <div id="contact-form" className="lg:col-span-7 bg-[#0D2B52] text-white p-8 md:p-12 rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] space-y-6 scroll-mt-24">
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase text-[#D4A017] tracking-widest">{isPilot ? 'Free School Pilot — no card, no payment' : 'Feedback & Bug Reports'}</span>
            <h3 className="text-2xl md:text-3xl font-black uppercase tracking-tight">Found a glitch? Tell us — we fix fast.</h3>
            <p className="text-slate-300 text-xs font-medium max-w-xl">
              SmartPE India is built and maintained by a senior educator who ships product daily. There is no support ticket queue, no third-party contractor handover — your report goes right to the creator.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-300 block mb-1 tracking-wider">Your Name</label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="L Samy"
                  className="w-full bg-white/5 border-2 border-white/15 focus:border-[#FF6B00] rounded-xl px-4 py-3 text-sm text-white outline-none transition-colors"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-300 block mb-1 tracking-wider">Your Email</label>
                <input 
                  type="email" 
                  required
                  value={formData.senderEmail}
                  onChange={e => setFormData({...formData, senderEmail: e.target.value})}
                  placeholder="samy@school.edu.in"
                  className="w-full bg-white/5 border-2 border-white/15 focus:border-[#FF6B00] rounded-xl px-4 py-3 text-sm text-white outline-none transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black uppercase text-slate-300 block mb-1 tracking-wider">School/College Name</label>
                <input 
                  type="text" 
                  value={formData.schoolName}
                  onChange={e => setFormData({...formData, schoolName: e.target.value})}
                  placeholder="Public PE Academy"
                  className="w-full bg-white/5 border-2 border-white/15 focus:border-[#FF6B00] rounded-xl px-4 py-3 text-sm text-white outline-none transition-colors"
                />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-slate-300 block mb-1 tracking-wider">Subject / Purpose</label>
                <select 
                  value={formData.topic}
                  onChange={e => setFormData({...formData, topic: e.target.value})}
                  className="w-full bg-slate-900 border-2 border-white/15 focus:border-[#FF6B00] rounded-xl px-4 py-3 text-sm text-white outline-none transition-colors"
                >
                  <option value="pilot">Start Free School Pilot (no card, no payment)</option>
                  <option value="Support">Account Support</option>
                  <option value="Bug">Report a Bug / Glitch</option>
                  <option value="Feature">Suggest sports feature</option>
                  <option value="School">School/Roster Setup</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-black uppercase text-slate-300 block mb-1 tracking-wider">Your message</label>
              <textarea 
                rows={4}
                required
                value={formData.message}
                onChange={e => setFormData({...formData, message: e.target.value})}
                placeholder="Give us details or context directly..."
                className="w-full bg-white/5 border-2 border-white/15 focus:border-[#FF6B00] rounded-xl px-4 py-3 text-sm text-white outline-none transition-colors resize-none"
              />
            </div>

            <button 
              type="submit"
              disabled={isSubmitting || submitted}
              className="w-full py-4 bg-[#FF6B00] text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-orange-600 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  <span>Sending message...</span>
                </>
              ) : submitted ? (
                <>
                  <CheckCircle2 size={16} className="text-white" />
                  <span>Message Sent Successfully!</span>
                </>
              ) : (
                <>
                  <Send size={16} />
                  <span>Send direct message</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Disclaimer Card */}
        <div className="lg:col-span-5 bg-white p-8 md:p-10 rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] flex flex-col justify-between">
          <div className="space-y-6">
            <span className="w-12 h-12 bg-orange-100 rounded-2xl flex items-center justify-center text-[#FF6B00] font-black border border-orange-200">
              <AlertCircle size={22} />
            </span>
            <h4 className="font-black text-slate-900 uppercase tracking-tight text-lg">Quietly responsible.</h4>
            <ul className="space-y-4 text-xs font-semibold text-slate-600 leading-relaxed list-none">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-[#FF6B00] flex-shrink-0 mt-0.5" />
                <span>We process the account, school, student, support, and usage data described in our Privacy Policy — please enter only what is needed.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-[#FF6B00] flex-shrink-0 mt-0.5" />
                <span>No advertisements or targeted ads to children. We do use GA4 page/feature analytics (not aggregated-only; student names/scores are stripped from events) and login/usage logs, as described in our Privacy Policy.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 size={16} className="text-[#FF6B00] flex-shrink-0 mt-0.5" />
                <span>All core planning outputs are drafting suggestions. Physical Education teachers must verify safety recommendations before using on school playgrounds.</span>
              </li>
            </ul>
          </div>
          <div className="pt-6 border-t border-slate-100 mt-8 text-[11px] text-slate-400 font-bold uppercase tracking-wider">
            🔐 Privacy & Admin direct: <span className="text-[#0A1C2A]">{BRAND_EMAILS.admin}</span>
          </div>
        </div>
      </section>

      {/* FAQ Row/Accordions */}
      <section className="space-y-8 max-w-4xl mx-auto">
        <div className="text-center space-y-2">
          <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#0D2B52]">Q&A</span>
          <h2 className="text-2xl md:text-3xl font-black uppercase tracking-tight">A few quick answers before you write.</h2>
        </div>

        <div className="space-y-4">
          {[
            {
              q: "Is SmartPE India really free?",
              a: "PE teachers get a Founding Educator Pass free for 1 year, active automatically on signup with no card or payment. After that, Pro is optional at ₹299/year. Schools start with a free 1-term pilot, then optionally ₹1,999/year for the whole school. No auto-charge for the free pass or pilot."
            },
            {
              q: "How fast will I get a reply?",
              a: `General and support emails sent to ${BRAND_EMAILS.contact} or ${BRAND_EMAILS.info} are typically answered within 12–24 working hours. Privacy, DPA, and data-deletion requests are answered within 72 hours. Standard suggestions are triaged weekly, while critical bug reports on live features are prioritized.`
            },
            {
              q: "Who handles support?",
              a: "L Samy, PE Teacher, 15+ years, Founder and Physical Education Lead. You speak directly with an active CBSE physical educator rather than an outsourced ticket queue."
            },
            {
              q: "Can my school roll this out department-wide?",
              a: `Absolutely! Contact us at ${BRAND_EMAILS.contact} with your school's name, board type (CBSE/ICSE/State), and estimated student count to start a Free 1-Term School Pilot.`
            }
          ].map((faq, idx) => (
            <div 
              key={idx} 
              className="bg-white p-6 rounded-2xl border-2 border-slate-200 hover:border-slate-800 transition-colors"
            >
              <h4 className="font-black text-slate-900 uppercase tracking-wide text-sm flex items-center gap-2 mb-2">
                <HelpCircle size={16} className="text-[#FF6B00]" />
                <span>{faq.q}</span>
              </h4>
              <p className="text-xs text-slate-600 font-semibold leading-relaxed pl-6">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      <PageEditorialGuide
        guide={PAGE_EDITORIAL_GUIDES.contact}
        onNavigate={navigateSafe}
        showHeroHeader={false}
      />
    </div>
  );
};

export default Contact;

