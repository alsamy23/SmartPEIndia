import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  BookOpen, 
  HelpCircle, 
  CheckCircle2, 
  ChevronRight, 
  Filter, 
  Shuffle, 
  MessageSquare,
  Award,
  Layers,
  Copy,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { VivaQuestionPrompt, Student } from '../../types.ts';
import { safeCopyToClipboard } from '../../utils/safeBrowser.ts';
import { VIVA_QUESTION_BANK } from './vivaQuestionBank.ts';

interface PracticalVivaAssistantModalProps {
  student?: Student | null;
  selectedGame?: string;
  selectedAsanas?: string[];
  onClose: () => void;
  onApplyScore?: (score: number, notes?: string) => void;
}


export const PracticalVivaAssistantModal: React.FC<PracticalVivaAssistantModalProps> = ({
  student,
  selectedGame,
  selectedAsanas,
  onClose,
  onApplyScore
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Game' | 'Yoga' | 'Fitness' | 'General PE'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuestionId, setActiveQuestionId] = useState<string | null>(null);
  const [showAnswerMap, setShowAnswerMap] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [quickScore, setQuickScore] = useState<number>(5);
  const [notes, setNotes] = useState<string>('');

  const toggleAnswer = (id: string) => {
    setShowAnswerMap(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyQuestion = async (q: VivaQuestionPrompt) => {
    const ok = await safeCopyToClipboard(
      `CBSE Viva Question: ${q.question}\nExpected Answer: ${q.expectedAnswer}`,
      'Viva question & answer copied!'
    );
    if (ok) {
      setCopiedId(q.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Filtered list
  const filteredQuestions = VIVA_QUESTION_BANK.filter(q => {
    if (selectedCategory !== 'All' && q.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const matchSearch = q.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          q.subCategory.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          q.expectedAnswer.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchSearch) return false;
    }
    return true;
  });

  const getRecommendedQuestions = () => {
    return VIVA_QUESTION_BANK.filter(q => {
      if (selectedGame && q.subCategory.toLowerCase().includes(selectedGame.toLowerCase())) return true;
      if (selectedAsanas && selectedAsanas.length > 0 && q.category === 'Yoga') return true;
      return false;
    });
  };

  const recommendedQuestions = getRecommendedQuestions();

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white w-full max-w-4xl min-w-0 rounded-3xl sm:rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] sm:max-h-[90vh]"
      >
        {/* Header */}
        <div className="bg-[#0D2B52] text-white p-4 sm:p-6 flex items-start justify-between gap-3 border-b border-indigo-900/50 shrink-0">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="hidden sm:block p-3 bg-[#D4A017] text-slate-950 rounded-2xl shadow-sm shrink-0">
              <MessageSquare size={22} className="stroke-[2.5]" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white uppercase leading-tight break-words">
                  CBSE Viva Voce Examiner Question Bank (Max 5 Marks)
                </h3>
                <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full uppercase whitespace-nowrap shrink-0">
                  PE Subject Code 048
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-0.5">
                {student ? (
                  <span>Student: <strong>{student.name}</strong> (Roll #{student.rollNumber || 'N/A'}, Class {student.grade}-{student.section})</span>
                ) : (
                  <span>Comprehensive oral question library with standard CBSE model answers</span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 min-w-[44px] min-h-[44px] p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all cursor-pointer flex items-center justify-center"
          >
            <X size={20} />
          </button>
        </div>

        {/* Filters & Selector Bar */}
        <div className="bg-slate-50 p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Game', 'Yoga', 'Fitness', 'General PE'] as const).map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex-1 sm:flex-none min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#0D2B52] text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                {cat === 'All' ? 'All Categories' : cat}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="w-full sm:w-64">
            <input
              type="text"
              placeholder="Search topic or rules..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full px-3.5 py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Content Body */}
        <div className="p-3 sm:p-6 overflow-y-auto overflow-x-hidden space-y-4 flex-1 custom-scrollbar min-w-0">
          {/* Recommendations Banner if Student Specific */}
          {recommendedQuestions.length > 0 && selectedCategory === 'All' && !searchQuery && (
            <div className="p-4 bg-amber-50/80 border-2 border-amber-200 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-amber-950 font-black text-xs uppercase tracking-wider">
                <Sparkles size={16} className="text-amber-600" />
                <span>Tailored for Student's Chosen Game ({selectedGame || 'Selected Sport'}) & Yoga Asanas</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recommendedQuestions.slice(0, 4).map(q => (
                  <div key={q.id} className="p-3 bg-white border border-amber-200 rounded-xl space-y-1.5 shadow-2xs">
                    <div className="flex items-center justify-between text-[10px] font-black text-amber-900 uppercase">
                      <span>{q.subCategory}</span>
                      <span>Weight: {q.marksWeight}M</span>
                    </div>
                    <p className="text-xs text-slate-900 font-bold leading-snug">{q.question}</p>
                    <button
                      onClick={() => toggleAnswer(q.id)}
                      className="text-[11px] font-extrabold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <span>{showAnswerMap[q.id] ? 'Hide Model Answer' : 'Show Model Answer'}</span>
                    </button>
                    {showAnswerMap[q.id] && (
                      <p className="text-[11.5px] text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200 leading-relaxed font-medium">
                        <strong>Expected Answer:</strong> {q.expectedAnswer}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Questions Grid */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center justify-between">
              <span>Oral Question Bank ({filteredQuestions.length} Questions)</span>
              <span className="text-[10px] font-bold text-slate-400">Click question to reveal evaluation answer key</span>
            </h4>

            {filteredQuestions.map((q, idx) => {
              const isAnswerOpen = showAnswerMap[q.id];
              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-2xl border-2 transition-all ${
                    isAnswerOpen 
                      ? 'bg-indigo-50/40 border-indigo-200 shadow-sm' 
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 min-w-0">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md text-[10px] font-black uppercase">
                            {q.category}: {q.subCategory}
                          </span>
                          <span className="text-[10px] font-extrabold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            {q.marksWeight} Marks Weightage
                          </span>
                        </div>
                        <p className="text-sm font-black text-slate-900 leading-relaxed break-words">
                          {q.question}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto">
                      <button
                        onClick={() => handleCopyQuestion(q)}
                        className="p-2 text-slate-400 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer"
                        title="Copy Question & Answer to Clipboard"
                      >
                        {copiedId === q.id ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      </button>
                      <button
                        onClick={() => toggleAnswer(q.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                          isAnswerOpen 
                            ? 'bg-indigo-600 text-white' 
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {isAnswerOpen ? 'Hide Answer' : 'View Answer Key'}
                      </button>
                    </div>
                  </div>

                  {isAnswerOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-3 pt-3 border-t border-indigo-100 text-xs text-slate-700 leading-relaxed space-y-1"
                    >
                      <p className="font-bold text-indigo-950 uppercase text-[10px] tracking-wider">
                        CBSE Expected Model Response:
                      </p>
                      <div className="p-3 bg-white rounded-xl border border-indigo-100 text-slate-800 font-medium">
                        {q.expectedAnswer}
                      </div>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Examiner Quick Score Application Footer */}
        {onApplyScore && (
          <div className="bg-slate-900 text-white p-3 sm:p-5 border-t border-slate-800 flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div>
                <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">
                  Assign Viva Voce Mark (Out of 5)
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  {[1, 2, 3, 4, 5].map(score => (
                    <button
                      key={score}
                      type="button"
                      onClick={() => setQuickScore(score)}
                      className={`w-9 h-9 rounded-xl font-black text-xs transition-all cursor-pointer flex items-center justify-center border-2 ${
                        quickScore === score
                          ? 'bg-[#D4A017] text-slate-950 border-white shadow-md scale-105'
                          : 'bg-slate-800 text-white border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </div>

              <div className="hidden md:block">
                <input
                  type="text"
                  placeholder="Optional viva feedback/topics asked..."
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  className="px-3.5 py-2 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder:text-slate-400 outline-none focus:border-amber-400 w-64"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onApplyScore(quickScore, notes);
                  onClose();
                }}
                className="flex-1 sm:flex-none min-h-[48px] px-5 py-2.5 bg-[#D4A017] hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 size={16} />
                <span>Apply Score ({quickScore}/5)</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};
export default PracticalVivaAssistantModal;
