import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Search,
  Sparkles,
  Ruler,
  Gamepad2,
  ClipboardList,
  Copy
} from 'lucide-react';
import {
  SPORT_TEMPLATES,
  CoachingSportId,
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

  const handleSelectSport = (sportId: CoachingSportId) => {
    setSelectedSport(sportId);
    const nextTemplate = SPORT_TEMPLATES[sportId];
    if (nextTemplate && nextTemplate.skills.length > 0) {
      setProtocolSkillName(nextTemplate.skills[0].name);
    }
    setGeneratedProtocol(null);
  };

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
      `Assessment Trials: ${generatedProtocol.executionRules.officialTrials}`,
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
      if (selectedPillar !== 'all' && s.category !== selectedPillar) return false;
      if (selectedPresetFilter === 'core' && !s.isCore) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          s.name.toLowerCase().includes(q) ||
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
      <div className="bg-white border-2 border-[#0A1931] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#D4AF37] mb-1">
            Curriculum &amp; 40-Skill Libraries &middot; Standardized 1–5 Scale
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0A1931] tracking-tight font-display">
            Sport Frameworks &amp; Skill Matrices
          </h1>
          <p className="text-xs text-slate-600 font-medium mt-1">
            Explore 40-skill frameworks, foundational core criteria, coaching cues, and ground-ready drills.
          </p>
        </div>

        {/* Sport Selector */}
        <div className="flex flex-wrap gap-2">
          {Object.values(SPORT_TEMPLATES).map(tmpl => {
            const isSelected = selectedSport === tmpl.id;
            return (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => handleSelectSport(tmpl.id)}
                className={`px-3.5 min-h-[44px] rounded-xl text-xs font-black uppercase tracking-wider transition border-2 flex items-center space-x-2 ${
                  isSelected
                    ? 'bg-[#0A1931] text-white border-[#0A1931] shadow-sm'
                    : 'bg-white text-[#0A1931] border-slate-300 hover:border-[#0A1931]'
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
      <div className="bg-[#0A1931] text-white rounded-2xl p-6 sm:p-8 border-2 border-[#D4AF37] shadow-lg space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#D4AF37]">
              {currentTemplate.tagline}
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5">{currentTemplate.name}</h2>
          </div>
          <p className="text-xs font-bold text-slate-200 tabular-nums">
            {currentTemplate.skills.length} Competencies &middot; {currentTemplate.positions.length} Playing Roles
          </p>
        </div>

        {/* Pillar Breakdown Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/15 tabular-nums">
          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] font-bold text-slate-300 uppercase block">Technical Skills</span>
            <span className="text-base font-black text-[#D4AF37]">{pillarCounts.technical} Criteria</span>
          </div>
          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] font-bold text-slate-300 uppercase block">Tactical &amp; Game IQ</span>
            <span className="text-base font-black text-white">{pillarCounts.tactical} Criteria</span>
          </div>
          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] font-bold text-slate-300 uppercase block">Physical Conditioning</span>
            <span className="text-base font-black text-white">{pillarCounts.physical} Criteria</span>
          </div>
          <div className="bg-white/5 p-3 rounded-xl border border-white/10">
            <span className="text-[10px] font-bold text-slate-300 uppercase block">Game Behaviour</span>
            <span className="text-base font-black text-white">{pillarCounts.gameBehaviour} Criteria</span>
          </div>
        </div>

        {/* Positions */}
        <div className="pt-3 border-t border-white/15">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-300 mb-2">Specialized Playing Roles</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            {currentTemplate.positions.map(pos => (
              <div key={pos.id} className="p-3 bg-white/5 rounded-xl border border-white/10">
                <p className="text-xs font-black text-[#D4AF37]">{pos.name}</p>
                <p className="text-[11px] text-slate-300 leading-snug mt-1">{pos.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Head Sports Scientist Standardized Test Setup & Coach Guideline Generator */}
      <div className="bg-white border-2 border-[#0A1931] rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-[#D4AF37] mb-1">
              Sports Scientist Protocol Generator &middot; Under 3 Min School Ground Setup
            </p>
            <h3 className="text-lg sm:text-xl font-black text-[#0A1931] tracking-tight">
              Standardized Test Setup &amp; Coach Guideline
            </h3>
            <p className="text-xs text-slate-600 font-medium mt-0.5">
              FIFA Grassroots/TDS, AAHPERD, Miller, Mor-Christian &amp; Khelo India aligned protocols using basic cones, whistle, stopwatch &amp; chalk.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateProtocol}
            disabled={isGeneratingProtocol}
            className="px-5 min-h-[44px] bg-[#D4AF37] hover:bg-amber-400 text-[#0A1931] font-black rounded-xl text-xs uppercase tracking-wider shadow-sm flex items-center justify-center space-x-2 transition disabled:opacity-50 shrink-0"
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
              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-[#0A1931] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0A1931] outline-none"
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
              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-[#0A1931] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0A1931] outline-none tabular-nums"
            />
          </div>

          <div>
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1">
              International Standard Reference
            </label>
            <select
              value={protocolStandard}
              onChange={(e) => setProtocolStandard(e.target.value as any)}
              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-[#0A1931] rounded-xl px-3 min-h-[44px] text-xs font-bold text-[#0A1931] outline-none"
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
          <div className="bg-slate-50 border-2 border-[#0A1931] rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-600 tabular-nums">
                  {generatedProtocol.internationalStandardReference} &middot; Setup &le;{generatedProtocol.setupTimeMinutes} Min &middot; {generatedProtocol.scoringAndBenchmarks.ageBand}
                  {cachedOfflineIndicator ? ' · Cached Offline' : ''}
                </p>
                <h4 className="text-base sm:text-lg font-black text-[#0A1931] mt-1">
                  {generatedProtocol.officialTestName}
                </h4>
              </div>

              <button
                type="button"
                onClick={handleCopyProtocol}
                className="px-3.5 min-h-[44px] bg-white hover:bg-slate-100 border-2 border-[#0A1931] rounded-xl text-xs font-black text-[#0A1931] flex items-center space-x-1.5 self-start shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Card</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Equipment & Ground Measurements */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                <h5 className="text-xs font-black uppercase tracking-wider text-[#0A1931] flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-[#0A1931]" />
                  <span>Equipment &amp; Ground Measurements (m / ft)</span>
                </h5>
                <p className="text-xs text-slate-600 font-medium">{generatedProtocol.equipmentAndMeasurements.layoutSummary}</p>
                <ul className="text-xs text-slate-700 space-y-1 list-disc list-inside">
                  {generatedProtocol.equipmentAndMeasurements.groundMeasurementsMetricAndFeet.map((m, i) => (
                    <li key={i} className="font-semibold">{m}</li>
                  ))}
                </ul>
                <p className="text-[11px] font-bold text-slate-600 pt-1">
                  Equipment: {generatedProtocol.equipmentAndMeasurements.equipmentList.join(', ')}
                </p>
              </div>

              {/* Execution Rules & Fouls */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                <h5 className="text-xs font-black uppercase tracking-wider text-[#0A1931] flex items-center gap-1.5">
                  <ClipboardList className="w-4 h-4 text-[#0A1931]" />
                  <span>Execution Rules &amp; Fouls</span>
                </h5>
                <p className="text-xs text-slate-700"><strong>Warm-Up Trial:</strong> {generatedProtocol.executionRules.warmUpTrial}</p>
                <p className="text-xs text-slate-700"><strong>Scored Trials:</strong> {generatedProtocol.executionRules.officialTrials}</p>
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
                <h5 className="text-xs font-black uppercase tracking-wider text-[#0A1931]">
                  Scoring Formula &amp; {generatedProtocol.scoringAndBenchmarks.ageBand} Benchmarks
                </h5>
                <span className="text-[11px] font-bold text-slate-500">
                  Unit: {generatedProtocol.scoringAndBenchmarks.unit} ({generatedProtocol.scoringAndBenchmarks.lowerIsBetter ? 'Lower is Better' : 'Higher is Better'})
                </span>
              </div>
              <p className="text-xs text-slate-700 font-medium">{generatedProtocol.scoringAndBenchmarks.scoringFormula}</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
                <div className="p-2.5 bg-slate-100 rounded-xl border border-slate-200">
                  <span className="text-[10px] font-black uppercase text-slate-500 block">Beginner</span>
                  <span className="text-xs font-black text-[#0A1931]">{generatedProtocol.scoringAndBenchmarks.ranges.beginner}</span>
                </div>
                <div className="p-2.5 bg-[#FFF9E6] rounded-xl border border-[#D4AF37]">
                  <span className="text-[10px] font-black uppercase text-[#0A1931] block">Developing</span>
                  <span className="text-xs font-black text-[#0A1931]">{generatedProtocol.scoringAndBenchmarks.ranges.developing}</span>
                </div>
                <div className="p-2.5 bg-blue-50 rounded-xl border border-blue-200">
                  <span className="text-[10px] font-black uppercase text-blue-800 block">Proficient</span>
                  <span className="text-xs font-black text-blue-950">{generatedProtocol.scoringAndBenchmarks.ranges.proficient}</span>
                </div>
                <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200">
                  <span className="text-[10px] font-black uppercase text-emerald-800 block">Advanced</span>
                  <span className="text-xs font-black text-emerald-950">{generatedProtocol.scoringAndBenchmarks.ranges.advanced}</span>
                </div>
              </div>
            </div>

            {/* 5-Minute Beginner Lead-Up Game */}
            <div className="bg-[#FFF9E6] border border-[#D4AF37] rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h5 className="text-xs font-black uppercase tracking-wider text-[#0A1931] flex items-center gap-1.5">
                  <Gamepad2 className="w-4 h-4 text-[#0A1931]" />
                  <span>Beginner Lead-Up Game: {generatedProtocol.beginnerLeadUpGame.gameName}</span>
                </h5>
                <span className="text-[11px] font-black text-[#0A1931] tabular-nums">
                  {generatedProtocol.beginnerLeadUpGame.durationMinutes} Mins
                </span>
              </div>
              <p className="text-xs font-bold text-[#0A1931]">{generatedProtocol.beginnerLeadUpGame.objective}</p>
              <ul className="text-xs text-slate-700 space-y-1 list-disc list-inside">
                {generatedProtocol.beginnerLeadUpGame.rules.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Preset Syllabus Packages Overview */}
      <div className="bg-[#FFF9E6] border-2 border-[#D4AF37] rounded-2xl p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-black text-[#0A1931] uppercase tracking-tight">
            Flexible Skill Criteria Presets for Coaches
          </h3>
          <p className="text-xs text-slate-700 font-medium mt-0.5">
            Select 12 basic essentials, an intermediate 20-skill syllabus, or the complete 40-skill matrix.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SKILL_PRESETS_META.filter(p => ['core', 'development', 'master40'].includes(p.id)).map(preset => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSelectedPresetFilter(preset.id as any)}
              className={`p-4 bg-white rounded-xl border-2 text-left transition ${
                selectedPresetFilter === preset.id
                  ? 'border-[#0A1931] ring-2 ring-[#D4AF37] shadow-sm'
                  : 'border-slate-200 hover:border-[#0A1931]'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#D4AF37]">
                  {preset.badge}
                </span>
                {selectedPresetFilter === preset.id && <CheckCircle2 className="w-4 h-4 text-[#0A1931]" />}
              </div>
              <h4 className="text-xs font-black text-[#0A1931]">{preset.name}</h4>
              <p className="text-[11px] text-slate-600 mt-1">{preset.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Skills Matrix Explorer */}
      <div className="bg-white border-2 border-[#0A1931] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-4 gap-4">
          <div>
            <h3 className="text-base font-black text-[#0A1931] uppercase tracking-tight tabular-nums">
              Skill Competencies &amp; Coaching Cues ({filteredSkills.length} of {currentTemplate.skills.length})
            </h3>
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
                className="bg-slate-50 border-2 border-slate-300 rounded-xl pl-8 pr-3 min-h-[40px] text-xs font-bold text-[#0A1931] focus:outline-none focus:border-[#0A1931] w-40 sm:w-48"
              />
            </div>

            {/* Pillar Filter Tabs */}
            <div className="flex items-center space-x-1 overflow-x-auto">
              {(['all', 'technical', 'tactical', 'physical', 'gameBehaviour'] as const).map(pill => (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setSelectedPillar(pill)}
                  className={`px-3 min-h-[40px] rounded-xl text-xs font-black uppercase tracking-wider transition ${
                    selectedPillar === pill
                      ? 'bg-[#0A1931] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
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
          {filteredSkills.map(skill => (
            <div
              key={skill.id}
              className="p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl space-y-2 hover:border-[#0A1931] transition"
            >
              <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
                <span className="text-[#0A1931]">
                  {skill.category === 'gameBehaviour' ? 'Behaviour' : skill.category}
                  {skill.isCore ? ' · Core' : ''}
                </span>
                {skill.positionSpecificFor && skill.positionSpecificFor.length > 0 && (
                  <span className="text-slate-500 font-bold">
                    {skill.positionSpecificFor.join(', ')}
                  </span>
                )}
              </div>

              <h4 className="text-sm font-black text-[#0A1931]">{skill.name}</h4>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">{skill.description}</p>

              {skill.coachingCue && (
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-xs text-[#0A1931] font-semibold bg-[#FFF9E6] px-2.5 py-1.5 rounded-lg block border border-[#D4AF37]/40">
                    Coaching Cue: {skill.coachingCue}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Recommended Training Drills */}
        {currentTemplate.drills && currentTemplate.drills.length > 0 && (
          <div className="pt-6 border-t border-slate-200 space-y-4">
            <h3 className="text-base font-black text-[#0A1931] uppercase tracking-tight">
              Recommended Training Drills &amp; Protocols
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {currentTemplate.drills.map(drill => (
                <div key={drill.id} className="p-4 bg-slate-50 border-2 border-[#0A1931] rounded-2xl space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                    <span className="uppercase font-black text-[#D4AF37]">Focus: {drill.skillName}</span>
                    <span>Intensity: <strong>{drill.intensity}</strong></span>
                  </div>
                  <h4 className="text-xs font-black text-[#0A1931]">{drill.drillName}</h4>
                  <p className="text-xs text-slate-700 font-medium">{drill.description}</p>
                  <p className="text-[11px] text-[#0A1931] font-bold">
                    Frequency: {drill.recommendedFrequency}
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

