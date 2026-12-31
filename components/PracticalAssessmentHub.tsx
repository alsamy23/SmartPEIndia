import React, { useState, useEffect, useMemo } from 'react';
import { 
  ClipboardCheck, 
  Award, 
  Users, 
  Activity, 
  Sparkles, 
  FileSpreadsheet, 
  FileText, 
  Save, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight, 
  ChevronLeft, 
  Search, 
  Filter, 
  Plus, 
  Minus, 
  Download, 
  Loader2, 
  HelpCircle, 
  Info, 
  MessageSquare, 
  SlidersHorizontal,
  Smartphone,
  Table,
  Zap,
  RotateCcw,
  Check,
  GraduationCap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { fitnessService, Student, School, SchoolMember } from '../services/fitnessService.ts';
import { PracticalAssessment } from '../types.ts';
import { auth } from '../services/firebase.ts';
import { onAuthStateChanged } from 'firebase/auth';
import { toast } from '../services/toast.ts';
import { PracticalVivaAssistantModal } from './practical/PracticalVivaAssistantModal.tsx';
import { ExaminerModePanel } from './practical/ExaminerModePanel.tsx';
import { RecordFileWhatToWrite } from './practical/RecordFileWhatToWrite.tsx';
import { generateCbsePracticalAwardSheetPdf } from './practical/CbseAwardSheetPdf.ts';
import { downloadCsvFile, safeOpenExternal } from '../utils/safeBrowser.ts';
import { PageEditorialGuide } from './seo/PageEditorialGuide.tsx';
import { PAGE_EDITORIAL_GUIDES } from './seo/pageGuidesData.ts';
import { DualActionButtons } from './SiteNavigation.tsx';
import {
  StudentPrivacyNotice,
  ToolEmptyState,
  ToolFinalActionsBar,
  ToolUsabilityBar,
  clearToolDraft,
  loadToolDraft,
  saveToolDraft
} from './common/ToolUsabilityBar.tsx';
import { trackEvent } from '../services/analytics.ts';
import {
  parsePracticalScore,
  summarizePractical,
  selectPracticalSaveAll,
  internalPracticalGuideBand,
  type PracticalScoreField
} from '../utils/practicalMarks.ts';

export const CBSE_GAMES_LIST = [
  'Basketball',
  'Football',
  'Volleyball',
  'Badminton',
  'Cricket',
  'Kho-Kho',
  'Kabaddi',
  'Athletics (Track & Field)',
  'Table Tennis',
  'Handball',
  'Hockey',
  'Yoga & Gymnastics'
];

export const CBSE_YOGA_ASANAS = [
  { name: 'Bhujangasana (Cobra Pose)', category: 'Diabetes / Asthma' },
  { name: 'Paschimottanasana (Seated Forward Bend)', category: 'Diabetes / Obesity' },
  { name: 'Trikonasana (Triangle Pose)', category: 'Obesity / Posture' },
  { name: 'Ardha Matsyendrasana (Half Fish Pose)', category: 'Diabetes / Spine' },
  { name: 'Vajrasana (Diamond Pose)', category: 'Hypertension / Digestion' },
  { name: 'Pavanmuktasana (Wind-Relieving Pose)', category: 'Diabetes / Hypertension' },
  { name: 'Tadasana (Mountain Pose)', category: 'Hypertension / Posture' },
  { name: 'Gomukhasana (Cow Face Pose)', category: 'Asthma / Shoulders' },
  { name: 'Chakrasana (Wheel Pose)', category: 'Asthma / Core Flexibility' },
  { name: 'Matsyasana (Fish Pose)', category: 'Asthma / Respiratory' },
  { name: 'Shavasana (Corpse Pose)', category: 'Hypertension / Relaxation' },
  { name: 'Ardha Chakrasana (Half Wheel Pose)', category: 'Hypertension / Obesity' }
];


// Helper to match grade variations (e.g., '12', 'Grade 12', 'Class 12', 'XII', '12th')
export const isGradeMatching = (studentGrade: string | number | undefined, targetGrade: string): boolean => {
  if (!studentGrade) return false;
  if (targetGrade === 'ALL' || targetGrade === 'all') return true;
  const sGrade = studentGrade.toString().trim().toUpperCase();
  const tGrade = targetGrade.toString().trim().toUpperCase();
  if (sGrade === tGrade) return true;

  const cleanS = sGrade.replace(/[^0-9]/g, '');
  const cleanT = tGrade.replace(/[^0-9]/g, '');
  if (cleanS && cleanT && cleanS === cleanT) return true;

  const romanMap: Record<string, string> = {
    'I': '1', 'II': '2', 'III': '3', 'IV': '4', 'V': '5',
    'VI': '6', 'VII': '7', 'VIII': '8', 'IX': '9', 'X': '10',
    'XI': '11', 'XII': '12', '11TH': '11', '12TH': '12'
  };
  const normS = romanMap[sGrade] || cleanS || sGrade;
  const normT = romanMap[tGrade] || cleanT || tGrade;
  return normS === normT;
};

const EXAMPLE_PRACTICAL_STUDENTS: Student[] = [
  { id: 'example_std_1', rollNumber: '1201', name: 'Sample Student 1 (Example)', grade: '12', section: 'A', gender: 'Male', age: 17, schoolId: 'example_only', teacherId: 'example_only', attendance: 96, performance: 'Excellent' },
  { id: 'example_std_2', rollNumber: '1202', name: 'Sample Student 2 (Example)', grade: '12', section: 'A', gender: 'Female', age: 17, schoolId: 'example_only', teacherId: 'example_only', attendance: 94, performance: 'Good' },
  { id: 'example_std_3', rollNumber: '1203', name: 'Sample Student 3 (Example)', grade: '12', section: 'A', gender: 'Male', age: 18, schoolId: 'example_only', teacherId: 'example_only', attendance: 91, performance: 'Good' },
  { id: 'example_std_4', rollNumber: '1204', name: 'Sample Student 4 (Example)', grade: '12', section: 'A', gender: 'Female', age: 17, schoolId: 'example_only', teacherId: 'example_only', attendance: 89, performance: 'Average' }
];

const buildExamplePracticalAssessments = (
  academicYear: string,
  examType: PracticalAssessment['examType']
): Record<string, PracticalAssessment> => {
  const today = new Date().toISOString().split('T')[0];
  return {
    example_std_1: {
      id: 'example_prac_1',
      studentId: 'example_std_1',
      studentName: 'Sample Student 1 (Example)',
      rollNumber: '1201',
      grade: '12',
      section: 'A',
      gender: 'Male',
      academicYear,
      examType,
      schoolId: 'example_only',
      teacherId: 'example_only',
      date: today,
      fitnessTestScore: 6,
      yogicPracticesScore: 7,
      gameProficiencyScore: 7,
      gameSelected: 'Basketball',
      yogaAsanasSelected: ['Bhujangasana (Cobra Pose)', 'Trikonasana (Triangle Pose)'],
      recordFileScore: 5,
      vivaVoceScore: 5,
      totalMarks: 30,
      status: 'completed'
    },
    example_std_2: {
      id: 'example_prac_2',
      studentId: 'example_std_2',
      studentName: 'Sample Student 2 (Example)',
      rollNumber: '1202',
      grade: '12',
      section: 'A',
      gender: 'Female',
      academicYear,
      examType,
      schoolId: 'example_only',
      teacherId: 'example_only',
      date: today,
      fitnessTestScore: 5,
      yogicPracticesScore: 6,
      gameProficiencyScore: 6,
      gameSelected: 'Badminton',
      yogaAsanasSelected: ['Vajrasana (Diamond Pose)', 'Tadasana (Mountain Pose)'],
      recordFileScore: 5,
      vivaVoceScore: 4,
      totalMarks: 26,
      status: 'completed'
    },
    example_std_3: {
      id: 'example_prac_3',
      studentId: 'example_std_3',
      studentName: 'Sample Student 3 (Example)',
      rollNumber: '1203',
      grade: '12',
      section: 'A',
      gender: 'Male',
      academicYear,
      examType,
      schoolId: 'example_only',
      teacherId: 'example_only',
      date: today,
      fitnessTestScore: 5,
      yogicPracticesScore: 5,
      gameProficiencyScore: 6,
      gameSelected: 'Football',
      yogaAsanasSelected: ['Bhujangasana (Cobra Pose)', 'Shavasana (Corpse Pose)'],
      recordFileScore: 4,
      vivaVoceScore: 4,
      totalMarks: 24,
      status: 'completed'
    }
  };
};

interface PracticalDraftData {
  selectedGrade?: string;
  selectedSection?: string;
  academicYear?: string;
  internalExaminer?: string;
  externalExaminer?: string;
  centerCode?: string;
  unsavedMarks?: Record<string, PracticalAssessment>;
}

interface PracticalAssessmentHubProps {
  onNavigate?: (tab: any) => void;
  hideEditorialGuide?: boolean;
  mode?: 'practical' | 'record-file';
}

export const PracticalAssessmentHub: React.FC<PracticalAssessmentHubProps> = ({
  onNavigate,
  hideEditorialGuide = false,
  mode = 'practical'
}) => {
  const isRecordFileMode = mode === 'record-file';
  const draftKey = isRecordFileMode ? 'cbse_record_file' : 'cbse_practical';
  const initialDraft = useMemo(() => loadToolDraft<PracticalDraftData>(draftKey), [draftKey]);

  const [students, setStudents] = useState<Student[]>([]);
  const [assessments, setAssessments] = useState<Record<string, PracticalAssessment>>(
    () => initialDraft?.unsavedMarks || {}
  );
  const [unsavedMarks, setUnsavedMarks] = useState<Record<string, PracticalAssessment>>(
    () => initialDraft?.unsavedMarks || {}
  );
  const [school, setSchool] = useState<School | null>(null);
  const [userProfile, setUserProfile] = useState<SchoolMember | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [isExample, setIsExample] = useState<boolean>(false);
  const [exampleAssessments, setExampleAssessments] = useState<Record<string, PracticalAssessment>>({});
  const [fieldWarning, setFieldWarning] = useState<string | null>(null);
  const [draftSaved, setDraftSaved] = useState<boolean>(() =>
    Boolean(initialDraft && Object.keys(initialDraft.unsavedMarks || {}).length > 0)
  );

  // Filters & State
  const [selectedGrade, setSelectedGrade] = useState<string>('12'); // Class 12 board practical only
  const [selectedSection, setSelectedSection] = useState<string>(initialDraft?.selectedSection || 'ALL');
  const [selectedExamType, setSelectedExamType] = useState<'CBSE Board Practical Final' | 'Pre-Board Practical' | 'Term 1 Internal Practical' | 'Term 2 Internal Practical' | 'Mid-Term Evaluation'>('CBSE Board Practical Final');
  const [academicYear, setAcademicYear] = useState<string>(initialDraft?.academicYear || '2025-2026');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [showVivaModal, setShowVivaModal] = useState<boolean>(false);
  const [vivaStudentTarget, setVivaStudentTarget] = useState<Student | null>(null);

  // Examiner Metadata for PDF
  const [internalExaminer, setInternalExaminer] = useState<string>(initialDraft?.internalExaminer || '');
  const [externalExaminer, setExternalExaminer] = useState<string>(initialDraft?.externalExaminer || '');
  const [centerCode, setCenterCode] = useState<string>(initialDraft?.centerCode || '');
  const [showExtraPracticals, setShowExtraPracticals] = useState<boolean>(false);
  const [recordFileTab, setRecordFileTab] = useState<'write' | 'marks'>('write');
  const [showExaminerMode, setShowExaminerMode] = useState<boolean>(() => {
    try {
      const open = new URLSearchParams(window.location.search).get('examiner') === '1'
        || sessionStorage.getItem('smartpe_open_examiner') === '1';
      if (open) sessionStorage.removeItem('smartpe_open_examiner');
      return open;
    } catch { return false; }
  });
  const [currentUserUid, setCurrentUserUid] = useState<string | null>(() => auth.currentUser?.uid || null);

  useEffect(() => {
    if (showExaminerMode) {
      const t = setTimeout(() => document.getElementById('examiner-mode')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    trackEvent('tool_start', {
      tool_name: isRecordFileMode ? 'cbse_record_file' : 'cbse_practical_30m',
      route_path: isRecordFileMode ? '/cbse-pe-record-file' : '/cbse-class-12-pe-practical'
    });
  }, [isRecordFileMode]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCurrentUserUid(user?.uid || null);
    });
    return () => unsub();
  }, []);

  // Initial load and real-time subscriptions
  useEffect(() => {
    let unsubStudents: (() => void) | undefined;
    let unsubPractical: (() => void) | undefined;
    const authenticatedUid = auth.currentUser?.uid || null;
    const currentTeacherId = authenticatedUid || 'guest_teacher';

    const loadDataAndSubscribe = async () => {
      setLoading(true);
      try {
        let schoolId: string | undefined;
        let isAdmin = false;

        if (authenticatedUid) {
          const schoolMember = await fitnessService.getSchoolMember(authenticatedUid);
          setUserProfile(schoolMember);
          schoolId = schoolMember?.schoolId;
          isAdmin = schoolMember?.role === 'admin';

          if (schoolId) {
            const s = await fitnessService.getSchool(schoolId);
            setSchool(s);
            if (s?.code) setCenterCode(s.code);
          }
          if (schoolMember?.displayName) {
            setInternalExaminer(schoolMember.displayName);
          }
        } else {
          // Logged out: empty start. Never load cached/draft student data
          // from a previous login on this device (privacy).
          setUserProfile(null); setSchool(null); setStudents([]);
          setAssessments({}); setUnsavedMarks({}); setLoading(false);
          return;
        }

        // Subscriptions safely fall back to local cache when unauthenticated
        unsubStudents = fitnessService.subscribeToStudents(currentTeacherId, schoolId, isAdmin, (list) => {
          setStudents(list);
          setLoading(false);
        });

        unsubPractical = fitnessService.subscribeToPracticalAssessments(currentTeacherId, schoolId, (list) => {
          const map: Record<string, PracticalAssessment> = {};
          list.forEach(a => {
            map[a.studentId] = a;
          });
          setAssessments(prev => {
            const draft = loadToolDraft<PracticalDraftData>(draftKey);
            return { ...map, ...prev, ...(draft?.unsavedMarks || {}) };
          });
        });
      } catch (err) {
        console.error("Failed to load practical assessments:", err);
        setLoading(false);
      }
    };

    loadDataAndSubscribe();

    return () => {
      unsubStudents?.();
      unsubPractical?.();
    };
  }, [currentUserUid]);

  // Auto-save unsaved edits to session draft (never saves example preview)
  useEffect(() => {
    if (isExample) return;
    const hasEdits =
      Object.keys(unsavedMarks).length > 0 ||
      Boolean(externalExaminer.trim()) ||
      Boolean(centerCode.trim());
    if (hasEdits) {
      const ok = saveToolDraft<PracticalDraftData>(draftKey, {
        selectedGrade,
        selectedSection,
        academicYear,
        internalExaminer,
        externalExaminer,
        centerCode,
        unsavedMarks
      });
      setDraftSaved(ok);
    }
  }, [
    draftKey,
    isExample,
    selectedGrade,
    selectedSection,
    academicYear,
    internalExaminer,
    externalExaminer,
    centerCode,
    unsavedMarks
  ]);

  const handleToggleExample = () => {
    setFieldWarning(null);
    if (!isExample) {
      setExampleAssessments(buildExamplePracticalAssessments(academicYear, selectedExamType));
      setSelectedGrade('12');
      setSelectedSection('ALL');
      setSearchQuery('');
      setIsExample(true);
    } else {
      setIsExample(false);
      setExampleAssessments({});
    }
  };

  const handleClearDraft = () => {
    clearToolDraft(draftKey);
    setUnsavedMarks({});
    setDraftSaved(false);
    toast.info('Unsaved draft cleared.');
  };

  const activeStudents = isExample ? EXAMPLE_PRACTICAL_STUDENTS : students;
  const activeAssessments = isExample ? exampleAssessments : assessments;

  // Filtered Students List with robust Grade Matching
  const filteredStudents = useMemo(() => {
    return activeStudents.filter(s => {
      if (selectedGrade !== 'ALL') {
        if (!isGradeMatching(s.grade, selectedGrade)) return false;
      }
      if (selectedSection !== 'ALL' && s.section !== selectedSection) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = s.name.toLowerCase().includes(query);
        const matchRoll = (s.rollNumber || '').toLowerCase().includes(query);
        if (!matchName && !matchRoll) return false;
      }
      return true;
    }).sort((a, b) => {
      const rA = parseInt(a.rollNumber) || 0;
      const rB = parseInt(b.rollNumber) || 0;
      if (rA && rB) return rA - rB;
      return a.name.localeCompare(b.name);
    });
  }, [activeStudents, selectedGrade, selectedSection, searchQuery]);

  // Class roster for export/metrics: grade+section scope, search ignored so
  // searching one student can never shrink Save/Export to that student.
  const rosterStudents = useMemo(() => {
    return activeStudents.filter(s => {
      if (selectedGrade !== 'ALL' && !isGradeMatching(s.grade, selectedGrade)) return false;
      if (selectedSection !== 'ALL' && s.section !== selectedSection) return false;
      return true;
    }).sort((a, b) => {
      const rA = parseInt(a.rollNumber) || 0;
      const rB = parseInt(b.rollNumber) || 0;
      if (rA && rB) return rA - rB;
      return a.name.localeCompare(b.name);
    });
  }, [activeStudents, selectedGrade, selectedSection]);

  // Handle Score Updates
  const updateScoreField = (
    student: Student,
    field: PracticalScoreField | 'gameSelected' | 'status',
    value: any
  ) => {
    const sourceMap = isExample ? exampleAssessments : assessments;
    const existing: PracticalAssessment = sourceMap[student.id] || {
      id: `prac_${student.id}_${selectedExamType.replace(/\s+/g, '_')}`,
      studentId: student.id,
      studentName: student.name,
      rollNumber: student.rollNumber || '',
      grade: student.grade,
      section: student.section,
      gender: student.gender || 'Male',
      academicYear: academicYear,
      examType: selectedExamType,
      schoolId: student.schoolId || '',
      teacherId: auth.currentUser?.uid || 'teacher',
      date: new Date().toISOString().split('T')[0],
      // Blank = not assessed (null). Only an explicit typed 0 is zero.
      fitnessTestScore: null,
      yogicPracticesScore: null,
      gameProficiencyScore: null,
      gameSelected: 'Basketball',
      yogaAsanasSelected: ['Bhujangasana (Cobra Pose)', 'Trikonasana (Triangle Pose)'],
      recordFileScore: null,
      vivaVoceScore: null,
      totalMarks: 0,
      status: 'draft'
    };

    let updated: PracticalAssessment = { ...existing };

    if (field === 'status') {
      updated.status = value === 'absent' ? 'absent' : summarizePractical({ ...existing, status: 'draft' }).status;
    } else if (field === 'gameSelected') {
      updated.gameSelected = value;
    } else {
      const parsed = parsePracticalScore(field, value);
      if (!parsed.ok) {
        // Reject, never clamp: keep previous value, tell teacher clearly.
        setFieldWarning(`${student.name}: ${parsed.error} Mark not saved.`);
        return;
      }
      setFieldWarning(null);
      updated[field] = parsed.value;
    }

    const summary = summarizePractical(updated);
    updated.totalMarks = summary.total;
    updated.status = summary.status;

    setIsSaved(false);
    setActiveStudentId(student.id);
    if (isExample) {
      setExampleAssessments(prev => ({ ...prev, [student.id]: updated }));
    } else {
      setAssessments(prev => ({ ...prev, [student.id]: updated }));
      setUnsavedMarks(prev => ({ ...prev, [student.id]: updated }));
    }
  };

  // Quick Preset Scoring (e.g. Full Marks, Good Marks)
  const applyPresetForStudent = (student: Student, preset: 'excellent' | 'good' | 'average') => {
    let fit = 6, yoga = 6, game = 6, rec = 5, viva = 5;
    if (preset === 'excellent') {
      fit = 6; yoga = 7; game = 7; rec = 5; viva = 5; // 30/30
    } else if (preset === 'good') {
      fit = 5; yoga = 6; game = 6; rec = 4; viva = 4; // 25/30
    } else if (preset === 'average') {
      fit = 4; yoga = 5; game = 5; rec = 4; viva = 3; // 21/30
    }

    const currentTeacherId = auth.currentUser?.uid || 'teacher';
    const updated: PracticalAssessment = {
      id: `prac_${student.id}_${selectedExamType.replace(/\s+/g, '_')}`,
      studentId: student.id,
      studentName: student.name,
      rollNumber: student.rollNumber || '',
      grade: student.grade,
      section: student.section,
      gender: student.gender || 'Male',
      academicYear: academicYear,
      examType: selectedExamType,
      schoolId: student.schoolId || '',
      teacherId: currentTeacherId,
      date: new Date().toISOString().split('T')[0],
      fitnessTestScore: fit,
      yogicPracticesScore: yoga,
      gameProficiencyScore: game,
      gameSelected: activeAssessments[student.id]?.gameSelected || 'Basketball',
      yogaAsanasSelected: activeAssessments[student.id]?.yogaAsanasSelected || ['Bhujangasana (Cobra Pose)', 'Trikonasana (Triangle Pose)'],
      recordFileScore: rec,
      vivaVoceScore: viva,
      totalMarks: fit + yoga + game + rec + viva,
      status: 'completed'
    };

    if (isExample) {
      setExampleAssessments(prev => ({ ...prev, [student.id]: updated }));
    } else {
      setAssessments(prev => ({ ...prev, [student.id]: updated }));
      setUnsavedMarks(prev => ({ ...prev, [student.id]: updated }));
    }
    setFieldWarning(null);
    setIsSaved(false);
  };

  // Save All: EVERY student with entered marks (or absent), regardless of
  // search/grade/section filters on screen. Untouched students are never
  // saved as 0. Example preview is never saved.
  const handleSaveAll = async () => {
    if (isExample) {
      toast.info('Example data is for preview only and is not saved to My school records.');
      return;
    }
    let itemsToSave: PracticalAssessment[];
    try {
      itemsToSave = selectPracticalSaveAll(activeStudents, assessments);
    } catch (e: any) {
      toast.error(e?.message || 'Some marks are outside the allowed range. Please check and try again.');
      return;
    }
    if (itemsToSave.length === 0) {
      toast.info('No marks entered yet. Enter marks first — blank students are not saved as zero.');
      return;
    }
    setSaving(true);
    try {
      await fitnessService.bulkSavePracticalAssessments(itemsToSave);
      clearToolDraft(draftKey);
      setUnsavedMarks({});
      setDraftSaved(false);
      setIsSaved(true);
      trackEvent('tool_complete', {
        tool_name: isRecordFileMode ? 'cbse_record_file' : 'cbse_practical_30m',
        route_path: isRecordFileMode ? '/cbse-pe-record-file' : '/cbse-class-12-pe-practical',
        method: 'save_marks'
      });
      const partialCount = itemsToSave.filter(a => a.status === 'partial').length;
      toast.success(
        `Saved marks for ${itemsToSave.length} student${itemsToSave.length === 1 ? '' : 's'} in My school records` +
        (partialCount ? ` (${partialCount} partial — some components still blank).` : '.')
      );
    } catch (e) {
      console.error(e);
      toast.error('Could not save marks right now. Please login and try again.');
    } finally {
      setSaving(false);
    }
  };

  const blankAssessmentFor = (s: Student): PracticalAssessment => ({
    id: `prac_${s.id}_${selectedExamType.replace(/\s+/g, '_')}`,
    studentId: s.id,
    studentName: s.name,
    rollNumber: s.rollNumber || '',
    grade: s.grade,
    section: s.section,
    gender: s.gender || 'Male',
    academicYear,
    examType: selectedExamType,
    schoolId: s.schoolId || '',
    teacherId: auth.currentUser?.uid || 'teacher',
    date: new Date().toISOString().split('T')[0],
    fitnessTestScore: null,
    yogicPracticesScore: null,
    gameProficiencyScore: null,
    recordFileScore: null,
    vivaVoceScore: null,
    totalMarks: 0,
    status: 'draft'
  });

  // Export PDF Award List — full class roster (search ignored)
  const handleExportPdf = () => {
    if (!currentUserUid && !isExample) {
      toast.info('Login to download your school award list. External examiner? Use Examiner Mode above — it starts empty and saves on this device.');
      return;
    }
    const listToExport = rosterStudents.map(s => activeAssessments[s.id] || blankAssessmentFor(s));
    generateCbsePracticalAwardSheetPdf(listToExport, {
      school: isExample ? ({ name: 'EXAMPLE ONLY — Sample Students' } as School) : school,
      academicYear,
      grade: selectedGrade,
      section: selectedSection,
      examType: selectedExamType,
      internalExaminerName: internalExaminer,
      externalExaminerName: externalExaminer,
      centerCode: centerCode
    });
    toast.success(
      `CBSE Practical Award Sheet generated for ${listToExport.length} students` +
      (searchQuery.trim() ? ' (full class list — search filter ignored for export).' : '.')
    );
  };

  // Export CSV — full class roster (search ignored); blanks stay blank
  const handleExportCsv = () => {
    if (!currentUserUid && !isExample) {
      toast.info('Login to export your school marks. External examiner? Use Examiner Mode above.');
      return;
    }
    const headers = [
      'S.No', 'Roll Number', 'Student Name', 'Gender', 'Class', 'Section',
      'Physical Fitness (Max 6)', 'Yogic Practices (Max 7)', 'Game Proficiency (Max 7)',
      'Record File (Max 5)', 'Viva Voce (Max 5)', 'Total Marks (Max 30)',
      'Internal Guide Grade (not an official CBSE grade)', 'Status', 'Missing Components'
    ];
    const rows = rosterStudents.map((s, idx) => {
      const a = activeAssessments[s.id];
      const summary = summarizePractical(a);
      const cell = (v: number | null | undefined) =>
        summary.status === 'absent' ? 'AB' : v === null || v === undefined ? '' : v;
      return [
        idx + 1,
        s.rollNumber || '',
        s.name,
        s.gender,
        s.grade,
        s.section,
        cell(a?.fitnessTestScore),
        cell(a?.yogicPracticesScore),
        cell(a?.gameProficiencyScore),
        cell(a?.recordFileScore),
        cell(a?.vivaVoceScore),
        summary.status === 'absent' ? 'AB' : summary.hasAnyMark ? summary.total : '',
        summary.status === 'absent' ? 'AB' : summary.isComplete ? internalPracticalGuideBand(summary.total).grade : '',
        summary.status === 'draft' ? 'not assessed' : summary.status,
        summary.isPartial ? summary.missing.join(', ') : ''
      ];
    });
    downloadCsvFile(
      `CBSE_Practical_Marks_Class_${selectedGrade}_${selectedSection}_${academicYear}.csv`,
      headers,
      rows
    );
    toast.success(
      `Exported CSV for ${rows.length} students` +
      (searchQuery.trim() ? ' (full class list — search filter ignored for export).' : '.')
    );
  };

  // Analytics Metrics — full class roster (search ignored).
  // Completed = all 5 components entered; partial/untouched stay pending.
  const metrics = useMemo(() => {
    const total = rosterStudents.length;
    let evaluated = 0;
    let partial = 0;
    let totalScoreSum = 0;
    let absentCount = 0;
    rosterStudents.forEach(s => {
      const summary = summarizePractical(activeAssessments[s.id]);
      if (summary.status === 'absent') { absentCount++; evaluated++; }
      else if (summary.isComplete) { evaluated++; totalScoreSum += summary.total; }
      else if (summary.isPartial) { partial++; }
    });
    const completedCount = evaluated - absentCount;
    const avgScore = completedCount > 0 ? (totalScoreSum / completedCount).toFixed(1) : '0.0';
    return { total, evaluated, partial, pending: total - evaluated, avgScore, absentCount };
  }, [rosterStudents, activeAssessments]);

  const missingItems = useMemo(() => {
    const items: string[] = [];
    if (rosterStudents.length === 0) {
      items.push('No students are in this class list yet');
      return items;
    }
    if (metrics.partial > 0) {
      items.push(`${metrics.partial} student${metrics.partial === 1 ? '' : 's'} partially marked — some components still blank`);
    }
    const untouched = metrics.pending - metrics.partial;
    if (untouched > 0) {
      items.push(`${untouched} student${untouched === 1 ? '' : 's'} not assessed yet`);
    }
    if (!internalExaminer.trim()) items.push('Internal examiner name is blank');
    if (!externalExaminer.trim()) items.push('External examiner name is blank');
    if (!centerCode.trim()) items.push('School / center code is blank');
    return items;
  }, [rosterStudents.length, metrics.pending, metrics.partial, internalExaminer, externalExaminer, centerCode]);

  const currentStep: 1 | 2 | 3 =
    rosterStudents.length > 0 && isSaved && metrics.pending === 0
      ? 3
      : rosterStudents.length > 0 && (metrics.evaluated > 0 || metrics.partial > 0 || Boolean(activeStudentId))
      ? 2
      : 1;

  const handleShareWhatsApp = () => {
    const url = isRecordFileMode
      ? 'https://smartpeindia.app/cbse-pe-record-file'
      : 'https://smartpeindia.app/cbse-class-12-pe-practical';
    const label = isRecordFileMode ? 'CBSE PE Record File & Practical' : 'CBSE PE Practical (30 Marks)';
    const text = `${label}${isExample ? ' (Example)' : ''}\nClass: 12${selectedSection !== 'ALL' ? `-${selectedSection}` : ''} (${academicYear})\nStudents checked: ${metrics.evaluated} of ${metrics.total}\nClass average: ${metrics.avgScore} / 30\n(No student names shared)\n\nOpen free on SmartPE India:\n${url}`;
    safeOpenExternal(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, 'Opening WhatsApp to share summary!');
  };

  const navigateSafe = onNavigate || (() => {});

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-fade-in">
      {/* Top Header Card */}
      <header className="bg-[#0D2B52] text-white p-6 sm:p-8 rounded-2xl border-2 border-[#D4A017] relative overflow-hidden print:hidden">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
              SmartPE India · Subject Code 048 · {isRecordFileMode ? 'Record File (5 Marks) & Practical' : '30 Marks CBSE Practical Marking Guide'}
            </p>
            {hideEditorialGuide ? (
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white font-display">
                {isRecordFileMode
                  ? 'CBSE PE Record File & Practical Marks Sheet'
                  : 'Class 12 Board PE Practical 30 Marks - Full Format + Award Sheet'}
              </h2>
            ) : (
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white font-display">
                {isRecordFileMode
                  ? 'CBSE PE Record File & Practical Marks Sheet'
                  : 'Class 12 Board PE Practical 30 Marks - Full Format + Award Sheet'}
              </h1>
            )}
            <p className="text-sm text-slate-200 max-w-2xl font-medium">
              {isRecordFileMode
                ? 'Check each student’s 5-mark PE Record File alongside Fitness (6), Yoga (7), Game (7), and Viva (5) with a print-ready award sheet.'
                : 'Class 12 board practical only. Simple marking guide: Fitness (6) + Yoga (7) + Game (7) + Record File (5) + Viva (5) = 30 marks, with a print-ready award sheet.'}
            </p>
            <DualActionButtons
              onNavigate={navigateSafe}
              primaryLabel={isRecordFileMode ? 'Open Record File Sheet' : 'Open 30-Mark Scorer'}
              primaryHref="#interactive-tool"
              primaryTabId={isRecordFileMode ? 'cbse-pe-record-file' : 'cbse-class-12-pe-practical'}
              className="pt-2"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[48px] px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 cursor-pointer border border-white/20"
              title="Download CSV file"
            >
              <FileSpreadsheet size={16} className="text-[#D4A017]" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                trackEvent('pdf_download', {
                  tool_name: isRecordFileMode ? 'cbse_record_file' : 'cbse_practical_30m',
                  route_path: isRecordFileMode ? '/cbse-pe-record-file' : '/cbse-class-12-pe-practical'
                });
                handleExportPdf();
              }}
              className="min-h-[48px] px-4 py-2.5 bg-[#D4A017] hover:bg-[#BE8E14] text-[#0D2B52] rounded-xl text-xs sm:text-sm font-black transition-all flex items-center gap-2 shadow-md cursor-pointer"
              title="Download print-ready CBSE award sheet PDF"
            >
              <Download size={16} />
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* 30-Mark Marking Guide Breakdown */}
        <p className="mt-6 pt-4 border-t border-white/10 text-xs font-extrabold uppercase tracking-wider text-[#D4A017]">
          Marking guide (Total 30 Marks)
        </p>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">Part 1</span>
            <p className="text-xs font-black text-white">Physical Fitness</p>
            <span className="text-[11px] font-bold text-indigo-200">Max 6 Marks</span>
          </div>

          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">Part 2</span>
            <p className="text-xs font-black text-white">Yogic Practices (Asanas)</p>
            <span className="text-[11px] font-bold text-indigo-200">Max 7 Marks</span>
          </div>

          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">Part 3</span>
            <p className="text-xs font-black text-white">Game / Sport Skill</p>
            <span className="text-[11px] font-bold text-indigo-200">Max 7 Marks</span>
          </div>

          <div className={`p-3 rounded-2xl border ${isRecordFileMode ? 'bg-[#D4A017]/20 border-[#D4A017]' : 'bg-white/5 border-white/10'}`}>
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">Part 4</span>
            <p className="text-xs font-black text-white">Record File</p>
            <span className="text-[11px] font-bold text-indigo-200">Max 5 Marks</span>
          </div>

          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[10px] font-black text-amber-400 uppercase tracking-widest block">Part 5</span>
            <p className="text-xs font-black text-white">Viva (Oral Questions)</p>
            <span className="text-[11px] font-bold text-indigo-200">Max 5 Marks</span>
          </div>
        </div>
      </header>

      {/* External Examiner Mode: visiting examiner, batches of 30, local only */}
      {!isRecordFileMode && (
        <div id="examiner-mode" className="space-y-3 print:hidden scroll-mt-4">
          <button
            type="button"
            onClick={() => setShowExaminerMode(v => !v)}
            aria-expanded={showExaminerMode}
            className="w-full min-h-[56px] px-4 rounded-2xl bg-[#0D2B52] text-white border-2 border-[#D4A017] font-black text-sm sm:text-base cursor-pointer"
          >
            {showExaminerMode ? 'Close Examiner Mode' : 'Class 12 Board Practical Examiner — Batch of 30 / 100 / 200'}
          </button>
          {showExaminerMode && <ExaminerModePanel />}
        </div>
      )}

      {/* Record File 2-Tab Switch: What to Write vs Marks Sheet */}
      {isRecordFileMode && (
        <div
          id="record-file-tabs"
          role="tablist"
          aria-label="Record File workspace tabs"
          className="bg-white border-2 border-[#0D2B52] rounded-2xl p-1.5 grid grid-cols-2 gap-2 shadow-xs print:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={recordFileTab === 'write'}
            onClick={() => setRecordFileTab('write')}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-colors cursor-pointer inline-flex items-center justify-center gap-2 ${
              recordFileTab === 'write'
                ? 'bg-[#0D2B52] text-white border-2 border-[#D4A017]'
                : 'bg-[#F5F7FA] text-[#0D2B52] border-2 border-transparent hover:border-slate-300'
            }`}
          >
            <FileText size={16} className={recordFileTab === 'write' ? 'text-[#D4A017]' : 'text-[#0D2B52]'} />
            <span>What to Write</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={recordFileTab === 'marks'}
            onClick={() => setRecordFileTab('marks')}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-colors cursor-pointer inline-flex items-center justify-center gap-2 ${
              recordFileTab === 'marks'
                ? 'bg-[#0D2B52] text-white border-2 border-[#D4A017]'
                : 'bg-[#F5F7FA] text-[#0D2B52] border-2 border-transparent hover:border-slate-300'
            }`}
          >
            <ClipboardCheck size={16} className={recordFileTab === 'marks' ? 'text-[#D4A017]' : 'text-[#0D2B52]'} />
            <span>Marks Sheet (30 Marks)</span>
          </button>
        </div>
      )}

      {/* Record File: What to Write Complete Spreads (One side writing, other side image) */}
      {isRecordFileMode && recordFileTab === 'write' && (
        <RecordFileWhatToWrite
          showExtraPracticals={showExtraPracticals}
          onToggleExtraPracticals={() => setShowExtraPracticals((v) => !v)}
          currentUserUid={currentUserUid}
          gamesList={CBSE_GAMES_LIST}
        />
      )}

      {/* Step 1, Step 2, Step 3 Progress + Existing Marks Sheet (untouched) */}
      {(!isRecordFileMode || recordFileTab === 'marks') && (
        <>
      <ToolUsabilityBar
        steps={
          isRecordFileMode
            ? ['Pick class & file guide', 'Enter record & practical marks', 'Print or share']
            : ['Pick class & exam', 'Enter marks (out of 30)', 'Print or share']
        }
        currentStep={currentStep}
        isExample={isExample}
        onToggleExample={handleToggleExample}
        draftSaved={draftSaved}
        onClearDraft={handleClearDraft}
      />

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="p-3 bg-indigo-50 text-indigo-700 rounded-xl">
            <Users size={20} />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Eligible Students</p>
            <p className="text-xl font-black text-slate-900">{metrics.total}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl">
            <ClipboardCheck size={20} />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Assessed & Logged</p>
            <p className="text-xl font-black text-slate-900">{metrics.evaluated}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="p-3 bg-amber-50 text-amber-700 rounded-xl">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Pending Evaluation</p>
            <p className="text-xl font-black text-slate-900">{metrics.pending}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-3.5">
          <div className="p-3 bg-[#0D2B52] text-[#D4A017] rounded-xl">
            <Award size={20} />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Class Avg / 30</p>
            <p className="text-xl font-black text-slate-900">{metrics.avgScore} <span className="text-xs text-slate-400 font-bold">/ 30</span></p>
          </div>
        </div>
      </div>

      {/* Roster Filters & Toolbar */}
      <div className="bg-white p-5 sm:p-6 rounded-[2rem] border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Class, Section, & Exam Selectors */}
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Class / Grade</label>
              <select
                value={selectedGrade}
                onChange={e => setSelectedGrade(e.target.value)}
                className="min-h-[48px] px-3 py-2 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl text-base font-bold text-[#0D2B52] outline-none focus:border-[#0D2B52]"
              >
                <option value="12">Class 12 (Board Practical)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-1">Section</label>
              <select
                value={selectedSection}
                onChange={e => setSelectedSection(e.target.value)}
                className="min-h-[48px] px-3 py-2 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl text-base font-bold text-[#0D2B52] outline-none focus:border-[#0D2B52]"
              >
                <option value="ALL">All Sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
                <option value="D">Section D</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-1">Exam Session</label>
              <select
                value={selectedExamType}
                onChange={e => setSelectedExamType(e.target.value as any)}
                className="min-h-[48px] px-3 py-2 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl text-base font-bold text-[#0D2B52] outline-none focus:border-[#0D2B52]"
              >
                <option value="CBSE Board Practical Final">CBSE Board Practical Final</option>
                <option value="Pre-Board Practical">Pre-Board Practical Exam</option>
                <option value="Term 1 Internal Practical">Term 1 Internal Practical</option>
                <option value="Term 2 Internal Practical">Term 2 Internal Practical</option>
                <option value="Mid-Term Evaluation">Mid-Term Evaluation</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-1">Session Year</label>
              <input
                type="text"
                value={academicYear}
                onChange={e => setAcademicYear(e.target.value)}
                className="min-h-[48px] px-3 py-2 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl text-base font-bold text-[#0D2B52] outline-none focus:border-[#0D2B52] w-32"
              />
            </div>
          </div>

          {/* View Toggle & Save Button */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Mode Toggle */}
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Table size={13} />
                <span>Table Grid</span>
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1 transition-all cursor-pointer ${
                  viewMode === 'cards' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Smartphone size={13} />
                <span>Field Cards</span>
              </button>
            </div>

            {/* Save All Button */}
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || activeStudents.length === 0 || isExample}
              title={isExample ? 'Example data is not saved' : 'Save all entered marks (search/filter does not limit saving)'}
              className="min-h-[48px] px-5 py-2.5 bg-[#0D2B52] hover:bg-[#164077] text-white border-2 border-[#0D2B52] rounded-xl font-black text-xs sm:text-sm shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={16} className="animate-spin text-[#D4A017]" />
              ) : isSaved ? (
                <CheckCircle2 size={16} className="text-emerald-400" />
              ) : (
                <Save size={16} className="text-[#D4A017]" />
              )}
              <span>{saving ? 'Saving...' : isSaved ? 'Saved!' : 'Save All Marks'}</span>
            </button>
          </div>
        </div>

        {/* Search Input Bar */}
        <div className="pt-2">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search student by name or roll number..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full min-h-[48px] pl-10 pr-4 py-2.5 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl text-base font-bold text-[#0D2B52] outline-none focus:border-[#0D2B52]"
            />
          </div>
        </div>
      </div>

      {/* Privacy Notice before Student Data Entry */}
      <StudentPrivacyNotice />
      <p className="text-xs font-semibold text-slate-600 px-1 print:hidden">
        Saved students and marks stay private in <strong className="text-[#0D2B52]">My school records</strong>. Unsaved edits auto-save as a draft in this tab.
      </p>

      {fieldWarning && (
        <div role="alert" className="bg-rose-50 border-2 border-rose-300 text-rose-800 rounded-xl px-4 py-3 text-sm font-bold flex items-center gap-2 print:hidden">
          <AlertCircle size={18} className="shrink-0" />
          <span>{fieldWarning}</span>
        </div>
      )}

      {/* Main Scoring Roster Area */}
      {filteredStudents.length === 0 ? (
        <ToolEmptyState
          icon={<Users size={30} />}
          title={
            activeStudents.length > 0
              ? `No students in ${selectedGrade === 'ALL' ? 'these classes' : `Class ${selectedGrade}`}`
              : 'No students added yet'
          }
          description={
            activeStudents.length > 0
              ? 'Change your class or section filter to see your saved students.'
              : 'Try the marking sheet with sample data first, or login to load your class from My school records.'
          }
          steps={
            activeStudents.length > 0
              ? [
                  'Tap Show All Classes below to clear filters.',
                  'Enter marks for each student out of 30.',
                  'Tap Save All Marks, then Print or Download PDF.'
                ]
              : [
                  'Tap See Example below to test the 30-mark sheet (nothing is saved).',
                  'Login and add your Class 12 students in My school records.',
                  'Enter marks using the marking guide, then Print or Download PDF.'
                ]
          }
          actionLabel={activeStudents.length > 0 ? 'Show All Classes' : 'See Example'}
          onAction={() => {
            if (activeStudents.length > 0) {
              setSelectedGrade('ALL');
              setSelectedSection('ALL');
              setSearchQuery('');
            } else {
              handleToggleExample();
            }
          }}
        />
      ) : viewMode === 'table' ? (
        /* TABLE SPREADSHEET GRID MODE */
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-white font-black text-[11px] uppercase tracking-wider border-b border-slate-800">
                  <th className="p-3.5 pl-5 w-12 text-center">#</th>
                  <th className="p-3.5 w-28">Roll No</th>
                  <th className="p-3.5 min-w-[160px]">Student Name</th>
                  <th className="p-3.5 w-16 text-center">Sex</th>
                  <th className="p-3.5 text-center bg-indigo-950/60 w-28">
                    Fitness
                    <span className="block text-[9px] text-[#D4A017] font-bold">Max 6</span>
                  </th>
                  <th className="p-3.5 text-center bg-indigo-950/40 w-28">
                    Yoga
                    <span className="block text-[9px] text-[#D4A017] font-bold">Max 7</span>
                  </th>
                  <th className="p-3.5 text-center bg-indigo-950/60 w-32">
                    Game / Sport
                    <span className="block text-[9px] text-[#D4A017] font-bold">Max 7</span>
                  </th>
                  <th className="p-3.5 text-center bg-indigo-950/40 w-28">
                    Record File
                    <span className="block text-[9px] text-[#D4A017] font-bold">Max 5</span>
                  </th>
                  <th className="p-3.5 text-center bg-indigo-950/60 w-28">
                    Viva Voce
                    <span className="block text-[9px] text-[#D4A017] font-bold">Max 5</span>
                  </th>
                  <th className="p-3.5 text-center bg-slate-950 w-24">
                    Total
                    <span className="block text-[9px] text-emerald-400 font-bold">/ 30</span>
                  </th>
                  <th className="p-3.5 text-center w-20">Guide Grade<span className="block text-[9px] text-[#D4A017] font-bold">internal, not CBSE</span></th>
                  <th className="p-3.5 pr-5 text-right w-24">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {filteredStudents.map((student, idx) => {
                  const assessment = activeAssessments[student.id] || {
                    fitnessTestScore: null,
                    yogicPracticesScore: null,
                    gameProficiencyScore: null,
                    gameSelected: 'Basketball',
                    recordFileScore: null,
                    vivaVoceScore: null,
                    totalMarks: 0,
                    status: 'draft'
                  };

                  const summary = summarizePractical(assessment);
                  const isAbsent = summary.status === 'absent';
                  const total = summary.total;
                  const gradeInfo = isAbsent
                    ? { grade: 'AB', color: 'bg-rose-100 text-rose-800 border-rose-300' }
                    : summary.isComplete
                    ? internalPracticalGuideBand(total)
                    : { grade: summary.isPartial ? 'Partial' : '—', color: 'bg-amber-100 text-amber-800 border-amber-300' };

                  return (
                    <tr key={student.id} className={`hover:bg-slate-50/80 transition-colors ${idx % 2 === 1 ? 'bg-slate-50/30' : ''}`}>
                      <td className="p-3.5 pl-5 text-center font-bold text-slate-400 text-[11px]">
                        {idx + 1}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-indigo-900">
                        {student.rollNumber || `PE-${idx + 1}`}
                      </td>
                      <td className="p-3.5">
                        <p className="font-black text-slate-900">{student.name}</p>
                        <p className="text-[10px] text-slate-400">Class {student.grade}-{student.section}</p>
                      </td>
                      <td className="p-3.5 text-center font-bold text-slate-600">
                        {student.gender === 'Female' ? 'F' : 'M'}
                      </td>

                      {/* Fitness Score (Max 6) */}
                      <td className="p-2 text-center bg-indigo-50/20">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max="6"
                          disabled={isAbsent}
                          value={isAbsent ? '' : (assessment.fitnessTestScore ?? '')}
                          placeholder="0-6"
                          onChange={e => updateScoreField(student, 'fitnessTestScore', e.target.value)}
                          className="w-20 min-h-[44px] p-2 text-center font-black text-base bg-white border-2 border-slate-300 rounded-xl outline-none focus:border-[#0D2B52] disabled:bg-slate-100"
                        />
                      </td>

                      {/* Yoga Score (Max 7) */}
                      <td className="p-2 text-center bg-indigo-50/10">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max="7"
                          disabled={isAbsent}
                          value={isAbsent ? '' : (assessment.yogicPracticesScore ?? '')}
                          placeholder="0-7"
                          onChange={e => updateScoreField(student, 'yogicPracticesScore', e.target.value)}
                          className="w-20 min-h-[44px] p-2 text-center font-black text-base bg-white border-2 border-slate-300 rounded-xl outline-none focus:border-[#0D2B52] disabled:bg-slate-100"
                        />
                      </td>

                      {/* Game Score (Max 7) */}
                      <td className="p-2 text-center bg-indigo-50/20">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max="7"
                          disabled={isAbsent}
                          value={isAbsent ? '' : (assessment.gameProficiencyScore ?? '')}
                          placeholder="0-7"
                          onChange={e => updateScoreField(student, 'gameProficiencyScore', e.target.value)}
                          className="w-20 min-h-[44px] p-2 text-center font-black text-base bg-white border-2 border-slate-300 rounded-xl outline-none focus:border-[#0D2B52] disabled:bg-slate-100"
                        />
                      </td>

                      {/* Record File (Max 5) */}
                      <td className="p-2 text-center bg-indigo-50/10">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          max="5"
                          disabled={isAbsent}
                          value={isAbsent ? '' : (assessment.recordFileScore ?? '')}
                          placeholder="0-5"
                          onChange={e => updateScoreField(student, 'recordFileScore', e.target.value)}
                          className="w-20 min-h-[44px] p-2 text-center font-black text-base bg-white border-2 border-slate-300 rounded-xl outline-none focus:border-[#0D2B52] disabled:bg-slate-100"
                        />
                      </td>

                      {/* Viva Voce (Max 5) */}
                      <td className="p-2 text-center bg-indigo-50/20">
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            max="5"
                            disabled={isAbsent}
                            value={isAbsent ? '' : (assessment.vivaVoceScore ?? '')}
                            placeholder="0-5"
                            onChange={e => updateScoreField(student, 'vivaVoceScore', e.target.value)}
                            className="w-16 min-h-[44px] p-2 text-center font-black text-base bg-white border-2 border-slate-300 rounded-xl outline-none focus:border-[#0D2B52] disabled:bg-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setVivaStudentTarget(student);
                              setShowVivaModal(true);
                            }}
                            className="p-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg transition-all cursor-pointer"
                            title="Open Viva Questions Helper"
                          >
                            <MessageSquare size={13} />
                          </button>
                        </div>
                      </td>

                      {/* Total Marks (/ 30) */}
                      <td className="p-3.5 text-center font-black text-sm text-slate-900 bg-slate-100/50">
                        {isAbsent ? (
                          <span className="text-rose-600 font-bold">AB</span>
                        ) : (
                          <span title={summary.isPartial ? `Partial — missing: ${summary.missing.join(', ')}` : summary.hasAnyMark ? undefined : 'Not assessed yet'}>
                            {summary.hasAnyMark ? total : '—'} <span className="text-[10px] text-slate-400 font-normal">/30{summary.isPartial ? ' partial' : ''}</span>
                          </span>
                        )}
                      </td>

                      {/* Grade Badge */}
                      <td className="p-3.5 text-center">
                        <span className={`px-2 py-0.5 rounded-md font-black text-[11px] border ${gradeInfo.color}`}>
                          {gradeInfo.grade}
                        </span>
                      </td>

                      {/* Quick Action */}
                      <td className="p-3.5 pr-5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => applyPresetForStudent(student, 'excellent')}
                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-md text-[10px] font-black uppercase transition-all cursor-pointer"
                            title="Set Full 30/30 Marks"
                          >
                            30M
                          </button>
                          <button
                            onClick={() => updateScoreField(student, 'status', isAbsent ? 'present' : 'absent')}
                            className={`px-2 py-1 rounded-md text-[10px] font-black uppercase transition-all cursor-pointer ${
                              isAbsent ? 'bg-rose-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                            }`}
                            title="Toggle Absent Status"
                          >
                            {isAbsent ? 'Mark Present' : 'Absent'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* FIELD CARDS TOUCH MODE */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudents.map((student, idx) => {
            const assessment = activeAssessments[student.id] || {
              fitnessTestScore: null,
              yogicPracticesScore: null,
              gameProficiencyScore: null,
              gameSelected: 'Basketball',
              yogaAsanasSelected: ['Bhujangasana (Cobra Pose)', 'Trikonasana (Triangle Pose)'],
              recordFileScore: null,
              vivaVoceScore: null,
              totalMarks: 0,
              status: 'draft'
            };

            const summary = summarizePractical(assessment);
            const isAbsent = summary.status === 'absent';
            const total = summary.total;
            const gradeInfo = isAbsent
              ? { grade: 'AB', color: 'bg-rose-100 text-rose-800 border-rose-300' }
              : summary.isComplete
              ? internalPracticalGuideBand(total)
              : { grade: summary.isPartial ? 'Partial' : 'Not assessed', color: 'bg-amber-100 text-amber-800 border-amber-300' };

            return (
              <div
                key={student.id}
                className="bg-white rounded-3xl p-5 border-2 border-slate-200 shadow-xs space-y-4 hover:border-indigo-300 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <span className="text-[10px] font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md">
                        Roll #{student.rollNumber || idx + 1}
                      </span>
                      <h4 className="text-base font-black text-slate-900 mt-1">{student.name}</h4>
                      <p className="text-xs text-slate-400 font-medium">Class {student.grade}-{student.section} &bull; {student.gender}</p>
                    </div>

                    <div className="text-right">
                      <span className={`px-2.5 py-1 rounded-lg font-black text-xs border ${gradeInfo.color}`}>
                        {gradeInfo.grade}{summary.isComplete ? ` (${total}/30)` : summary.isPartial ? ` (${total}/30 so far)` : ''}
                      </span>
                    </div>
                  </div>

                  {/* 5 Criteria Steppers */}
                  <div className="space-y-2.5 pt-3">
                    {/* Fitness (Max 6) */}
                    <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                      <div>
                        <span className="text-xs font-black text-slate-800">1. Physical Fitness</span>
                        <span className="text-[10px] text-slate-400 block font-bold">SAI KIFT Battery (Max 6)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateScoreField(student, 'fitnessTestScore', assessment.fitnessTestScore === null || assessment.fitnessTestScore === undefined ? '' : Math.max(0, assessment.fitnessTestScore - 1))}
                          className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-8 text-center font-black text-sm text-indigo-900">{assessment.fitnessTestScore ?? '–'}</span>
                        <button
                          type="button"
                          onClick={() => updateScoreField(student, 'fitnessTestScore', Math.min(6, (assessment.fitnessTestScore ?? 0) + 1))}
                          className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Yogic Practices (Max 7) */}
                    <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                      <div>
                        <span className="text-xs font-black text-slate-800">2. Yogic Practices</span>
                        <span className="text-[10px] text-slate-400 block font-bold">Asana Posture (Max 7)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateScoreField(student, 'yogicPracticesScore', assessment.yogicPracticesScore === null || assessment.yogicPracticesScore === undefined ? '' : Math.max(0, assessment.yogicPracticesScore - 1))}
                          className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-8 text-center font-black text-sm text-indigo-900">{assessment.yogicPracticesScore ?? '–'}</span>
                        <button
                          type="button"
                          onClick={() => updateScoreField(student, 'yogicPracticesScore', Math.min(7, (assessment.yogicPracticesScore ?? 0) + 1))}
                          className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Game Proficiency (Max 7) */}
                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-black text-slate-800">3. Game Proficiency</span>
                          <span className="text-[10px] text-slate-400 block font-bold">Skills & Match Play (Max 7)</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateScoreField(student, 'gameProficiencyScore', assessment.gameProficiencyScore === null || assessment.gameProficiencyScore === undefined ? '' : Math.max(0, assessment.gameProficiencyScore - 1))}
                            className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-8 text-center font-black text-sm text-indigo-900">{assessment.gameProficiencyScore ?? '–'}</span>
                          <button
                            type="button"
                            onClick={() => updateScoreField(student, 'gameProficiencyScore', Math.min(7, (assessment.gameProficiencyScore ?? 0) + 1))}
                            className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>

                      {/* Sport Selector */}
                      <select
                        value={assessment.gameSelected || 'Basketball'}
                        onChange={e => updateScoreField(student, 'gameSelected', e.target.value)}
                        className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-[11px] font-bold text-slate-700 outline-none"
                      >
                        {CBSE_GAMES_LIST.map(g => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>

                    {/* Record File (Max 5) */}
                    <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                      <div>
                        <span className="text-xs font-black text-slate-800">4. Record File</span>
                        <span className="text-[10px] text-slate-400 block font-bold">Fitness Log & Asanas (Max 5)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateScoreField(student, 'recordFileScore', assessment.recordFileScore === null || assessment.recordFileScore === undefined ? '' : Math.max(0, assessment.recordFileScore - 1))}
                          className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-8 text-center font-black text-sm text-indigo-900">{assessment.recordFileScore ?? '–'}</span>
                        <button
                          type="button"
                          onClick={() => updateScoreField(student, 'recordFileScore', Math.min(5, (assessment.recordFileScore ?? 0) + 1))}
                          className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>

                    {/* Viva Voce (Max 5) */}
                    <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                      <div>
                        <span className="text-xs font-black text-slate-800">5. Viva Voce</span>
                        <span className="text-[10px] text-slate-400 block font-bold">Oral Questions (Max 5)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setVivaStudentTarget(student);
                            setShowVivaModal(true);
                          }}
                          className="px-2 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
                          title="Generate Viva Questions"
                        >
                          <MessageSquare size={11} />
                          <span>Helper</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateScoreField(student, 'vivaVoceScore', assessment.vivaVoceScore === null || assessment.vivaVoceScore === undefined ? '' : Math.max(0, assessment.vivaVoceScore - 1))}
                          className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-8 text-center font-black text-sm text-indigo-900">{assessment.vivaVoceScore ?? '–'}</span>
                        <button
                          type="button"
                          onClick={() => updateScoreField(student, 'vivaVoceScore', Math.min(5, (assessment.vivaVoceScore ?? 0) + 1))}
                          className="w-11 h-11 bg-white hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center font-bold border-2 border-slate-300 cursor-pointer"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Preset Actions Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => applyPresetForStudent(student, 'excellent')}
                    className="flex-1 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-black text-[10px] uppercase rounded-lg transition-all cursor-pointer text-center"
                  >
                    Full 30M
                  </button>
                  <button
                    onClick={() => applyPresetForStudent(student, 'good')}
                    className="flex-1 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 font-black text-[10px] uppercase rounded-lg transition-all cursor-pointer text-center"
                  >
                    Good 25M
                  </button>
                  <button
                    onClick={() => updateScoreField(student, 'status', isAbsent ? 'present' : 'absent')}
                    className={`px-2.5 min-h-[40px] py-1.5 font-black text-xs uppercase rounded-lg transition-all cursor-pointer ${
                      isAbsent ? 'bg-rose-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isAbsent ? 'Present' : 'Absent'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs font-semibold text-slate-500 px-1 print:hidden">
        Guide Grade is a school/internal guide only — CBSE does not publish grade bands for the 30-mark practical alone.
        Blank components stay blank (not zero); totals marked “partial” still have components pending.
        Save All and Export always cover the full class list, even while searching.
      </p>

      {/* Examiner Details & Final Actions Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 print:hidden">
        <h3 className="text-sm font-black text-[#0D2B52]">Examiner &amp; School Code (shown on PDF sheet)</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="prac-internal-examiner" className="block text-xs font-extrabold text-slate-600 mb-1">
              Internal Examiner Name
            </label>
            <input
              id="prac-internal-examiner"
              type="text"
              value={internalExaminer}
              onChange={e => setInternalExaminer(e.target.value)}
              placeholder="PE Teacher name"
              className="w-full min-h-[48px] px-3.5 py-2.5 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl text-base font-bold text-[#0D2B52] outline-none focus:border-[#0D2B52]"
            />
          </div>
          <div>
            <label htmlFor="prac-external-examiner" className="block text-xs font-extrabold text-slate-600 mb-1">
              External Examiner Name
            </label>
            <input
              id="prac-external-examiner"
              type="text"
              value={externalExaminer}
              onChange={e => setExternalExaminer(e.target.value)}
              placeholder="Visiting examiner name"
              className="w-full min-h-[48px] px-3.5 py-2.5 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl text-base font-bold text-[#0D2B52] outline-none focus:border-[#0D2B52]"
            />
          </div>
          <div>
            <label htmlFor="prac-center-code" className="block text-xs font-extrabold text-slate-600 mb-1">
              School / Center Code
            </label>
            <input
              id="prac-center-code"
              type="text"
              inputMode="numeric"
              value={centerCode}
              onChange={e => setCenterCode(e.target.value)}
              placeholder="e.g. 65432"
              className="w-full min-h-[48px] px-3.5 py-2.5 bg-[#F5F7FA] border-2 border-slate-300 rounded-xl text-base font-bold text-[#0D2B52] outline-none focus:border-[#0D2B52]"
            />
          </div>
        </div>
      </div>

      <ToolFinalActionsBar
        title="Step 3: Print, Download PDF, or Share"
        subtitle="We will warn you if any student marks or examiner names are still missing."
        toolName={isRecordFileMode ? 'cbse_record_file' : 'cbse_practical_30m'}
        routePath={isRecordFileMode ? '/cbse-pe-record-file' : '/cbse-class-12-pe-practical'}
        onPrint={() => window.print()}
        onDownloadPdf={handleExportPdf}
        onShareWhatsApp={handleShareWhatsApp}
        missingItems={missingItems}
        isExample={isExample}
        extraActions={
          <>
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[48px] px-4 py-2.5 bg-white hover:bg-slate-100 text-[#0D2B52] border-2 border-slate-300 rounded-xl text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet size={16} />
              <span>Export CSV</span>
            </button>
          </>
        }
      />
        </>
      )}

      {/* Oral Viva Assistant Modal */}
      {showVivaModal && (
        <PracticalVivaAssistantModal
          student={vivaStudentTarget}
          selectedGame={vivaStudentTarget ? activeAssessments[vivaStudentTarget.id]?.gameSelected : undefined}
          selectedAsanas={vivaStudentTarget ? activeAssessments[vivaStudentTarget.id]?.yogaAsanasSelected : undefined}
          onClose={() => {
            setShowVivaModal(false);
            setVivaStudentTarget(null);
          }}
          onApplyScore={(score, notes) => {
            if (vivaStudentTarget) {
              updateScoreField(vivaStudentTarget, 'vivaVoceScore', score);
              if (notes) {
                const existing = activeAssessments[vivaStudentTarget.id];
                if (existing) {
                  if (isExample) {
                    setExampleAssessments(prev => ({ ...prev, [vivaStudentTarget.id]: { ...existing, vivaNotes: notes } }));
                  } else {
                    setAssessments(prev => ({ ...prev, [vivaStudentTarget.id]: { ...existing, vivaNotes: notes } }));
                  }
                }
              }
            }
          }}
        />
      )}

      {!hideEditorialGuide && (
        <PageEditorialGuide
          guide={PAGE_EDITORIAL_GUIDES['cbse-practical']}
          onNavigate={navigateSafe}
          showHeroHeader={false}
        />
      )}
    </div>
  );
};

export default PracticalAssessmentHub;
