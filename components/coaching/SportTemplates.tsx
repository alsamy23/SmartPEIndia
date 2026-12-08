import React, { useState, useMemo } from 'react';
import { 
  Trophy, 
  Activity, 
  Target, 
  Layers, 
  ShieldCheck, 
  BookOpen, 
  Flame, 
  Zap,
  CheckCircle2,
  ChevronRight,
  Search,
  Filter,
  Sparkles,
  Sliders,
  Check,
  Clock,
  Ruler,
  Gamepad2,
  ClipboardList,
  Copy
} from 'lucide-react';
import { 
  SPORT_TEMPLATES, 
  CoachingSportId, 
  COACHING_SCALE_LABELS,
  SportTemplate 
} from '../../services/academyService';
import { SKILL_PRESETS_META } from '../../services/coachingSkillsDatabase';
import {
  generateStandardizedTestSetupGuideline,
  InternationalAssessmentStandard,
  StandardizedTestGuidelineResult
} from '../../services/coachingAiService';
import {
  localAcademyStore,
  buildGuidelineCacheKey
} from '../../services/localAcademyStore';
import { safeCopyToClipboard } from '../../utils/safeBrowser';
import { showToast } from '../../services/toast';

export const SportTemplates: React.FC = () => {
  const [selectedSport, setSelectedSport] = useState<CoachingSportId>('football');
  const [selectedPillar, setSelectedPillar] = useState<'all' | 'technical' | 'tactical' | 'physical' | 'gameBehaviour'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPresetFilter, setSelectedPresetFilter] = useState<'all' | 'core' | 'development' | 'master40'>('all');

  // Task 1: Head Sports Scientist Standardized Test Setup & Coach Guideline state
  const [protocolSkillName, setProtocolSkillName] = useState<string>('Slalom Dribble & Ball Control');
  const [protocolAge, setProtocolAge] = useState<number>(12);
  const [protocolStandard, setProtocolStandard] = useState<InternationalAssessmentStandard | 'Auto-Select Best Standard'>('Auto-Select Best Standard');
  const [isGeneratingProtocol, setIsGeneratingProtocol] = useState(false);
  const [generatedProtocol, setGeneratedProtocol] = useState<StandardizedTestGuidelineResult | null>(null);
  const [cachedOfflineIndicator, setCachedOfflineIndicator] = useState(false);

  const currentTemplate: SportTemplate = SPORT_TEMPLATES[selectedSport] || SPORT_TEMPLATES.football;

  const handleGenerateProtocol = async () => {
    setIsGeneratingProtocol(true);
    const skillInput = protocolSkillName || currentTemplate.skills[0]?.name || 'Core Skill';
    const cacheKey = buildGuidelineCacheKey(selectedSport, skillInput, protocolAge);
    try {
      const res = await generateStandardizedTestSetupGuideline({
        sport: selectedSport,
        skillName: skillInput,
        age: protocolAge,
        standardReference: protocolStandard
      });
      await localAcademyStore.saveGuideline({
        key: cacheKey,
        sport: selectedSport,
        testId: skillInput,
        age: protocolAge,
        guideline: res,
        updatedAt: new Date().toISOString()
      });
      setGeneratedProtocol(res);
      setCachedOfflineIndicator(true);
      showToast('Standardized ground-ready protocol generated & cached offline!', 'success');
    } catch {
      const cached = await localAcademyStore.getGuideline(cacheKey);
      if (cached?.guideline) {
        setGeneratedProtocol(cached.guideline);
        setCachedOfflineIndicator(true);
        showToast('Loaded offline cached protocol from browser storage.', 'info');
      } else {
        showToast('Could not generate protocol right now.', 'error');
      }
    } finally {
      setIsGeneratingProtocol(false);
    }
  };

  const handleCopyProtocol = async () => {
    if (!generatedProtocol) return;
    const summary = [
      `${generatedProtocol.officialTestName} (${generatedProtocol.internationalStandardReference})`,
      `Setup Time: <= ${generatedProtocol.setupTimeMinutes} mins`,
      `Equipment: ${generatedProtocol.equipmentAndMeasurements.equipmentList.join(', ')}`,
      `Measurements: ${generatedProtocol.equipmentAndMeasurements.groundMeasurementsMetricAndFeet.join(' | ')}`,
      `Warm-Up: ${generatedProtocol.executionRules.warmUpTrial}`,
      `Official Trials: ${generatedProtocol.executionRules.officialTrials}`,
      `Scoring (${generatedProtocol.scoringAndBenchmarks.ageBand}): ${generatedProtocol.scoringAndBenchmarks.scoringFormula}`,
      `Benchmarks -> Beginner: ${generatedProtocol.scoringAndBenchmarks.ranges.beginner} | Developing: ${generatedProtocol.scoringAndBenchmarks.ranges.developing} | Proficient: ${generatedProtocol.scoringAndBenchmarks.ranges.proficient} | Advanced: ${generatedProtocol.scoringAndBenchmarks.ranges.advanced}`,
      `5-Min Lead-Up Game (${generatedProtocol.beginnerLeadUpGame.gameName}): ${generatedProtocol.beginnerLeadUpGame.objective}`
    ].join('\n');
    await safeCopyToClipboard(summary);
    showToast('Protocol copied for ground reference!', 'success');
  };

  const pillarCounts = useMemo(() => {
    const counts = { technical: 0, tactical: 0, physical: 0, gameBehaviour: 0 };
    currentTemplate.skills.forEach(s => {
      const cat = s.category as keyof typeof counts;
      if (counts[cat] !== undefined) counts[cat]++;
    });
    return counts;
  }, [currentTemplate]);

  const filteredSkills = useMemo(() => {
    return currentTemplate.skills.filter(s => {
      // Pillar filter
      if (selectedPillar !== 'all' && s.category !== selectedPillar) return false;

      // Preset filter
      if (selectedPresetFilter === 'core' && !s.isCore) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches = s.name.toLowerCase().includes(q) || 
                        s.description.toLowerCase().includes(q) || 
                        s.coachingCue.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [currentTemplate, selectedPillar, selectedPresetFilter, searchQuery]);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white border-2 border-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-black uppercase tracking-wider">
              Curriculum & 40-Skill Libraries
            </span>
            <span className="text-xs text-slate-400 font-bold">
              Standardized 1–5 Youth Coaching Competencies
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-display">
            Sport Frameworks & Skill Matrices
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Explore comprehensive 40-skill frameworks, foundational core criteria, coaching cues, and training drills.
          </p>
        </div>

        {/* Sport Selector Chips */}
        <div className="flex flex-wrap gap-2">
          {Object.values(SPORT_TEMPLATES).map(tmpl => {
            const isSelected = selectedSport === tmpl.id;
            return (
              <button
                key={tmpl.id}
                onClick={() => setSelectedSport(tmpl.id)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition border-2 flex items-center space-x-2 ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md scale-105'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-900'
                }`}
              >
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tmpl.color }} />
                <span>{tmpl.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sport Overview Hero */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border-2 border-slate-900 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-amber-400">
              {currentTemplate.tagline}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5">{currentTemplate.name}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3.5 py-1.5 bg-emerald-500/20 text-emerald-300 rounded-xl text-xs font-black border border-emerald-400/30 flex items-center space-x-1">
              <Trophy className="w-3.5 h-3.5" />
              <span>{currentTemplate.skills.length} Competencies</span>
            </span>
            <span className="px-3.5 py-1.5 bg-slate-800 rounded-xl text-xs font-bold border border-slate-700">
              {currentTemplate.positions.length} Playing Roles
            </span>
          </div>
        </div>

        {/* Pillar Breakdown Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800">
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Technical Skills</span>
            <span className="text-base font-black text-emerald-400">{pillarCounts.technical} Criteria</span>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Tactical & Game IQ</span>
            <span className="text-base font-black text-blue-400">{pillarCounts.tactical} Criteria</span>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Physical Conditioning</span>
            <span className="text-base font-black text-amber-400">{pillarCounts.physical} Criteria</span>
          </div>
          <div className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Game Behaviour & Mind</span>
            <span className="text-base font-black text-purple-400">{pillarCounts.gameBehaviour} Criteria</span>
          </div>
        </div>

        {/* Positions Pills */}
        <div className="pt-2 border-t border-slate-800">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Specialized Playing Roles</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            {currentTemplate.positions.map(pos => (
              <div key={pos.id} className="p-3 bg-slate-800/80 rounded-xl border border-slate-700">
                <p className="text-xs font-black text-amber-300">{pos.name}</p>
                <p className="text-[11px] text-slate-400 leading-snug mt-1">{pos.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TASK 1: Head Sports Scientist Standardized Test Setup & Coach Guideline Generator */}
      <div className="bg-white border-2 border-slate-900 rounded-3xl p-6 sm:p-8 shadow-md space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b-2 border-slate-100 pb-4">
          <div>
            <div className="flex items-center space-x-2 mb-1">
              <span className="px-2.5 py-0.5 bg-indigo-100 text-indigo-900 rounded-md text-[10px] font-black uppercase tracking-wider">
                Head Sports Scientist AI • Task 1
              </span>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-black uppercase flex items-center gap-1">
                <Clock className="w-3 h-3" /> &lt;3 Min School Ground Setup
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              Standardized Test Setup &amp; Coach Guideline
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              FIFA Grassroots/TDS, AAHPERD, Miller, Mor-Christian &amp; SAI Khelo India protocols using basic cones, whistle, stopwatch, chalk &amp; balls.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateProtocol}
            disabled={isGeneratingProtocol}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-amber-400 font-black rounded-2xl text-xs uppercase tracking-wider shadow-md flex items-center justify-center space-x-2 transition disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isGeneratingProtocol ? 'Building Protocol...' : 'Generate Ground Protocol'}</span>
          </button>
        </div>

        {/* Inputs: Skill, Age (6-18), International Standard */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
              Skill / Test Focus ({currentTemplate.name})
            </label>
            <input
              type="text"
              list="sport-skills-datalist"
              value={protocolSkillName}
              onChange={(e) => setProtocolSkillName(e.target.value)}
              placeholder="e.g. Slalom Dribble, Chest Pass, Wall Volley"
              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-slate-900 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none"
            />
            <datalist id="sport-skills-datalist">
              {currentTemplate.skills.slice(0, 20).map((sk) => (
                <option key={sk.id} value={sk.name} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
              Student Age (6–18 Years)
            </label>
            <input
              type="number"
              min={6}
              max={18}
              value={protocolAge}
              onChange={(e) => setProtocolAge(Math.max(6, Math.min(18, parseInt(e.target.value, 10) || 12)))}
              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-slate-900 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none"
            />
          </div>

          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
              International Standard Reference
            </label>
            <select
              value={protocolStandard}
              onChange={(e) => setProtocolStandard(e.target.value as any)}
              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-slate-900 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 outline-none"
            >
              <option value="Auto-Select Best Standard">Auto-Select Best Standard</option>
              <option value="FIFA Grassroots/TDS">FIFA Grassroots / TDS</option>
              <option value="Mor-Christian">Mor-Christian Skill Battery</option>
              <option value="AAHPERD">AAHPERD Youth Skill Standard</option>
              <option value="Miller">Miller Wall Volley Standard</option>
              <option value="SAI Khelo India">SAI Khelo India National Battery</option>
            </select>
          </div>
        </div>

        {/* Rendered Ground-Ready Guideline Card */}
        {generatedProtocol && (
          <div className="bg-slate-50 border-2 border-slate-900 rounded-2xl p-5 space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px] font-black uppercase">
                    {generatedProtocol.internationalStandardReference}
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-black uppercase">
                    Setup: &le;{generatedProtocol.setupTimeMinutes} Min
                  </span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-[10px] font-black uppercase">
                    {generatedProtocol.scoringAndBenchmarks.ageBand}
                  </span>
                  {cachedOfflineIndicator && (
                    <span className="text-[10px] font-bold text-emerald-700">
                      · Cached Offline
                    </span>
                  )}
                </div>
                <h4 className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
                  {generatedProtocol.officialTestName}
                </h4>
              </div>

              <button
                type="button"
                onClick={handleCopyProtocol}
                className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 flex items-center space-x-1.5 self-start shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Card</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Equipment & Ground Measurements */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                <h5 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-indigo-600" />
                  <span>Equipment &amp; Ground Measurements (m / ft)</span>
                </h5>
                <p className="text-xs text-slate-600 font-medium">{generatedProtocol.equipmentAndMeasurements.layoutSummary}</p>
                <ul className="text-xs text-slate-700 space-y-1 list-disc list-inside">
                  {generatedProtocol.equipmentAndMeasurements.groundMeasurementsMetricAndFeet.map((m, i) => (
                    <li key={i} className="font-semibold">{m}</li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {generatedProtocol.equipmentAndMeasurements.equipmentList.map((eq, i) => (
                    <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-bold">
                      {eq}
                    </span>
                  ))}
                </div>
              </div>

              {/* Execution Rules & Fouls */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                <h5 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-emerald-600" />
                  <span>Execution Rules &amp; Fouls</span>
                </h5>
                <p className="text-xs text-slate-700"><strong>Warm-Up Trial:</strong> {generatedProtocol.executionRules.warmUpTrial}</p>
                <p className="text-xs text-slate-700"><strong>Official Trials:</strong> {generatedProtocol.executionRules.officialTrials}</p>
                <div className="pt-1">
                  <span className="text-[10px] font-black uppercase text-rose-700 block mb-1">Fouls &amp; Penalties:</span>
                  <ul className="text-xs text-slate-700 space-y-1 list-disc list-inside">
                    {generatedProtocol.executionRules.foulsAndPenalties.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Scoring Formula & Age-Group Benchmark Ranges */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h5 className="text-xs font-black uppercase tracking-wider text-slate-900">
                  Scoring Formula &amp; {generatedProtocol.scoringAndBenchmarks.ageBand} Benchmarks
                </h5>
                <span className="text-[11px] font-bold text-slate-500">
                  Unit: {generatedProtocol.scoringAndBenchmarks.unit} ({generatedProtocol.scoringAndBenchmarks.lowerIsBetter ? 'Lower is Better' : 'Higher is Better'})
                </span>
              </div>
              <p className="text-xs text-slate-700 font-medium">{generatedProtocol.scoringAndBenchmarks.scoringFormula}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="p-2.5 bg-slate-100 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-black uppercase text-slate-500 block">Beginner</span>
                  <span className="text-xs font-black text-slate-900">{generatedProtocol.scoringAndBenchmarks.ranges.beginner}</span>
                </div>
                <div className="p-2.5 bg-amber-50 rounded-xl border border-amber-200">
                  <span className="text-[10px] font-black uppercase text-amber-700 block">Developing</span>
                  <span className="text-xs font-black text-amber-950">{generatedProtocol.scoringAndBenchmarks.ranges.developing}</span>
                </div>
                <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-200">
                  <span className="text-[10px] font-black uppercase text-blue-700 block">Proficient</span>
                  <span className="text-xs font-black text-blue-950">{generatedProtocol.scoringAndBenchmarks.ranges.proficient}</span>
                </div>
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                  <span className="text-[10px] font-black uppercase text-emerald-700 block">Advanced</span>
                  <span className="text-xs font-black text-emerald-950">{generatedProtocol.scoringAndBenchmarks.ranges.advanced}</span>
                </div>
              </div>
            </div>

            {/* 5-Minute Beginner Lead-Up Game */}
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-1.5">
                  <Gamepad2 className="w-4 h-4 text-amber-700" />
                  <span>Beginner Lead-Up Game: {generatedProtocol.beginnerLeadUpGame.gameName}</span>
                </h5>
                <span className="px-2 py-0.5 bg-amber-200 text-amber-950 rounded text-[10px] font-black">
                  {generatedProtocol.beginnerLeadUpGame.durationMinutes} Mins Warm-Up
                </span>
              </div>
              <p className="text-xs font-bold text-amber-900">{generatedProtocol.beginnerLeadUpGame.objective}</p>
              <ul className="text-xs text-amber-900/90 space-y-1 list-disc list-inside">
                {generatedProtocol.beginnerLeadUpGame.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Preset Syllabus Packages Overview */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center space-x-2">
          <Sparkles className="w-5 h-5 text-amber-600" />
          <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">
            Flexible Skill Criteria Presets for Coaches
          </h3>
        </div>
        <p className="text-xs text-slate-700 font-medium">
          Coaches and teachers can choose to evaluate basic essentials only (10-12 skills), an intermediate academy syllabus (20 skills), or the complete 40-skill master matrix.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SKILL_PRESETS_META.filter(p => ['core', 'development', 'master40'].includes(p.id)).map(preset => (
            <div 
              key={preset.id}
              onClick={() => setSelectedPresetFilter(preset.id as any)}
              className={`p-4 bg-white rounded-2xl border-2 transition cursor-pointer ${
                selectedPresetFilter === preset.id 
                  ? 'border-slate-900 ring-2 ring-amber-400 shadow-md' 
                  : 'border-amber-200 hover:border-amber-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-amber-100 text-amber-900">
                  {preset.badge}
                </span>
                {selectedPresetFilter === preset.id && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              </div>
              <h4 className="text-xs font-black text-slate-900">{preset.name}</h4>
              <p className="text-[11px] text-slate-600 mt-1">{preset.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Skills Matrix Explorer */}
      <div className="bg-white border-2 border-slate-900 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b-2 border-slate-100 pb-4 gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">
                Skill Competencies & Coaching Cues
              </h3>
              <span className="px-2 py-0.5 bg-slate-900 text-white rounded text-[10px] font-black">
                {filteredSkills.length} of {currentTemplate.skills.length} Listed
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Browse technical cues, instructional guidance, and baseline scoring scale.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search skills..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl pl-8 pr-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900 w-36 sm:w-48"
              />
            </div>

            {/* Pillar Filter Tabs */}
            <div className="flex items-center space-x-1 overflow-x-auto">
              {(['all', 'technical', 'tactical', 'physical', 'gameBehaviour'] as const).map(pill => (
                <button
                  key={pill}
                  onClick={() => setSelectedPillar(pill)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                    selectedPillar === pill
                      ? 'bg-slate-900 text-white shadow-md'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {pill === 'gameBehaviour' ? 'Behaviour' : pill}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Skills Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSkills.map(skill => {
            const pillarBadgeColor = 
              skill.category === 'technical' ? 'bg-emerald-100 text-emerald-800' :
              skill.category === 'tactical' ? 'bg-blue-100 text-blue-800' :
              skill.category === 'physical' ? 'bg-amber-100 text-amber-900' :
              'bg-purple-100 text-purple-800';

            return (
              <div
                key={skill.id}
                className="p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl space-y-2 hover:border-slate-900 transition"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${pillarBadgeColor}`}>
                      {skill.category}
                    </span>
                    {skill.isCore && (
                      <span className="text-[10px] font-black px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded">
                        ★ Core
                      </span>
                    )}
                  </div>
                  {skill.positionSpecificFor && skill.positionSpecificFor.length > 0 && (
                    <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-blue-100 text-blue-800">
                      {skill.positionSpecificFor.join(', ')}
                    </span>
                  )}
                </div>

                <h4 className="text-sm font-black text-slate-900">{skill.name}</h4>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">{skill.description}</p>

                {skill.coachingCue && (
                  <div className="pt-2 border-t border-slate-200">
                    <span className="text-xs text-emerald-700 font-bold bg-emerald-50/80 px-2.5 py-1 rounded-lg block">
                      💡 Coaching Cue: {skill.coachingCue}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Recommended Training Drills */}
        {currentTemplate.drills && currentTemplate.drills.length > 0 && (
          <div className="pt-6 border-t-2 border-slate-100 space-y-4">
            <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">
              Recommended Training Drills & Protocols
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {currentTemplate.drills.map(drill => (
                <div key={drill.id} className="p-4 bg-blue-50/70 border-2 border-blue-900/20 rounded-2xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-blue-200 text-blue-900 rounded">
                      Focus: {drill.skillName}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      Intensity: <strong>{drill.intensity}</strong>
                    </span>
                  </div>
                  <h4 className="text-xs font-black text-blue-950">{drill.drillName}</h4>
                  <p className="text-xs text-slate-700 font-medium">{drill.description}</p>
                  <p className="text-[10px] text-blue-700 font-bold">
                    ⏱ Recommended Frequency: {drill.recommendedFrequency}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
