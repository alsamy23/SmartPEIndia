import React, { useState, useEffect } from 'react';
import { 
  Check, 
  Sparkles, 
  Zap, 
  ShieldCheck, 
  Building2, 
  HelpCircle, 
  CreditCard, 
  ArrowRight, 
  Gift, 
  QrCode, 
  FileText,
  PhoneCall,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { toast } from '../services/toast';
import { trackEvent } from '../services/analytics';
import { submitSchoolInvoiceRequest } from '../services/emailService';
import { PageEditorialGuide } from './seo/PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './seo/pageGuidesData.ts';
import { DualActionButtons } from './SiteNavigation.tsx';
import { saveLead } from '../services/leadService.ts';

interface PricingAndPlansProps {
  userEmail?: string | null;
  onSelectPlan?: (planName: string) => void;
  onNavigate?: (tab: any) => void;
}

export const PricingAndPlans: React.FC<PricingAndPlansProps> = ({
  userEmail,
  onSelectPlan,
  onNavigate
}) => {
  const [selectedPlanModal, setSelectedPlanModal] = useState<string | null>(null);
  const [schoolName, setSchoolName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    trackEvent('pricing_view', { source: 'subscription_plans_tab', plan_highlighted: 'founding_pass' });
  }, []);

  const plans = [
    {
      id: 'founding_pass',
      name: 'Founding Educator Pass',
      tagline: '1-Year Complimentary Full Access for Indian PE Teachers',
      priceAnnual: '₹0',
      popular: true,
      badge: '100% FREE FOR 1 YEAR',
      features: [
        'Full AI PE Lesson Plan Generator (CBSE/ICSE/State)',
        'Khelo India Fitness Battery & Percentile Calculators',
        'Yearly & Weekly Academic Curriculum Planners',
        'Theory Master Resources & Notes Generator',
        'AI Game Rules Bot & PE Classroom Timers',
        'Founding Educator Certificate Badge'
      ],
      buttonText: 'Start Free — Try the Tools',
      buttonVariant: 'primary' as const
    },
    {
      id: 'teacher_pro',
      name: 'PE Teacher Pro',
      tagline: 'Optional, after your free founding year — for individual PE professionals & coaches',
      priceAnnual: '₹299/year',
      popular: false,
      badge: 'AFFORDABLE INDIVIDUAL PASS',
      features: [
        'All Features in Founding Educator Pass',
        'Unlimited Board-Pattern CBSE Test Paper Generation',
        'High-Resolution Diagrams & Export to PDF / Word',
        'AI Sports Movement & Biomechanics Video Lab',
        'Parent Letter Drafter & School Notices',
        'Priority AI Response & Support (Within 24 Working Hours)'
      ],
      buttonText: 'Ask About Pro — ₹299/year',
      buttonVariant: 'secondary' as const
    },
    {
      id: 'school_unlimited',
      name: 'School / Institution Pass',
      tagline: 'Whole school, after a free 1-term pilot — complete PE department suite',
      priceAnnual: '₹1,999/year',
      popular: false,
      badge: 'FOR ENTIRE PE DEPARTMENT',
      features: [
        'Unlimited Teacher Accounts per School Campus',
        'Principal Inspection Dashboard & Audit Reports',
        'Centralized Khelo India Student Fitness Database',
        'Custom School Name & Logo Branding on all PDFs',
        'School Purchase Order & Tax Invoice Support',
        'Dedicated Onboarding Assistance by Founder L Samy'
      ],
      buttonText: 'Start Free School Pilot',
      buttonVariant: 'outline' as const
    }
  ];

  const handlePlanClick = (planId: string, planName: string) => {
    trackEvent('resource_viewed', { resource_name: planName, category: 'subscription_plans' });
    if (planId === 'founding_pass') {
      // Free pass is active automatically on signup — no form, no payment.
      navigateSafe('cbse-pe-lesson-planner');
      return;
    }
    trackEvent('pilot_enquiry', { source: 'pricing_plan_click', plan_name: planName });
    setSelectedPlanModal(planName);
  };

  const handleInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanModal || isSubmitting) return;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (phone.trim() && (cleanPhone.length < 10 || cleanPhone.length > 15)) {
      toast.error('Please enter a valid WhatsApp/phone number, or leave it blank.');
      return;
    }
    setIsSubmitting(true);
    try {
      const lead = await saveLead({ name: schoolName.trim() || 'School enquiry', email: userEmail || 'no-email@smartpeindia.app', schoolName: schoolName.trim(), topic: 'pilot', message: `Free school pilot / invoice request: ${selectedPlanModal}`, phone: phone.trim(), source: 'pricing' });
      const result = await submitSchoolInvoiceRequest({
        planName: selectedPlanModal,
        billingCycle: 'annual',
        schoolName: schoolName.trim(),
        phone: phone.trim(),
        contactEmail: userEmail || undefined
      });
      if (result.success || lead.ok) {
        trackEvent('pilot_enquiry', { source: 'pricing_invoice_submit', plan_name: selectedPlanModal });
        toast.success(`Request for "${selectedPlanModal}" sent! We will contact you at ${phone || userEmail}.`);
        setSelectedPlanModal(null);
        setSchoolName('');
        setPhone('');
      } else {
        toast.error(result.message || 'Could not send request right now. Please email contact@smartpeindia.app.');
      }
    } catch {
      toast.error('Network error submitting request. Please email contact@smartpeindia.app.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const navigateSafe = onNavigate || (() => {});

  return (
    <div className="max-w-6xl mx-auto space-y-10 p-4 md:p-8 overflow-x-hidden">
      {/* Header */}
      <header className="bg-[#0D2B52] text-white rounded-2xl p-6 sm:p-8 lg:p-10 border-2 border-[#D4A017] text-center space-y-4">
        <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
          SMART PE INDIA · Plan Smarter. Teach Better. · Affordable PE School Plans
        </p>
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight font-display">
          Pricing + Free Pilot for Schools - SmartPE India
        </h1>
        <p className="text-slate-200 font-medium text-sm sm:text-base leading-relaxed max-w-3xl mx-auto">
          One simple story: PE teachers get a free Founding Educator Pass for 1 year — active automatically on signup, no card, no payment. After that, Pro is optional at ₹299/year. Schools start with a free 1-term pilot (no card), then optionally ₹1,999/year for the whole school. No auto-charge for the free pass or pilot.
        </p>
        <DualActionButtons
          onNavigate={navigateSafe}
          primaryLabel="View School Plans"
          primaryHref="#pricing-plans-toggle"
          primaryTabId="subscription-plans"
          className="justify-center pt-2 max-w-xl mx-auto"
        />

      </header>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 xl:gap-8 pt-2">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`relative bg-white rounded-[2.5rem] border-4 border-slate-900 p-6 xl:p-8 min-w-0 flex flex-col justify-between transition-all ${
              plan.popular ? 'shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] lg:-translate-y-1 ring-4 ring-primary/20' : 'shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]'
            }`}
          >
            {plan.badge && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-primary text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-md whitespace-nowrap">
                {plan.badge}
              </div>
            )}

            <div className="space-y-6 pt-2 min-w-0">
              <div>
                <h3 className="text-2xl font-black text-slate-900 uppercase font-display">{plan.name}</h3>
                <p className="text-xs text-slate-500 font-bold mt-1 min-h-[32px]">{plan.tagline}</p>
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-3xl xl:text-4xl font-black text-slate-900 tracking-tight break-words">
                    {plan.priceAnnual}
                  </span>                </div>
                <p className="text-[11px] font-black uppercase tracking-wider text-emerald-600">
                  {plan.id === 'founding_pass' ? 'Free for 1 year · active automatically on signup · no card, no payment' : plan.id === 'teacher_pro' ? 'Optional after founding year · no auto-charge' : 'Free 1-term pilot first · no card for pilot · PO/invoice available'}
                </p>
              </div>

              <div className="border-t-2 border-slate-100 pt-6 space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Included Features</p>
                {plan.features.map((feat, idx) => (
                  <div key={idx} className="flex items-start space-x-2 text-xs font-bold text-slate-700">
                    <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8">
              <button
                onClick={() => handlePlanClick(plan.id, plan.name)}
                className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] transition-all flex items-center justify-center space-x-2 ${
                  plan.id === 'founding_pass'
                    ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                    : 'bg-primary text-white hover:bg-primary-container'
                }`}
              >
                <span>{plan.buttonText}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* One clear timeline */}
      <div className="bg-[#F5F7FA] rounded-[2rem] border-2 border-[#0D2B52]/10 p-6 md:p-8 text-center space-y-2">
        <h2 className="text-lg md:text-xl font-black uppercase font-display text-[#0D2B52]">How pricing works</h2>
        <p className="text-sm font-semibold text-slate-700 leading-relaxed">
          Teachers: free tools now → Founding Educator Pass free for 1 year → optional Pro ₹299/year.
          Schools: free 1-term pilot → optional ₹1,999/year for the whole school.
          No card needed for the free pass or pilot, and no auto-charge.
        </p>
      </div>

      {/* School Purchase Order / GST Invoice Section */}
      <div className="bg-slate-900 text-white rounded-[2.5rem] p-8 md:p-12 border-4 border-slate-900 shadow-xl flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white/10 rounded-full text-xs font-black uppercase tracking-widest text-amber-400">
            <Building2 size={14} />
            <span>School Purchasing & Billing</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black uppercase font-display">Need a School Purchase Order or GST Invoice?</h2>
          <p className="text-xs md:text-sm text-slate-300 font-medium leading-relaxed">
            We provide official tax invoices for school accounting departments, multi-branch discounts, and custom school setup.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <button
            onClick={() => setSelectedPlanModal('School / Institution Pass — Free 1-Term Pilot')}
            className="px-8 py-4 bg-primary text-white font-black text-xs uppercase tracking-widest rounded-2xl hover:bg-primary-container transition-all shadow-lg flex items-center justify-center space-x-2"
          >
            <FileText size={16} />
            <span>Start Free School Pilot / Request Invoice</span>
          </button>
          <a
            href="mailto:contact@smartpeindia.app?subject=School%20Purchase%20Order%20Inquiry"
            className="px-8 py-4 bg-white/10 text-white border border-white/20 font-black text-xs uppercase tracking-widest rounded-2xl hover:bg-white/20 transition-all flex items-center justify-center space-x-2"
          >
            <PhoneCall size={16} />
            <span>contact@smartpeindia.app</span>
          </a>
        </div>
      </div>

      {/* Payment / Invoice Request Modal */}
      {selectedPlanModal && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-[2.5rem] border-4 border-slate-900 p-8 shadow-2xl relative space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#0D2B52]">Book free pilot / Talk to us</p>
                <h3 className="text-2xl font-black text-slate-900 uppercase font-display">{selectedPlanModal}</h3>
              </div>
              <button
                onClick={() => setSelectedPlanModal(null)}
                className="w-10 h-10 bg-slate-100 rounded-full font-black text-slate-500 hover:text-slate-900 flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 font-medium">
              No payment is taken here. Tell us your school and how to reach you — we will confirm your free 1-term pilot, or send a quote/invoice if you choose a paid plan later.
            </p>

            <form onSubmit={handleInvoiceSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 mb-1">
                  School / Institution Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. St. Mary's Academy, Delhi"
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl font-bold text-sm outline-none focus:border-primary transition-all"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-700 mb-1">
                  WhatsApp / Phone Number (optional)
                </label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl font-bold text-sm outline-none focus:border-primary transition-all"
                />
              </div>

              <div className="bg-emerald-50 border-2 border-emerald-200 p-4 rounded-2xl space-y-2">
                <p className="text-xs font-black text-emerald-900 uppercase tracking-wide flex items-center space-x-1.5">
                  <CheckCircle2 size={14} className="text-emerald-600" />
                  <span>No payment now</span>
                </p>
                <p className="text-[11px] text-emerald-800 font-medium">
                  Free pilot and founding pass need no card and no payment. Paid plans are confirmed by quote, purchase order and invoice first.
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-primary text-white border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary-container transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : null}
                <span>{isSubmitting ? 'Sending Request...' : 'Send Enquiry — No Payment Now'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      <PageEditorialGuide
        guide={PAGE_EDITORIAL_GUIDES['subscription-plans']}
        onNavigate={navigateSafe}
        showHeroHeader={false}
      />
    </div>
  );
};

export default PricingAndPlans;
