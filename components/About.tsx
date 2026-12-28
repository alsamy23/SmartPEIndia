import React from 'react';
import { motion } from 'motion/react';
import { Award, GraduationCap, Globe, Shield, Sparkles, Send, Mail, CheckCircle2, ChevronRight, MessageSquare } from 'lucide-react';
import { DualActionButtons, SocialLinks } from './SiteNavigation.tsx';

interface AboutProps {
  onNavigate?: (tab: any) => void;
}

const About: React.FC<AboutProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-16 pb-32 overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative rounded-[2.5rem] md:rounded-[4rem] bg-white border-4 border-slate-900 p-8 md:p-20 shadow-[12px_12px_0px_0px_rgba(10,28,42,1)] overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-[100px] -mr-48 -mt-48 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-orange-500/10 rounded-full blur-[100px] -ml-48 -mb-48 pointer-events-none"></div>
        
        <div className="relative z-10 max-w-4xl space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#0D2B52] border border-[#D4A017] rounded-full text-xs font-black uppercase text-[#D4A017] tracking-widest">
            <Sparkles size={14} />
            <span>About SmartPE India</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-[#0D2B52] tracking-tight leading-tight">
            Built by an educator. For CBSE PE teachers.
          </h1>

          <p className="text-base sm:text-lg text-slate-700 max-w-3xl leading-relaxed font-semibold">
            SmartPE India is Your Digital PE Department — lesson plans, Khelo India fitness data, 30-mark practical registers, HPE + SEWA Compliance records, and inspection reports in one platform. PLAN SMARTER. TEACH BETTER.
          </p>

          <DualActionButtons
            onNavigate={onNavigate || (() => {})}
            primaryLabel="Explore Tools"
            primaryHref="/cbse-pe-lesson-planner"
            primaryTabId="cbse-pe-lesson-planner"
            className="pt-2"
          />

          <div className="flex flex-wrap gap-2 pt-2">
            {[
              { label: 'Lesson Planner', href: '/cbse-pe-lesson-planner', tab: 'cbse-pe-lesson-planner' },
              { label: 'Khelo India Calculator', href: '/khelo-india-fitness-test-calculator', tab: 'khelo-india-fitness-test-calculator' },
              { label: 'Class 11-12 Practical', href: '/cbse-class-12-pe-practical', tab: 'cbse-class-12-pe-practical' },
              { label: 'HPE + SEWA Compliance', href: '/compliance', tab: 'compliance' },
              { label: 'Principal Dashboard', href: '/principal-dashboard', tab: 'principal-dashboard' },
              { label: 'Pricing / Pilot', href: '/pricing', tab: 'subscription-plans' }
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  if (onNavigate) {
                    e.preventDefault();
                    onNavigate(item.tab);
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-[#0D2B52] text-[#0D2B52] hover:text-white text-xs font-extrabold border border-slate-200 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>

          <SocialLinks variant="light" className="pt-2" />
        </div>
      </section>

      {/* Meet the Founder Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left biography */}
        <div className="lg:col-span-7 bg-white p-8 md:p-12 rounded-[2.5rem] border-4 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] space-y-6">
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#0D2B52]">01. OUR FOUNDER</span>
            <h2 className="text-3xl md:text-4xl font-black text-[#0D2B52] tracking-tight uppercase leading-snug">
              Built by L. Samy — for every PE teacher in India.
            </h2>
          </div>

          <div className="space-y-4 text-slate-600 font-semibold leading-relaxed text-sm md:text-base">
            <p>
              SmartPE India is built by <strong className="text-slate-950 font-black">L. Samy, PE Teacher, 15+ years, Founder &amp; Physical Education Lead</strong> — holding <span className="bg-amber-100 text-[#0D2B52] px-2 py-0.5 rounded font-black text-xs">B.P.E.S</span>, <span className="bg-amber-100 text-[#0D2B52] px-2 py-0.5 rounded font-black text-xs">M.P.Ed</span>, <span className="bg-amber-100 text-[#0D2B52] px-2 py-0.5 rounded font-black text-xs">M.Phil</span>, and a <span className="bg-indigo-100 text-[#0D2B52] px-2 py-0.5 rounded font-black text-xs">Post-Graduate Diploma in Yoga</span>. With 15+ years of ground experience across school boards, L. Samy knows what works on an Indian school playground and what wastes a teacher's time.
            </p>
            <p>
              SmartPE India was built out of that direct experience: a clean, purpose-driven digital PE department to help every PE teacher, HOD, and Principal plan better lessons, manage HPE + SEWA Compliance, run smarter classes, and finish paperwork without staying up late.
            </p>
          </div>

          {/* Academic Badges */}
          <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-100">
            {['B.P.E.S, M.P.Ed, M.Phil', 'PG Diploma in Yoga', 'International Exposure', 'NEP 2020 curriculum expertise'].map((badge, idx) => (
              <span key={idx} className="px-3.5 py-1.5 bg-slate-100 rounded-full text-xs font-black text-slate-800 uppercase tracking-wider border border-slate-200">
                {badge}
              </span>
            ))}
          </div>
        </div>

        {/* Right feature cards mimicking the mockup */}
        <div className="lg:col-span-5 space-y-6">
          {[
            {
              icon: GraduationCap,
              color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
              title: 'Academic depth',
              desc: 'Built by a physical educator holding advanced qualifications in B.P.E.S, M.P.Ed, M.Phil, and a PG Diploma in Yoga.'
            },
            {
              icon: Globe,
              color: 'text-[#FF6B00] bg-orange-50 border-orange-100',
              title: 'Cross-border experience',
              desc: 'Based on teaching and coaching across India and abroad — uniting global standards with Indian school ground realities'
            },
            {
              icon: Award,
              color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
              title: 'Curriculum-first',
              desc: 'Aligned with CBSE Physical Education, ICSE guidelines, NEP 2020, and Khelo India–aligned fitness testing protocols'
            },
            {
              icon: Shield,
              color: 'text-cyan-600 bg-cyan-50 border-cyan-100',
              title: 'Free for teachers',
              desc: 'Core PE planning and assessment tools are free for teachers. Funded by optional school workspace plans, never commercial ads'
            }
          ].map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <div 
                key={idx} 
                className="bg-white p-6 rounded-3xl border-2 border-slate-300 hover:border-slate-900 transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,0.05)] hover:shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] flex gap-4"
              >
                <div className={`w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center border font-black ${feature.color}`}>
                  <Icon size={20} />
                </div>
                <div className="space-y-1">
                  <h4 className="font-black text-[#0D2B52] uppercase tracking-wide text-sm">{feature.title}</h4>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed">{feature.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Give evenings back block (Deep Dark Navy Blue background) */}
      <section className="bg-[#0D2B52] text-white rounded-[3rem] p-8 md:p-16 border-4 border-slate-900 shadow-[12px_12px_0px_0px_rgba(15,23,42,1)] overflow-hidden relative">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-[80px] pointer-events-none"></div>
        
        <div className="relative z-10 max-w-4xl space-y-6 mb-12">
          <span className="px-4 py-1.5 bg-white/10 rounded-full text-[10px] font-black uppercase tracking-widest inline-block text-[#FF6B00]">02. OUR MISSION</span>
          <h2 className="text-3xl md:text-5xl font-black uppercase tracking-tight leading-[1.1]">
            Give every Indian PE teacher <br className="hidden sm:block" />
            their evenings back.
          </h2>
          <p className="text-slate-300 text-sm md:text-base font-medium max-w-3xl leading-relaxed">
            A PE teacher in an Indian school is, on a given day, a coach, curriculum planner, data analyst, parent liaison, and event manager — usually with limited budget for digital tools. SmartPE India consolidates that whole workflow into one mobile-first digital PE department with free core teacher tools. That is our entire mission.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              title: "Teachers first",
              desc: "Every feature begins with one question — does it save a PE teacher their evening train of paperwork?"
            },
            {
              title: "Curriculum-honest",
              desc: "No fluff. Pure academic plans, drills, benchmarks, structured schedules, correct period timings and safety notes."
            },
            {
              title: "Mobile-respecting",
              desc: "Most PE teachers plan on a phone between running on physical grounds. The app is crafted with mobile-first precision."
            },
            {
              title: "Quietly Indian",
              desc: "Aligned by default with CBSE/ICSE framework requirements and Khelo India testing protocols."
            }
          ].map((item, idx) => (
            <div key={idx} className="p-6 bg-white/5 border border-white/10 rounded-2xl flex flex-col justify-between hover:bg-white/10 transition-colors">
              <h4 className="font-black text-white uppercase tracking-wider text-xs mb-3 border-b border-white/10 pb-2">{item.title}</h4>
              <p className="text-[11px] text-slate-300 font-medium leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* School-grade layout disclaimer */}
      <section className="bg-slate-50 border-4 border-slate-900 border-dashed rounded-[3rem] p-8 md:p-12 text-center max-w-3xl mx-auto space-y-4">
        <h3 className="font-black text-slate-900 uppercase tracking-tight text-lg">School-grade by design, not by marketing.</h3>
        <p className="text-xs text-slate-500 font-semibold leading-relaxed">
          We pride ourselves on solid engineering. There are no distracting ads, no selling of student data, and no useless bells and whistles. Only physical education, digitized with care.
        </p>
      </section>
    </div>
  );
};

export default About;
