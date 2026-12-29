
import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  UserPlus, 
  Mail, 
  Trash2, 
  Loader2, 
  CheckCircle2,
  AlertCircle,
  User,
  Users,
  UploadCloud,
  FileText,
  Sparkles,
  RefreshCw,
  Plus,
  ArrowRight,
  Globe,
  Share2,
  Search,
  Link,
  Copy,
  ExternalLink,
  Eye,
  Code,
  Tag,
  Info,
  Layers,
  Check,
  School,
  Trophy,
  Camera,
  X,
  Building,
  Award,
  Calendar,
  Download,
  ShieldCheck
} from 'lucide-react';
import Logo from './Logo.tsx';
import { toast } from '../services/toast.ts';
import { motion } from 'motion/react';
import { collection, query, where, getDocs, doc, setDoc, getDoc } from 'firebase/firestore';
import { fitnessService, SchoolMember } from '../services/fitnessService.ts';
import { isBrandSuperAdmin } from '../types';
import { auth, db } from '../services/firebase.ts';
import { SEOConfig, DEFAULT_SEO_CONFIG, loadSEOConfig, saveSEOConfig, RouteSEOOverride } from '../services/seoService.ts';
import { DataPrivacyTab } from './privacy/DataPrivacyTab.tsx';
import { privacyAuditService } from '../services/privacyAuditService.ts';
import { callAIBase } from '../services/geminiService.ts';
import { safeCopyToClipboard, downloadCsvFile } from '../utils/safeBrowser.ts';
import { sendTeacherInviteEmail } from '../services/emailService.ts';
import {
  classifyTimetableFile,
  isSaveableTimetableSlot,
  parseTimetableText,
  sanitizeTimetableSlots,
  TIMETABLE_MANUAL_ENTRY_HINT,
} from '../utils/timetableIngest.ts';
import {
  resolveUserAccessLevel,
  getAccessLevelMeta,
  ACCESS_LEVEL_MATRIX
} from '../utils/accessControl.ts';

const SchoolAdmin: React.FC = () => {
  const [members, setMembers] = useState<SchoolMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newMember, setNewMember] = useState<{ email: string; displayName: string; role: 'teacher' | 'admin' }>({ 
    email: '', 
    displayName: '', 
    role: 'teacher' 
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<SchoolMember | null>(null);
  const [allSchools, setAllSchools] = useState<any[]>([]);
  const [teacherSearchQuery, setTeacherSearchQuery] = useState<string>('');

  // Tab & Timetable Doc Ingest States
  const [activeAdminTab, setActiveAdminTab] = useState<'profile' | 'access' | 'ocr' | 'seo' | 'directory' | 'privacy'>(() => {
    const saved = localStorage.getItem('smartpe_admin_active_tab');
    if (saved && ['profile', 'access', 'ocr', 'seo', 'directory', 'privacy'].includes(saved)) {
      return saved as any;
    }
    return 'profile';
  });
  const [currentSchool, setCurrentSchool] = useState<any>(null);
  const [schoolNameInput, setSchoolNameInput] = useState<string>(() => localStorage.getItem('smartpe_school_name') || '');
  const [schoolLogoInput, setSchoolLogoInput] = useState<string>(() => localStorage.getItem('smartpe_school_logo') || '');
  const [schoolAddressInput, setSchoolAddressInput] = useState<string>('');
  const [savingBranding, setSavingBranding] = useState<boolean>(false);

  // Super Admin Institution Registry States (Names + Student Counts Only)
  const [academicPrograms, setAcademicPrograms] = useState<any[]>([]);
  const [institutionStatsMap, setInstitutionStatsMap] = useState<Record<string, { studentCount: number; updatedAt?: string }>>({});
  const [directorySearchQuery, setDirectorySearchQuery] = useState<string>('');
  const [directoryTypeFilter, setDirectoryTypeFilter] = useState<'all' | 'school' | 'academy'>('all');
  const [loadingDirectory, setLoadingDirectory] = useState<boolean>(false);
  const [deletingTargetId, setDeletingTargetId] = useState<string | null>(null);

  // Camera Capture States for School Logo
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [ingestLogs, setIngestLogs] = useState<string[]>([]);
  // idle: nothing attempted yet; reading/parsing: real text being processed;
  // done: slots really parsed from the admin's own text (review before saving);
  // failed: unsupported/unreadable/unparseable input — no slots were created.
  const [ingestStatus, setIngestStatus] = useState<'idle' | 'reading' | 'parsing' | 'done' | 'failed'>('idle');
  const [rawText, setRawText] = useState<string>('');
  const [extractedSlots, setExtractedSlots] = useState<{ id: string; coach: string; day: string; period: number; assignment: string }[]>([]);
  const [saveLoading, setSaveLoading] = useState(false);
  const [workloads, setWorkloads] = useState<any[]>([]);

  // SEO Configurations
  const [seoConfig, setSeoConfig] = useState<SEOConfig>(DEFAULT_SEO_CONFIG);
  const [seoLoading, setSeoLoading] = useState(false);
  const [selectedSeoSubTab, setSelectedSeoSubTab] = useState<'global' | 'routes' | 'social'>('global');
  const [selectedRouteKey, setSelectedRouteKey] = useState<string>('dashboard');
  const [seoPreviewMode, setSeoPreviewMode] = useState<'google' | 'social' | 'sitemap' | 'robots'>('google');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const isSuperAdmin = Boolean(
    auth.currentUser?.emailVerified === true && isBrandSuperAdmin(auth.currentUser?.email)
  );
  const [updatingRoleUid, setUpdatingRoleUid] = useState<string | null>(null);
  const isMountedRef = React.useRef(true);

  const accessLevel = React.useMemo(
    () =>
      resolveUserAccessLevel({
        user: auth.currentUser,
        member: userProfile,
        schoolAdminId: currentSchool?.adminId
      }),
    [userProfile, currentSchool?.adminId]
  );
  const accessMeta = React.useMemo(() => getAccessLevelMeta(accessLevel), [accessLevel]);
  const isPersonalWorkspace = !userProfile?.schoolId || userProfile.schoolId.startsWith('personal_');
  const isSchoolAdminUser = accessLevel === 'school_admin' || (accessLevel === 'teacher' && isPersonalWorkspace);
  const isTeacherInSharedSchool = accessLevel === 'teacher' && !isPersonalWorkspace;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (isSuperAdmin && activeAdminTab !== 'directory' && activeAdminTab !== 'privacy') {
      setActiveAdminTab('directory');
    } else if (isTeacherInSharedSchool && !['access', 'privacy'].includes(activeAdminTab)) {
      setActiveAdminTab('access');
    }
  }, [isSuperAdmin, isTeacherInSharedSchool, activeAdminTab]);

  useEffect(() => {
    if (!auth.currentUser) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const profile = await fitnessService.getSchoolMember(auth.currentUser!.uid);
        setUserProfile(profile);

        const currentSchoolId = profile?.schoolId || (auth.currentUser?.uid ? `personal_${auth.currentUser.uid}` : '');

        if (isSuperAdmin) {
          const [schools, progsList, statsSnap] = await Promise.all([
            fitnessService.getAllSchools(),
            fitnessService.getAllAcademicPrograms(),
            getDocs(collection(db, 'school_registration_stats')).catch(() => null)
          ]);
          setAllSchools(schools.map(s => ({ id: s.id, name: s.name, createdAt: s.createdAt })));
          setAcademicPrograms(progsList.map((p: any) => ({
            id: p.id,
            programName: p.programName,
            sport: p.sport,
            createdAt: p.createdAt
          })));
          const nextStats: Record<string, { studentCount: number; updatedAt?: string }> = {};
          if (statsSnap) {
            statsSnap.docs.forEach(d => {
              const sData = d.data() as any;
              nextStats[d.id] = {
                studentCount: Number(sData.studentCount || 0),
                updatedAt: sData.updatedAt
              };
            });
          }
          setInstitutionStatsMap(nextStats);
        }

        if (profile?.schoolId) {
          const schoolMembers = await fitnessService.getSchoolMembers(profile.schoolId);
          setMembers(schoolMembers);

          const sData = await fitnessService.getSchool(profile.schoolId, true);
          if (sData) {
            setCurrentSchool(sData);
            setSchoolNameInput(sData.name || profile.schoolName || '');
            setSchoolLogoInput(sData.logoUrl || profile.schoolLogo || '');
            setSchoolAddressInput(sData.address || '');
          } else if (profile.schoolName) {
            setSchoolNameInput(profile.schoolName);
            if (profile.schoolLogo) setSchoolLogoInput(profile.schoolLogo);
          }

          const q = query(collection(db, 'workloads'), where('schoolId', '==', profile.schoolId));
          const snap = await getDocs(q);
          const loadedWorkloads = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setWorkloads(loadedWorkloads);
        } else {
          setMembers([]);
          setWorkloads([]);
          if (isSuperAdmin) {
            setCurrentSchool(null);
            setSchoolNameInput('');
            setSchoolLogoInput('');
            setSchoolAddressInput('');
          }
        }

        // Load SEO Config using strictly own school/user scope
        const seoDocId = currentSchoolId || auth.currentUser!.uid;
        const loadedConfig = await loadSEOConfig(seoDocId);
        setSeoConfig(loadedConfig);
      } catch (err) {
        console.error("Error fetching school admin data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData().catch(err => console.error("Unhandled error in SchoolAdmin fetch:", err));
  }, [auth.currentUser?.uid]);

  // Listen to open super admin directory event
  useEffect(() => {
    const handleOpenDir = () => {
      setActiveAdminTab('directory');
    };
    window.addEventListener('open_superadmin_directory', handleOpenDir);
    return () => window.removeEventListener('open_superadmin_directory', handleOpenDir);
  }, []);

  const compressImage = (dataUrl: string, maxDim = 300): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/png', 0.85));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });
  };

  const handleSaveSchoolBranding = async () => {
    if (!auth.currentUser?.uid) {
      toast.error('You must be logged in to update school settings.');
      return;
    }
    if (!isSchoolAdminUser) {
      toast.error('Only a Level 2 School Admin can update school branding.');
      return;
    }

    setSavingBranding(true);
    try {
      const schoolIdToUpdate = currentSchool?.id || userProfile?.schoolId || `school_${auth.currentUser.uid}`;
      const updatedName = schoolNameInput.trim() || 'SmartPE Partner School';
      
      let logoUrl = schoolLogoInput;
      if (logoUrl && logoUrl.startsWith('data:image')) {
        logoUrl = await compressImage(logoUrl, 300);
      }

      const updatedData = {
        id: schoolIdToUpdate,
        name: updatedName,
        adminId: currentSchool?.adminId || auth.currentUser.uid,
        logoUrl: logoUrl || '',
        address: schoolAddressInput.trim()
      };

      await fitnessService.updateSchool(schoolIdToUpdate, updatedData);

      if (auth.currentUser?.uid) {
        await setDoc(doc(db, 'users', auth.currentUser.uid), {
          uid: auth.currentUser.uid,
          schoolName: updatedName,
          schoolLogo: updatedData.logoUrl,
          schoolId: schoolIdToUpdate
        }, { merge: true });

        await setDoc(doc(db, 'schoolMembers', auth.currentUser.uid), {
          uid: auth.currentUser.uid,
          schoolId: schoolIdToUpdate,
          role: userProfile?.role || 'admin',
          schoolName: updatedName,
          schoolLogo: updatedData.logoUrl,
          displayName: auth.currentUser.displayName || userProfile?.displayName || 'School Admin',
          email: auth.currentUser.email || userProfile?.email || ''
        }, { merge: true });
      }

      const freshSchool = await fitnessService.getSchool(schoolIdToUpdate, true);
      if (freshSchool) {
        setCurrentSchool(freshSchool);
      } else {
        setCurrentSchool({
          id: schoolIdToUpdate,
          name: updatedName,
          adminId: auth.currentUser.uid,
          logoUrl: updatedData.logoUrl,
          address: updatedData.address,
          createdAt: new Date().toISOString()
        });
      }

      if (userProfile) {
        setUserProfile({
          ...userProfile,
          schoolId: schoolIdToUpdate,
          schoolName: updatedName,
          schoolLogo: updatedData.logoUrl
        });
      }

      // Save locally to localStorage so it is displayed directly on app load
      localStorage.setItem('smartpe_school_name', updatedName);
      localStorage.setItem('smartpe_school_logo', updatedData.logoUrl || '');

      // Dispatch custom event to update App header and sidebar in real time
      window.dispatchEvent(new CustomEvent('school_branding_updated', {
        detail: {
          schoolName: updatedName,
          schoolLogo: updatedData.logoUrl
        }
      }));

      toast.success('School profile and custom logo saved successfully!');
    } catch (err: any) {
      console.error('Error saving school branding:', err);
      toast.error(err?.message || 'Failed to update school profile.');
    } finally {
      setSavingBranding(false);
    }
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo image size must be under 5MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const rawData = event.target?.result as string;
      const compressed = await compressImage(rawData, 300);
      setSchoolLogoInput(compressed);
      toast.success('Logo file attached and optimized! Click "Save School Profile & Custom Logo" to apply.');
    };
    reader.readAsDataURL(file);
  };

  // Camera Control Handlers
  const startCamera = async (mode = facingMode) => {
    setCameraError(null);
    setCapturedPhoto(null);
    setIsCameraOpen(true);
    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.warn("Camera access denied or unavailable:", err);
      setCameraError(err.message || 'Unable to access camera. Please check camera permissions or upload an image file.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setIsCameraOpen(false);
    setCapturedPhoto(null);
    setCameraError(null);
  };

  useEffect(() => {
    if (isCameraOpen && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [isCameraOpen, cameraStream]);

  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const maxDim = 300;
    let w = video.videoWidth || 640;
    let h = video.videoHeight || 480;
    if (w > maxDim || h > maxDim) {
      if (w > h) {
        h = Math.round((h * maxDim) / w);
        w = maxDim;
      } else {
        w = Math.round((w * maxDim) / h);
        h = maxDim;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/png', 0.85);
      setCapturedPhoto(dataUrl);
    }
  };

  const applyCapturedPhoto = () => {
    if (capturedPhoto) {
      setSchoolLogoInput(capturedPhoto);
      stopCamera();
      toast.success('Camera photo attached as school logo! Click "Save School Profile & Custom Logo" to apply.');
    }
  };

  // Timetable ingestion — honest paths only.
  // PDF / Word / image files are NOT read (no OCR/document parser exists in
  // this app): they produce an unsupported message and zero slots, never a
  // substituted sample timetable. Only .txt/.csv files and pasted text are
  // really read; slots only ever come from that text or manual entry.
  const failIngestion = (message: string) => {
    setIngestStatus('failed');
    setIngestLogs(prev => [...prev, message]);
    setError(message);
    setSuccess(null);
  };

  const acceptParsedSlots = (slots: { coach: string; day: string; period: number; assignment: string }[], sourceLabel: string) => {
    const enriched = slots.map((item, index) => ({
      id: `slot_${index}_${Math.random().toString(36).substr(2, 5)}`,
      coach: item.coach,
      day: item.day,
      period: item.period,
      assignment: item.assignment
    }));
    setExtractedSlots(enriched);
    setIngestStatus('done');
    setIngestLogs(prev => [...prev, `Parsed ${enriched.length} slot(s) from ${sourceLabel}. Review every row below before saving.`]);
    setSuccess(`Parsed ${enriched.length} teaching slot(s) from ${sourceLabel}. Please review and correct the rows before saving.`);
    setError(null);
  };

  // Parse text the admin really supplied (uploaded .txt/.csv or pasted).
  // Deterministic format first; the AI text parser is only a fallback for
  // free-form text, and its output is sanitized so missing fields are
  // dropped rather than filled with invented values.
  const parseSuppliedTimetableText = async (text: string, sourceLabel: string) => {
    if (!text.trim()) {
      failIngestion(`No timetable text was found in ${sourceLabel}, so no slots were created. ${TIMETABLE_MANUAL_ENTRY_HINT}`);
      return;
    }
    setRawText(text);

    const deterministic = parseTimetableText(text);
    if (deterministic.length > 0) {
      acceptParsedSlots(deterministic, sourceLabel);
      return;
    }

    setIngestStatus('parsing');
    setIngestLogs(prev => [...prev, 'No slots matched the documented text format. Sending the text you supplied to the AI text parser...']);
    try {
      const resData = await callAIBase({
        model: 'gemini-3.1-flash-lite',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `You are a physical education timetable text parser.
Analyze the following timetable text supplied by a school admin. Identify the teacher (coach) name, day of week (Monday, Tuesday, Wednesday, Thursday, Friday, Saturday or Sunday), period index (1 to 8), and the class assignment (e.g., "9A - Football").
Only return slots that are actually present in the text. Do not invent teachers, days, periods or assignments. If no complete slots are present, return [].

Return ONLY a valid JSON array block with this structure, without any extra text, headings, or explanation. It must follow this pattern:
[
  { "coach": "Coach Name", "day": "Monday", "period": 1, "assignment": "9A - Football" }
]

Timetable text to parse:
${text}`
              }
            ]
          }
        ]
      }, 1);

      const responseText = resData?.text || '';
      const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/) || responseText.match(/```\s*([\s\S]*?)\s*```/);
      const jsonStr = jsonMatch ? jsonMatch[1].trim() : responseText.trim();
      const slots = sanitizeTimetableSlots(JSON.parse(jsonStr));
      if (!isMountedRef.current) return;
      if (slots.length === 0) {
        failIngestion(`Could not find any complete timetable slots (coach, day, period, class) in ${sourceLabel}, so no slots were created. ${TIMETABLE_MANUAL_ENTRY_HINT}`);
        return;
      }
      acceptParsedSlots(slots, sourceLabel);
    } catch (err) {
      console.warn('AI timetable text parse failed: ', err);
      if (!isMountedRef.current) return;
      failIngestion(`Timetable parsing failed for ${sourceLabel}, so no slots were created. ${TIMETABLE_MANUAL_ENTRY_HINT}`);
    }
  };

  const handleTimetableFileIngestion = async (file: File) => {
    setSelectedFile(file);
    setError(null);
    setSuccess(null);
    setIngestLogs([`Selected file: "${file.name}" (${(file.size / 1024).toFixed(1)} KB)`]);

    const classification = classifyTimetableFile(file);
    if (classification.kind !== 'text') {
      // Unsupported (PDF/Word/image/other) or empty: the file is not read,
      // no sample is substituted, existing manually entered rows are kept,
      // and nothing from this file can be saved.
      failIngestion(classification.message);
      return;
    }

    setIngestStatus('reading');
    setIngestLogs(prev => [...prev, 'Reading the text file you uploaded...']);
    let text: string;
    try {
      text = await file.text();
    } catch (err) {
      console.warn('Timetable text file read failed: ', err);
      if (isMountedRef.current) {
        failIngestion(`"${file.name}" could not be read, so no slots were created. ${TIMETABLE_MANUAL_ENTRY_HINT}`);
      }
      return;
    }
    if (!isMountedRef.current) return;
    await parseSuppliedTimetableText(text, `"${file.name}"`);
  };

  const handleParsePastedTimetableText = async () => {
    setSelectedFile(null);
    setError(null);
    setSuccess(null);
    setIngestLogs(['Parsing the timetable text you pasted...']);
    setIngestStatus('reading');
    await parseSuppliedTimetableText(rawText, 'the pasted text');
  };

  const addManualSlotRow = () => {
    setExtractedSlots(prev => [...prev, {
      id: `slot_manual_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      coach: '',
      day: 'Monday',
      period: 1,
      assignment: ''
    }]);
  };

  const handleSaveMappedWorkloads = async () => {
    if (!extractedSlots.length) return;
    const incompleteCount = extractedSlots.filter(slot => !isSaveableTimetableSlot(slot)).length;
    if (incompleteCount > 0) {
      setError(`${incompleteCount} row(s) are incomplete. Every row needs a coach name, day, period (1-8) and class assignment before saving — nothing was saved.`);
      setSuccess(null);
      return;
    }
    setSaveLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const activeSchoolId = userProfile?.schoolId || 'school_demo';

      // Group slots by coach
      const grouped: Record<string, Record<string, string>> = {};
      extractedSlots.forEach(item => {
        const coach = item.coach.trim();
        if (!grouped[coach]) {
          grouped[coach] = {};
        }
        grouped[coach][`${item.day}_${item.period}`] = item.assignment.trim();
      });

      // Update / Create each coach workload in Firestore
      for (const [coachName, tt] of Object.entries(grouped)) {
        const existing = workloads.find(w => w.teacherName.toLowerCase() === coachName.toLowerCase());
        const workloadId = existing?.id || `workload_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const teacherId = existing?.teacherId || `teacher_${Math.random().toString(36).substr(2, 5)}`;

        const timetableText = Object.entries(tt)
          .map(([key, val]) => {
            const [day, period] = key.split('_');
            return `${day} Period ${period}: ${val}`;
          })
          .join(', ');

        const docRef = doc(db, 'workloads', workloadId);
        await setDoc(docRef, {
          id: workloadId,
          schoolId: activeSchoolId,
          teacherId: teacherId,
          teacherName: coachName,
          curriculum: existing?.curriculum || 'CBSE',
          termsCount: existing?.termsCount || 2,
          periodsCount: existing?.periodsCount || Object.keys(tt).length,
          assignedGrades: existing?.assignedGrades || 'Grades 6-12',
          primaryGames: existing?.primaryGames || ['General PE'],
          timetableText: timetableText,
          timetableData: JSON.stringify(tt),
          createdAt: new Date().toISOString()
        });
      }

      setSuccess(`Saved ${Object.keys(grouped).length} coach timetable(s) to the 'Department Daily Workflow' dashboard view.`);
      setIngestStatus('idle');
      setIngestLogs([]);
      setRawText('');
      setSelectedFile(null);
      setExtractedSlots([]);

      // Fetch fresh workloads list
      const q = query(collection(db, 'workloads'), where('schoolId', '==', activeSchoolId));
      const snap = await getDocs(q);
      setWorkloads(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (e: any) {
      console.error(e);
      setError(`Failed to map and save schedule records. error: ${e.message}`);
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDeleteMember = async (member: SchoolMember) => {
    if (!userProfile || !isSchoolAdminUser) {
      toast.error('Only a Level 2 School Admin can remove staff members.');
      return;
    }
    const memberName = member.displayName || member.email || 'this teacher';
    toast.confirm(`Remove ${memberName} from this school? Their access to school students, assessments, and classes will be revoked immediately.`, async () => {
      setLoading(true);
      setError(null);
      try {
        await fitnessService.deleteSchoolMember(member.uid, member.email, userProfile.schoolId);
        setSuccess(`Teacher ${memberName} was successfully removed from the school.`);
        toast.success(`Removed ${memberName} from school.`);
        
        // Refresh list
        const schoolMembers = await fitnessService.getSchoolMembers(userProfile.schoolId);
        setMembers(schoolMembers);
      } catch (err: any) {
        setError(err.message || 'Failed to remove member.');
        toast.error(err.message || 'Failed to remove member.');
      } finally {
        setLoading(false);
      }
    });
  };

  const handleUpdateMemberRole = async (member: SchoolMember, nextRole: 'teacher' | 'admin') => {
    if (!userProfile || !isSchoolAdminUser || member.role === nextRole) return;
    if (currentSchool?.adminId === member.uid && nextRole !== 'admin') {
      toast.error('The primary school creator must retain Level 2 School Admin access.');
      return;
    }

    setUpdatingRoleUid(member.uid);
    setError(null);
    try {
      await fitnessService.updateSchoolMemberRole(member.uid, userProfile.schoolId, nextRole);
      const schoolMembers = await fitnessService.getSchoolMembers(userProfile.schoolId);
      setMembers(schoolMembers);
      const roleTitle = nextRole === 'admin' ? 'Level 2 · School Admin' : 'Level 1 · PE Teacher';
      setSuccess(`Updated ${member.displayName || member.email} to ${roleTitle}.`);
      toast.success(`${member.displayName || member.email} updated to ${roleTitle}`);
    } catch (err: any) {
      setError(err?.message || 'Failed to update staff role.');
      toast.error(err?.message || 'Failed to update staff role.');
    } finally {
      setUpdatingRoleUid(null);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile || !isSchoolAdminUser) {
      toast.error('Only a Level 2 School Admin can grant school access.');
      return;
    }

    const cleanEmail = newMember.email.trim().toLowerCase();
    const cleanName = newMember.displayName.trim() || cleanEmail.split('@')[0] || 'Teacher';

    if (!cleanEmail) {
      setError('Please provide a valid teacher email address.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      // Check if this teacher is already in the school
      const existingInList = members.find(m => m.email.toLowerCase() === cleanEmail);
      if (existingInList) {
        setError(`A teacher with email "${cleanEmail}" is already added to this school.`);
        setLoading(false);
        return;
      }

      const targetSchoolName = currentSchool?.name || userProfile.schoolName || 'SmartPE Partner School';
      const pendingUid = `pending_${Math.random().toString(36).substr(2, 9)}`;
      await fitnessService.addTeamMember({
        uid: pendingUid,
        schoolId: userProfile.schoolId,
        schoolName: targetSchoolName,
        schoolLogo: currentSchool?.logoUrl || userProfile.schoolLogo || '',
        displayName: cleanName,
        email: cleanEmail,
        role: newMember.role || 'teacher'
      });

      const inviteRes = await sendTeacherInviteEmail({
        toEmail: cleanEmail,
        recipientName: cleanName,
        schoolName: targetSchoolName,
        role: newMember.role || 'teacher',
        inviterName: userProfile.displayName || auth.currentUser?.displayName || 'School Administrator',
        schoolId: userProfile.schoolId,
        inviteDocId: pendingUid
      }).catch(() => ({ success: false, message: '' }));

      setSuccess(
        inviteRes.success
          ? `Teacher ${cleanName} (${cleanEmail}) added and email invitation sent!`
          : `Teacher ${cleanName} (${cleanEmail}) added to school. They will have access upon sign-in.`
      );
      toast.success(inviteRes.success ? 'Teacher added & invite sent!' : 'Teacher added to school!');
      setIsAdding(false);
      setNewMember({ email: '', displayName: '', role: 'teacher' });
      
      // Refresh list
      const schoolMembers = await fitnessService.getSchoolMembers(userProfile.schoolId);
      setMembers(schoolMembers);
    } catch (err: any) {
      setError(err.message || 'Failed to add teacher.');
      toast.error(err.message || 'Failed to add teacher.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSeoConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSeoLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const currentSchoolId = userProfile?.schoolId || (auth.currentUser?.uid ? `personal_${auth.currentUser.uid}` : 'default');
      await saveSEOConfig(currentSchoolId, seoConfig);
      setSuccess("SEO Configuration saved successfully! Live search indexing tags, per-route metadata, and Open Graph tags have been synced to prioritize 'smartpeindia.app'.");
      toast.success("SEO Configuration saved & synced live!");
    } catch (err: any) {
      console.error("Error saving SEO config:", err);
      setError("Failed to save SEO Configuration: " + (err.message || err));
      toast.error("Error saving SEO configuration.");
    } finally {
      setSeoLoading(false);
    }
  };

  const handleSuperAdminDeleteSchool = (school: any) => {
    if (!isSuperAdmin || !school?.id) return;
    toast.confirm(
      `Admin Direct Delete: Permanently delete school "${school.name}" and ALL its students, test results, practicals, teams, and timetables immediately?`,
      async () => {
        setDeletingTargetId(school.id);
        try {
          const summary = await privacyAuditService.deleteSchoolWorkspaceData(school.id, {
            deleteSchoolRecord: true,
            deleteCurrentUserAccount: false,
            reason: 'Super Admin direct school deletion'
          });
          setAllSchools(prev => prev.filter(s => s.id !== school.id));
          setInstitutionStatsMap(prev => {
            const copy = { ...prev };
            delete copy[school.id];
            return copy;
          });
          if (currentSchool?.id === school.id) {
            setCurrentSchool(null);
          }
          toast.success(`School "${school.name}" & ${summary.deletedRecordsCount} records permanently deleted.`);
        } catch (err) {
          console.error('Super Admin school delete failed:', err);
          toast.error('Failed to delete school workspace.');
        } finally {
          setDeletingTargetId(null);
        }
      }
    );
  };

  const handleSuperAdminDeleteAcademy = (prog: any) => {
    if (!isSuperAdmin || !prog?.id) return;
    toast.confirm(
      `Admin Direct Delete: Permanently delete academy "${prog.programName}" and all athletes/assessments immediately?`,
      async () => {
        setDeletingTargetId(prog.id);
        try {
          const summary = await privacyAuditService.deleteAcademyProgramData(prog.id);
          setAcademicPrograms(prev => prev.filter(p => p.id !== prog.id));
          setInstitutionStatsMap(prev => {
            const copy = { ...prev };
            delete copy[prog.id];
            return copy;
          });
          toast.success(`Academy "${prog.programName}" & ${summary.deletedRecordsCount} records permanently deleted.`);
        } catch (err) {
          console.error('Super Admin academy delete failed:', err);
          toast.error('Failed to delete academy program.');
        } finally {
          setDeletingTargetId(null);
        }
      }
    );
  };

  if (loading && !members.length) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={48} />
      </div>
    );
  }

  if (!userProfile && !isSuperAdmin) {
    return (
      <div className="p-20 text-center space-y-6">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto">
          <Shield size={32} className="text-red-400" />
        </div>
        <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Profile Missing</h3>
        <p className="text-slate-500 max-w-md mx-auto">Please set up your teacher profile or join a school first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 border rounded-full text-[10px] font-black uppercase tracking-widest ${accessMeta.badgeClassName}`}>
              <ShieldCheck size={12} />
              <span>{accessMeta.label}</span>
            </span>
            {auth.currentUser?.email && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded-full text-[10px] font-bold">
                <Mail size={11} />
                <span>{auth.currentUser.email}</span>
              </span>
            )}
          </div>
          <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">
            {isSuperAdmin ? 'Platform School Registry' : 'School Network & Access Control'}
          </h2>
          <p className="text-slate-500 font-medium text-sm">
            {isSuperAdmin 
              ? 'View registered schools, sports academies, and total registered student counts (zero student or staff details).' 
              : isTeacherInSharedSchool
                ? `You are assigned as Level 1 · PE Teacher at ${currentSchool?.name || userProfile?.schoolName || 'your school'}. Administrative settings are managed by your Level 2 School Admin.`
                : 'Manage school branding, assign Level 1 Teachers & Level 2 School Admins by email, and configure timetables.'}
          </p>
        </div>
        {isSchoolAdminUser && !isSuperAdmin && (
          <button 
            onClick={() => setIsAdding(true)}
            className="px-6 py-3 bg-indigo-600 text-white border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex items-center gap-2"
          >
            <UserPlus size={16} />
            <span>Grant Access</span>
          </button>
        )}
      </div>

      {isTeacherInSharedSchool && (
        <div className="p-5 bg-amber-50 border-2 border-amber-400 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Shield className="text-amber-700 shrink-0 mt-0.5" size={20} />
            <div className="space-y-1">
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-950">
                Level 1 · PE Teacher Access Mode
              </h4>
              <p className="text-xs text-amber-900 font-medium leading-relaxed">
                Your email (<strong>{auth.currentUser?.email}</strong>) is mapped as a Level 1 PE Teacher in <strong>{currentSchool?.name || userProfile?.schoolName || 'this school'}</strong>. You can view your team roster and manage your own Data &amp; Privacy summary, while branding, staff role changes, timetable import, and SEO require Level 2 School Admin access.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b-4 border-slate-900 select-none overflow-x-auto">
        {!isSuperAdmin && !isTeacherInSharedSchool && (
          <button
            onClick={() => {
              setActiveAdminTab('profile');
              setError(null);
              setSuccess(null);
            }}
            className={`pb-4 px-8 text-xs font-black uppercase tracking-widest border-b-4 -mb-[4px] transition-all flex items-center gap-2 whitespace-nowrap ${activeAdminTab === 'profile' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <School size={14} />
            <span>School Profile & Branding</span>
          </button>
        )}
        {!isSuperAdmin && (
          <button
            onClick={() => {
              setActiveAdminTab('access');
              setError(null);
              setSuccess(null);
            }}
            className={`pb-4 px-8 text-xs font-black uppercase tracking-widest border-b-4 -mb-[4px] transition-all flex items-center gap-2 whitespace-nowrap ${activeAdminTab === 'access' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <User size={14} />
            <span>Team & Roles ({members.length})</span>
          </button>
        )}
        {!isSuperAdmin && !isTeacherInSharedSchool && (
          <button
            onClick={() => {
              setActiveAdminTab('ocr');
              setError(null);
              setSuccess(null);
            }}
            className={`pb-4 px-8 text-xs font-black uppercase tracking-widest border-b-4 -mb-[4px] transition-all flex items-center gap-2 whitespace-nowrap ${activeAdminTab === 'ocr' ? 'border-[#FF6B00] text-[#FF6B00]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <Sparkles className="animate-pulse" size={14} />
            <span>Timetable Import</span>
          </button>
        )}
        {!isSuperAdmin && !isTeacherInSharedSchool && (
          <button
            onClick={() => {
              setActiveAdminTab('seo');
              setError(null);
              setSuccess(null);
            }}
            className={`pb-4 px-8 text-xs font-black uppercase tracking-widest border-b-4 -mb-[4px] transition-all flex items-center gap-2 whitespace-nowrap ${activeAdminTab === 'seo' ? 'border-[#3B82F6] text-[#3B82F6]' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <Globe size={14} />
            <span>SEO Configuration</span>
          </button>
        )}
        <button
          onClick={() => {
            setActiveAdminTab('privacy');
            setError(null);
            setSuccess(null);
          }}
          className={`pb-4 px-8 text-xs font-black uppercase tracking-widest border-b-4 -mb-[4px] transition-all flex items-center gap-2 whitespace-nowrap ${activeAdminTab === 'privacy' ? 'border-emerald-600 text-emerald-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
        >
          <ShieldCheck size={14} />
          <span>Data & Privacy</span>
        </button>
        {isSuperAdmin && (
          <button
            onClick={() => {
              setActiveAdminTab('directory');
              setError(null);
              setSuccess(null);
            }}
            className={`pb-4 px-8 text-xs font-black uppercase tracking-widest border-b-4 -mb-[4px] transition-all flex items-center gap-2 whitespace-nowrap ${activeAdminTab === 'directory' ? 'border-emerald-500 text-emerald-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            <Building size={14} />
            <span>Registered Schools &amp; Academies ({allSchools.length + academicPrograms.length})</span>
          </button>
        )}
      </div>

      {success && (
        <div className="p-4 bg-emerald-50 text-emerald-600 border-2 border-slate-900 rounded-2xl text-xs font-bold flex items-center justify-between shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} />
            <span>{success}</span>
          </div>
          <button onClick={() => setSuccess(null)} className="hover:underline text-[10px] uppercase font-black tracking-wider">Dismiss</button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 text-red-650 border-2 border-slate-900 rounded-2xl text-xs font-bold flex items-center justify-between shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="hover:underline text-[10px] uppercase font-black tracking-wider">Dismiss</button>
        </div>
      )}

      {activeAdminTab === 'profile' ? (
        /* School Profile & Custom Logo Branding Panel */
        <div className="space-y-8 animate-in fade-in duration-300">
          <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 border-2 border-slate-900 p-8 rounded-[2.5rem] text-white shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] relative overflow-hidden">
            <div className="relative z-10">
              <span className="inline-flex px-3 py-1 border border-indigo-400 bg-indigo-800/80 text-indigo-100 rounded-lg text-[9px] font-black uppercase tracking-widest mb-4">
                Official School Profile & Custom Logo Branding
              </span>
              <h3 className="text-3xl font-black uppercase tracking-tighter mb-2">School Branding & Report Card Header</h3>
              <p className="text-indigo-200 text-sm font-medium max-w-3xl leading-relaxed">
                Configure your school's official registered name and upload a custom school logo. All student fitness reports, KIFT scorecards, test paper headers, and physical education registers will automatically reflect your school's logo alongside SmartPE India.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Form Column */}
            <div className="bg-white border-2 border-slate-900 p-8 rounded-[2.5rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-6">
              <h4 className="text-lg font-black uppercase tracking-tight text-slate-900 flex items-center gap-2">
                <School className="text-indigo-600" size={20} />
                <span>School Profile Details</span>
              </h4>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  Registered School Name *
                </label>
                <input
                  type="text"
                  value={schoolNameInput}
                  onChange={(e) => setSchoolNameInput(e.target.value)}
                  placeholder="e.g. Delhi Public School, R.K. Puram"
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-900 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[10px] text-slate-400 font-bold">
                  Appears on report card headers, certificates, and student scorecards.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  School Address / Affiliation Details (Optional)
                </label>
                <input
                  type="text"
                  value={schoolAddressInput}
                  onChange={(e) => setSchoolAddressInput(e.target.value)}
                  placeholder="e.g. CBSE Affiliation No. 1930211 • New Delhi"
                  className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-900 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Custom Logo Upload */}
              <div className="space-y-3 pt-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  Official Custom School Logo
                </label>

                <div className="flex flex-col sm:flex-row items-center gap-4 p-4 bg-slate-50 border-2 border-dashed border-slate-300 rounded-2xl">
                  {schoolLogoInput ? (
                    <div className="relative group flex-shrink-0">
                      <img src={schoolLogoInput} alt="School Logo" className="w-20 h-20 object-contain bg-white p-2 rounded-xl border border-slate-300 shadow-sm" />
                      <button
                        onClick={() => setSchoolLogoInput('')}
                        className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 shadow hover:bg-red-700"
                        title="Remove Logo"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ) : (
                    <div className="w-20 h-20 bg-indigo-50 border-2 border-slate-300 rounded-xl flex flex-col items-center justify-center text-indigo-600 flex-shrink-0">
                      <UploadCloud size={24} />
                      <span className="text-[9px] font-black uppercase mt-1">No Logo</span>
                    </div>
                  )}

                  <div className="space-y-2 flex-1 text-center sm:text-left">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startCamera('environment')}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-indigo-700 transition-colors inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <Camera size={14} />
                        <span>Snap Photo via Camera</span>
                      </button>

                      <label className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-wider cursor-pointer hover:bg-indigo-600 transition-colors inline-flex items-center gap-1.5 shadow-sm">
                        <UploadCloud size={14} />
                        <span>Upload Logo File</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold">
                      Snap live logo with camera or upload PNG/JPG (max 2MB).
                    </p>
                  </div>
                </div>
              </div>

              {/* Preset Emblem Options */}
              <div className="space-y-2 pt-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">
                  Or Pick a Preset Emblem
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'shield', name: 'Gold Crest', icon: Shield, color: 'bg-amber-100 text-amber-800 border-amber-300' },
                    { id: 'trophy', name: 'Royal Trophy', icon: Trophy, color: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
                    { id: 'star', name: 'Star Shield', icon: Sparkles, color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
                    { id: 'globe', name: 'Academic Star', icon: Globe, color: 'bg-slate-100 text-slate-800 border-slate-300' }
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const svgData = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="%234f46e5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`;
                        setSchoolLogoInput(svgData);
                        toast.success(`Selected ${preset.name} emblem!`);
                      }}
                      className={`p-2.5 rounded-xl border-2 flex flex-col items-center justify-center gap-1 hover:border-indigo-600 transition-all ${preset.color}`}
                    >
                      <preset.icon size={18} />
                      <span className="text-[9px] font-black uppercase">{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleSaveSchoolBranding}
                disabled={savingBranding}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest border-2 border-slate-900 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] hover:bg-indigo-700 active:translate-x-[1px] active:translate-y-[1px] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {savingBranding ? (
                  <>
                    <Loader2 className="animate-spin" size={16} />
                    <span>Saving School Profile...</span>
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    <span>Save School Profile & Custom Logo</span>
                  </>
                )}
              </button>
            </div>

            {/* Live Preview Column */}
            <div className="space-y-6">
              <div className="bg-white border-2 border-slate-900 p-8 rounded-[2.5rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black uppercase tracking-widest text-slate-900 flex items-center gap-2">
                    <Eye className="text-indigo-600" size={18} />
                    <span>Report Card Co-Branding Preview</span>
                  </h4>
                  <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-md border border-emerald-300">
                    Live Header Mode
                  </span>
                </div>

                <p className="text-xs font-bold text-slate-500">
                  This preview shows how your official school custom logo & registered school name will render alongside SmartPE India on Page 1, Page 2, Page 3, & Page 4 of student report cards:
                </p>

                {/* Simulated Header Card */}
                <div className="p-6 bg-slate-50 border-2 border-slate-900 rounded-2xl space-y-4 shadow-sm">
                  <div className="flex justify-between items-center border-b-2 border-slate-900 pb-3">
                    <div className="flex items-center gap-3">
                      <Logo showText={false} className="scale-75 origin-left -my-2" />
                      <span className="text-slate-300 font-bold">×</span>
                      {schoolLogoInput ? (
                        <img src={schoolLogoInput} alt="School Logo" className="h-8 w-auto max-w-[80px] object-contain" />
                      ) : (
                        <div className="p-1.5 bg-indigo-100 rounded-lg text-indigo-700">
                          <Shield size={16} />
                        </div>
                      )}
                      <div>
                        <div className="font-sans font-black text-xs text-indigo-950 uppercase tracking-widest">
                          {schoolNameInput || 'YOUR REGISTERED SCHOOL NAME'}
                        </div>
                        {schoolAddressInput && (
                          <div className="text-[9px] font-bold text-slate-400">
                            {schoolAddressInput}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[9px] font-black uppercase tracking-wider bg-slate-900 text-white px-2.5 py-1 rounded-md">
                        Page 2: Trend & Progress
                      </span>
                    </div>
                  </div>

                  <div className="text-center py-6 text-slate-400 text-xs font-mono border-2 border-dashed border-slate-300 rounded-xl bg-white space-y-1">
                    <p className="font-sans font-black text-slate-700 uppercase">CBSE-Aligned &amp; KIFT Physical Literacy Scorecard</p>
                    <p className="text-[10px] text-slate-400">[ Co-branded Report Content & Trend Analytics ]</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : activeAdminTab === 'access' ? (
        /* Teaching Staff & Member Access Panel */
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* Header Banner */}
          <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 border-2 border-slate-900 p-8 rounded-[2.5rem] text-white shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 z-10">
              <span className="inline-flex px-3 py-1 border border-indigo-400 bg-indigo-800/80 text-indigo-100 rounded-lg text-[9px] font-black uppercase tracking-widest">
                Email-Mapped Role-Based Access Control
              </span>
              <h3 className="text-3xl font-black uppercase tracking-tighter">Teaching Staff &amp; Email Role Planner</h3>
              <p className="text-indigo-200 text-sm font-medium max-w-2xl leading-relaxed">
                Assign each staff email as <strong className="text-white">Level 1 (PE Teacher)</strong> or <strong className="text-white">Level 2 (School Admin)</strong>. Staff automatically join your school when they sign in with a verified email matching their invite.
              </p>
            </div>
            {isSchoolAdminUser && (
              <div className="z-10 flex-shrink-0">
                <button 
                  onClick={() => {
                    setError(null);
                    setIsAdding(true);
                  }}
                  className="px-6 py-3.5 bg-white text-slate-900 border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-50 hover:shadow-lg transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex items-center gap-2 cursor-pointer"
                >
                  <UserPlus size={16} className="text-indigo-600" />
                  <span>Add Teacher / Invite Staff</span>
                </button>
              </div>
            )}
          </div>

          {/* 3-Level Access Matrix Reference */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ACCESS_LEVEL_MATRIX.map((tier) => (
              <div
                key={tier.levelKey}
                className={`p-5 rounded-2xl border-2 bg-white space-y-2.5 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] ${
                  tier.levelKey === accessLevel ? 'border-indigo-600 ring-2 ring-indigo-200' : 'border-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-900">{tier.title}</span>
                  {tier.levelKey === accessLevel && (
                    <span className="px-2 py-0.5 bg-indigo-600 text-white rounded-md text-[9px] font-black uppercase">Your Level</span>
                  )}
                </div>
                <p className="text-[11px] font-bold text-indigo-700">{tier.emailAssignmentRule}</p>
                <ul className="space-y-1 text-[11px] text-slate-600 font-medium list-disc pl-4">
                  {tier.capabilities.slice(0, 2).map((cap, idx) => (
                    <li key={idx}>{cap}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Search bar & count */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)]">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                value={teacherSearchQuery}
                onChange={(e) => setTeacherSearchQuery(e.target.value)}
                placeholder="Search teachers by name, email, or role..."
                className="w-full pl-10 pr-12 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-indigo-600"
              />
              {teacherSearchQuery && (
                <button
                  onClick={() => setTeacherSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="text-xs font-bold text-slate-600">
              Showing <span className="text-slate-900 font-black">{members.filter(m => !teacherSearchQuery.trim() || (m.displayName?.toLowerCase().includes(teacherSearchQuery.toLowerCase())) || (m.email?.toLowerCase().includes(teacherSearchQuery.toLowerCase())) || (m.role?.toLowerCase().includes(teacherSearchQuery.toLowerCase()))).length}</span> of {members.length} staff member{members.length !== 1 ? 's' : ''}
            </div>
          </div>

          {/* Members Table */}
          <div className="bg-white rounded-[2.5rem] border-2 border-slate-900 overflow-hidden shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-slate-900">
                  <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Teacher / Member</th>
                  <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Email Address</th>
                  <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Role</th>
                  <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                  <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members
                  .filter(m => {
                    if (!teacherSearchQuery.trim()) return true;
                    const q = teacherSearchQuery.toLowerCase().trim();
                    return (
                      (m.displayName && m.displayName.toLowerCase().includes(q)) ||
                      (m.email && m.email.toLowerCase().includes(q)) ||
                      (m.role && m.role.toLowerCase().includes(q))
                    );
                  })
                  .map(member => {
                    const isPending = member.uid.startsWith('pending_');
                    const isCurrentUser = member.uid === auth.currentUser?.uid;

                    return (
                      <tr key={member.uid} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-6">
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 border-2 border-slate-900 rounded-xl flex items-center justify-center font-black text-xs shadow-sm ${
                              member.role === 'admin' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {(member.displayName || member.email || 'PE').substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-black text-slate-900 uppercase tracking-tight">
                                {member.displayName || 'Teaching Staff'}
                              </div>
                              {isPending && (
                                <span className="text-[10px] font-bold text-amber-600 block mt-0.5">
                                  Invitation dispatched
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-6">
                          <span className="font-bold text-slate-600 text-xs">{member.email}</span>
                        </td>
                        <td className="p-6">
                          {isSchoolAdminUser && currentSchool?.adminId !== member.uid && !isCurrentUser ? (
                            <div className="flex items-center gap-2">
                              <select
                                value={member.role}
                                disabled={updatingRoleUid === member.uid}
                                onChange={(e) => handleUpdateMemberRole(member, e.target.value as 'teacher' | 'admin')}
                                aria-label={`Role for ${member.displayName || member.email}`}
                                className="px-3 py-1.5 border-2 border-slate-900 rounded-xl text-[11px] font-black uppercase bg-white text-slate-900 cursor-pointer disabled:opacity-50"
                              >
                                <option value="teacher">Level 1 · Teacher</option>
                                <option value="admin">Level 2 · School Admin</option>
                              </select>
                              {updatingRoleUid === member.uid && <Loader2 size={14} className="animate-spin text-indigo-600" />}
                            </div>
                          ) : (
                            <span className={`inline-flex px-3 py-1 border border-slate-900 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                              member.role === 'admin' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {member.role === 'admin' ? 'Level 2 · School Admin' : 'Level 1 · Teacher'}
                            </span>
                          )}
                        </td>
                        <td className="p-6">
                          {isPending ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-300 text-amber-800 rounded-lg text-[10px] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                              <span>Pending Sign-In</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg text-[10px] font-bold">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              <span>Active Member</span>
                            </span>
                          )}
                        </td>
                        <td className="p-6 text-right">
                          {isCurrentUser ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold">
                              <ShieldCheck size={14} className="text-indigo-600" />
                              <span>{member.role === 'admin' ? 'You (Level 2 Admin)' : 'You (Level 1 Teacher)'}</span>
                            </span>
                          ) : !isSchoolAdminUser ? (
                            <span className="text-[10px] font-bold uppercase text-slate-400">Read-Only</span>
                          ) : (
                            <button 
                              onClick={() => handleDeleteMember(member)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border-2 border-rose-300 hover:border-rose-600 rounded-xl text-xs font-black transition-all shadow-sm hover:shadow active:scale-95 cursor-pointer"
                              title={isPending ? "Cancel invitation" : "Remove this teacher from the school"}
                            >
                              <Trash2 size={14} />
                              <span>{isPending ? 'Cancel Invite' : 'Remove Teacher'}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>

            {members.length === 0 && (
              <div className="p-12 text-center space-y-4">
                <div className="w-16 h-16 bg-indigo-50 border-2 border-slate-900 rounded-2xl flex items-center justify-center mx-auto text-indigo-600">
                  <Users size={28} />
                </div>
                <h4 className="text-lg font-black text-slate-900 uppercase tracking-tight">No Teachers Added Yet</h4>
                <p className="text-slate-500 text-xs max-w-sm mx-auto font-medium">
                  Add PE teachers by entering their email. They will automatically be linked to your school once they register or sign in.
                </p>
                <button
                  onClick={() => setIsAdding(true)}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] hover:bg-indigo-700 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <UserPlus size={16} />
                  <span>Add First Teacher</span>
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Timetable import: text/CSV/paste/manual only.
           PDF, Word and image files are not read (no OCR in this app) and
           are reported unsupported — never replaced with sample data. */
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="bg-[#FFF4E5] border-2 border-slate-900 p-8 rounded-[2.5rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] relative overflow-hidden">
            <div className="relative z-10">
              <span className="inline-flex px-3 py-1 border border-slate-900 bg-[#FF6B00] text-white rounded-lg text-[9px] font-black uppercase tracking-widest mb-4">
                Timetable Import
              </span>
              <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter mb-2">Master Timetable Import</h3>
              <p className="text-slate-600 text-sm font-semibold max-w-3xl leading-relaxed">
                Upload a plain-text (.txt) or CSV (.csv) timetable, paste the timetable text, or add rows manually below. Parsed rows appear in the review grid — nothing is saved until you check them and tap save, which updates the <span className="text-indigo-600">Department Daily Workflow</span> roster.
              </p>
              <p className="text-slate-600 text-sm font-semibold max-w-3xl leading-relaxed mt-2">
                <strong className="text-slate-900">PDF, Word (.doc/.docx) and photo/image timetables cannot be read yet</strong> — SmartPE India has no OCR/document reader, so those files will not be opened and no slots will be created from them. Please copy the timetable into text/CSV, paste it below, or enter rows manually.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* File drop zone, paste box & import log */}
            <div className="lg:col-span-1 space-y-8">
              <div className="bg-white border-2 border-slate-900 p-8 rounded-[2.5rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-6">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Upload Text / CSV Schedule</span>

                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                      handleTimetableFileIngestion(e.dataTransfer.files[0]);
                    }
                  }}
                  onClick={() => document.getElementById('timetable-input-file')?.click()}
                  className={`border-4 border-dashed rounded-[2rem] p-10 text-center cursor-pointer transition-all relative group ${
                    dragOver ? 'border-[#FF6B00] bg-orange-50/30 shadow-none' : 'border-slate-300 hover:border-[#FF6B00] hover:bg-slate-50'
                  }`}
                >
                  <input
                    id="timetable-input-file"
                    type="file"
                    accept=".txt,.csv,text/plain,text/csv,.pdf,.doc,.docx,image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleTimetableFileIngestion(e.target.files[0]);
                      }
                      e.target.value = '';
                    }}
                  />
                  <UploadCloud size={48} className="mx-auto text-slate-400 group-hover:text-[#FF6B00] mb-4 transition-colors" />
                  <span className="block text-xs font-black text-slate-900 uppercase tracking-wider mb-1.5">
                    Drag & Drop File Here
                  </span>
                  <p className="text-[10px] font-bold text-slate-500 leading-normal">
                    Supported: plain text (.txt) and CSV (.csv) timetables only.
                    PDF, Word and image files are not read yet and will be reported as unsupported.
                  </p>
                  {selectedFile && (
                    <p className="text-[10px] font-black text-slate-700 mt-3 break-all">
                      Selected: {selectedFile.name}
                    </p>
                  )}
                </div>

                {/* Paste-text manual path */}
                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <label htmlFor="timetable-paste-text" className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                    Or paste timetable text
                  </label>
                  <textarea
                    id="timetable-paste-text"
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    rows={7}
                    placeholder={'COACH <Teacher Name>:\nMonday Period 1: Grade 9A - Football\n\nOr CSV rows:\n<Teacher Name>, Monday, Period 1, Grade 9A - Football'}
                    className="w-full py-2.5 px-3 border-2 border-slate-200 focus:border-indigo-600 rounded-2xl text-xs font-semibold text-slate-800 outline-none bg-slate-50 focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    disabled={!rawText.trim() || ingestStatus === 'reading' || ingestStatus === 'parsing'}
                    onClick={handleParsePastedTimetableText}
                    className="w-full py-2.5 bg-slate-900 text-white border-2 border-slate-900 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800"
                  >
                    <FileText size={13} />
                    <span>Parse Pasted Text</span>
                  </button>
                  <p className="text-[10px] font-bold text-slate-500 leading-normal">
                    If the text does not match the format above, it is sent to the AI text parser. Rows are only created from text you supplied — review them before saving.
                  </p>
                </div>
              </div>

              {/* Import log: truthful status only, no simulated scan */}
              {ingestStatus !== 'idle' && (
                <div className="bg-slate-900 border-2 border-slate-900 p-6 rounded-[2rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] text-emerald-400 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase font-sans">TIMETABLE IMPORT LOG</span>
                    {(ingestStatus === 'reading' || ingestStatus === 'parsing') && (
                      <Loader2 className="animate-spin text-emerald-400" size={14} />
                    )}
                  </div>

                  <div className="space-y-1.5 max-h-[220px] overflow-y-auto pr-1 text-[11px] font-mono leading-relaxed select-text">
                    {ingestLogs.map((log, lIdx) => (
                      <div key={lIdx} className="flex gap-2">
                        <span className="text-emerald-500 select-none">&gt;</span>
                        <span className={ingestStatus === 'failed' && lIdx === ingestLogs.length - 1 ? 'text-rose-300' : undefined}>{log}</span>
                      </div>
                    ))}
                  </div>

                  {ingestStatus === 'done' && (
                    <div className="p-3 border border-emerald-800/40 bg-emerald-950/20 text-emerald-300 rounded-2xl text-[10px] font-black uppercase text-center tracking-widest">
                      [OK] Parsed from your text — review rows before saving
                    </div>
                  )}
                  {ingestStatus === 'failed' && (
                    <div className="p-3 border border-rose-800/60 bg-rose-950/30 text-rose-300 rounded-2xl text-[10px] font-black uppercase text-center tracking-widest">
                      [!] Not imported — no slots were created
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sandbox editor, matching extracted slots */}
            <div className="lg:col-span-2">
              <div className="bg-white border-2 border-slate-00 p-8 rounded-[2.5rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-6 border-slate-900">
                <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                  <div>
                    <h4 className="font-extrabold text-slate-900 uppercase text-xs tracking-widest font-sans text-amber">
                      Mapping Sandbox Grid
                    </h4>
                    <p className="text-slate-400 text-xs font-semibold mt-1">
                      Review, add, or alter rows parsed from your text/CSV, or entered manually. Nothing is saved until you tap save.
                    </p>
                  </div>
                  {extractedSlots.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setExtractedSlots([]);
                        setIngestStatus('idle');
                        setIngestLogs([]);
                        setSelectedFile(null);
                        setRawText('');
                      }}
                      className="text-[9px] font-black text-rose-500 uppercase tracking-widest hover:underline"
                    >
                      Reset State
                    </button>
                  )}
                </div>

                {!extractedSlots.length ? (
                  <div className="py-20 text-center space-y-6">
                    <div className="w-20 h-20 bg-slate-50 border-2 border-slate-900 rounded-full flex items-center justify-center mx-auto text-slate-400 shadow-sm">
                      <FileText size={28} />
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800 uppercase tracking-tight text-md">No timetable rows yet</h4>
                      <p className="text-slate-500 text-xs max-w-sm mx-auto mt-1 font-semibold">
                        Upload a .txt/.csv timetable, paste timetable text, or add rows manually. PDF, Word and image files cannot be read yet, so they will not fill this grid.
                      </p>
                      <button
                        type="button"
                        onClick={addManualSlotRow}
                        className="px-5 py-2.5 border-2 border-slate-900 bg-white text-slate-800 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-slate-100 transition-all inline-flex items-center gap-1.5 shadow-sm"
                      >
                        <Plus size={12} />
                        <span>Add Row Manually</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6 anim-fade-in">
                    <div className="overflow-x-auto border-2 border-slate-900 rounded-2xl bg-white">
                      <table className="w-full border-collapse text-left">
                        <thead>
                          <tr className="bg-slate-50 border-b-2 border-slate-900">
                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Coach</th>
                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest col-span-1">Day of Week</th>
                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Period ID</th>
                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Grade & Activity Slot</th>
                            <th className="p-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Delete</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {extractedSlots.map((slot) => (
                            <tr key={slot.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-3">
                                <input
                                  type="text"
                                  value={slot.coach}
                                  placeholder="Coach name"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setExtractedSlots(prev => prev.map(s => s.id === slot.id ? { ...s, coach: val } : s));
                                  }}
                                  className="py-1.5 px-3 w-40 border border-slate-200 hover:border-slate-400 focus:border-indigo-600 rounded-xl text-xs font-black text-slate-900 uppercase leading-none outline-none focus:bg-white bg-slate-50 transition-all font-sans"
                                />
                              </td>
                              <td className="p-3">
                                <select
                                  value={slot.day}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setExtractedSlots(prev => prev.map(s => s.id === slot.id ? { ...s, day: val } : s));
                                  }}
                                  className="w-full py-1.5 px-2.5 border-2 border-slate-900 rounded-xl text-xs font-black uppercase text-slate-800 bg-white shadow-sm"
                                >
                                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => (
                                    <option key={d} value={d}>{d}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-3">
                                <select
                                  value={slot.period}
                                  onChange={(e) => {
                                    const val = Number(e.target.value);
                                    setExtractedSlots(prev => prev.map(s => s.id === slot.id ? { ...s, period: val } : s));
                                  }}
                                  className="w-20 py-1.5 px-2.5 border-2 border-slate-900 rounded-xl text-xs font-black text-slate-700 bg-white font-mono shadow-sm"
                                >
                                  {[1, 2, 3, 4, 5, 6, 7, 8].map(p => (
                                    <option key={p} value={p}>P{p}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="p-3">
                                <input
                                  type="text"
                                  value={slot.assignment}
                                  placeholder="Grade & activity"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setExtractedSlots(prev => prev.map(s => s.id === slot.id ? { ...s, assignment: val } : s));
                                  }}
                                  className="py-1.5 px-3 w-44 border border-slate-200 hover:border-slate-400 focus:border-indigo-600 rounded-xl text-xs font-black text-indigo-700 bg-indigo-50/10 leading-none outline-none focus:bg-white bg-slate-50 transition-all"
                                />
                              </td>
                              <td className="p-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => setExtractedSlots(prev => prev.filter(s => s.id !== slot.id))}
                                  className="p-2 border border-slate-900 hover:bg-rose-50 rounded-xl transition-all duration-150 text-rose-500 shadow-sm"
                                  title="Delete slot row"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Editor actions and save to workflows */}
                    <div className="flex flex-wrap items-center justify-between gap-4 p-5 border-2 border-slate-900 rounded-2xl bg-slate-50 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]-sm">
                      <div className="text-[11px] font-black uppercase text-slate-500 tracking-wider font-sans">
                        ROWS TO REVIEW: <strong className="text-slate-800 text-xs font-black">{extractedSlots.length}</strong>
                      </div>

                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={addManualSlotRow}
                          className="px-4 py-2 border-2 border-slate-900 bg-white text-slate-800 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-slate-100 transition-all flex items-center gap-1.5 shadow-sm"
                        >
                          <Plus size={12} />
                          <span>Add Row Manually</span>
                        </button>

                        <button
                          type="button"
                          disabled={saveLoading}
                          onClick={handleSaveMappedWorkloads}
                          className="px-5 py-2.5 bg-[#FF6B00] text-white border-2 border-slate-900 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-orange-650 hover:scale-[1.01] active:translate-y-0.5 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] duration-150 transition-all flex items-center gap-2"
                        >
                          {saveLoading ? <Loader2 className="animate-spin" size={13} /> : <Sparkles size={13} />}
                          <span>Save Reviewed Rows</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeAdminTab === 'seo' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* Header Card */}
          <div className="bg-[#0D2B52] border-4 border-slate-900 p-8 rounded-[2.5rem] shadow-[8px_8px_0px_0px_rgba(13,43,82,1)] text-white relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-3xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#D4A017]/20 border border-[#D4A017]/40 rounded-full text-[10px] font-black uppercase tracking-widest text-[#D4A017]">
                  <Globe size={12} />
                  <span>REACT-HELMET DYNAMIC SEO ENGINE</span>
                </div>
                <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tighter text-white font-display">
                  SEO & Public Brand Control Panel
                </h3>
                <p className="text-slate-200 text-sm font-medium leading-relaxed">
                  Optimize search engine visibility and prioritize <strong className="text-[#D4A017] font-black">smartpeindia.app</strong>! Configure route-specific meta tags, canonical URLs, and Open Graph previews managed dynamically via <code className="bg-white/10 px-1.5 py-0.5 rounded text-xs">react-helmet-async</code>.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <button
                  type="button"
                  onClick={handleSaveSeoConfig}
                  disabled={seoLoading}
                  className="px-6 py-3.5 bg-[#D4A017] text-[#0D2B52] border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#e0ac1e] transition-all shadow-[4px_4px_0px_0px_rgba(13,43,82,1)] flex items-center justify-center gap-2"
                >
                  {seoLoading ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
                  <span>{seoLoading ? 'Saving...' : 'Save All SEO Settings'}</span>
                </button>
              </div>
            </div>
            <div className="absolute right-[-40px] top-[-40px] w-64 h-64 text-[#D4A017]/10 -rotate-12 pointer-events-none">
              <Globe size={256} />
            </div>
          </div>

          {/* Sub-navigation tabs for SEO settings */}
          <div className="flex flex-wrap items-center gap-3 border-b-2 border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setSelectedSeoSubTab('global')}
              className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 border-2 ${
                selectedSeoSubTab === 'global'
                  ? 'bg-[#0D2B52] text-white border-slate-900 shadow-[3px_3px_0px_0px_rgba(13,43,82,1)]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Globe size={14} />
              <span>Global SEO & Domain</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedSeoSubTab('routes')}
              className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 border-2 ${
                selectedSeoSubTab === 'routes'
                  ? 'bg-[#0D2B52] text-white border-slate-900 shadow-[3px_3px_0px_0px_rgba(13,43,82,1)]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Layers size={14} />
              <span>Per-Route Meta Tags ({Object.keys(seoConfig.routeOverrides || {}).length} Overrides)</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedSeoSubTab('social')}
              className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center gap-2 border-2 ${
                selectedSeoSubTab === 'social'
                  ? 'bg-[#0D2B52] text-white border-slate-900 shadow-[3px_3px_0px_0px_rgba(13,43,82,1)]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Share2 size={14} />
              <span>Social & OpenGraph Cards</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Form Column */}
            <div className="lg:col-span-2 space-y-6">
              <form onSubmit={handleSaveSeoConfig} className="bg-white border-4 border-slate-900 p-8 rounded-[2.5rem] shadow-[6px_6px_0px_0px_rgba(13,43,82,0.15)] space-y-6">
                
                {/* GLOBAL SEO SUB-TAB */}
                {selectedSeoSubTab === 'global' && (
                  <div className="space-y-6 animate-in fade-in duration-200">
                    <div>
                      <h4 className="text-xl font-black text-[#0D2B52] uppercase tracking-tight font-display mb-1">
                        Domain & Global Indexing Configuration
                      </h4>
                      <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                        Control canonical indexing targets and baseline metadata rendered across all app pages.
                      </p>
                    </div>

                    {/* Canonical URL Domain prioritization */}
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2.5 block flex items-center gap-1.5">
                        <Tag size={12} className="text-[#D4A017]" />
                        <span>Prioritized Canonical Domain</span>
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => setSeoConfig({ ...seoConfig, canonicalUrl: 'https://smartpeindia.app/' })}
                          className={`p-5 border-4 rounded-2xl text-left transition-all flex flex-col justify-between ${
                            seoConfig.canonicalUrl === 'https://smartpeindia.app/' || seoConfig.canonicalUrl === 'https://smartpeindia.app'
                              ? 'border-[#0D2B52] bg-[#0D2B52]/5 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-sm font-black uppercase tracking-wider text-[#0D2B52]">smartpeindia.app</span>
                            <span className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[9px] font-black uppercase tracking-widest">
                              RECOMMENDED
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-600 font-semibold mt-3 leading-normal">
                            Primary custom domain. Strongly prioritized by search engines for all school fitness reports & PE resources in India.
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSeoConfig({ ...seoConfig, canonicalUrl: 'https://smartpeindia.vercel.app/' })}
                          className={`p-5 border-4 rounded-2xl text-left transition-all flex flex-col justify-between ${
                            seoConfig.canonicalUrl === 'https://smartpeindia.vercel.app/' || seoConfig.canonicalUrl === 'https://smartpeindia.vercel.app'
                              ? 'border-[#0D2B52] bg-[#0D2B52]/5 shadow-[4px_4px_0px_0px_rgba(13,43,82,1)]'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <span className="text-sm font-black uppercase tracking-wider text-slate-700">smartpeindia.vercel.app</span>
                          <span className="text-[11px] text-slate-500 font-semibold mt-3 leading-normal">
                            Secondary fallback deployment URL. Use as backup redirect target.
                          </span>
                        </button>
                      </div>

                      {/* Custom Canonical Input */}
                      <div className="mt-4">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 block">Custom Canonical Base URL</label>
                        <input
                          type="url"
                          required
                          value={seoConfig.canonicalUrl}
                          onChange={e => setSeoConfig({ ...seoConfig, canonicalUrl: e.target.value })}
                          className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all font-mono"
                          placeholder="https://smartpeindia.app/"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {/* Title Prefix */}
                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Brand Meta Title Prefix</label>
                        <input
                          type="text"
                          required
                          className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all"
                          value={seoConfig.metaTitlePrefix}
                          onChange={e => setSeoConfig({ ...seoConfig, metaTitlePrefix: e.target.value })}
                          placeholder="e.g. SmartPE India"
                        />
                      </div>

                      {/* Site Name */}
                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Site Name (og:site_name)</label>
                        <input
                          type="text"
                          required
                          className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all"
                          value={seoConfig.siteName || 'SmartPE India'}
                          onChange={e => setSeoConfig({ ...seoConfig, siteName: e.target.value })}
                          placeholder="SmartPE India"
                        />
                      </div>
                    </div>

                    {/* Global Meta Description */}
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Global Meta Description</label>
                      <textarea
                        rows={3}
                        required
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all resize-none"
                        value={seoConfig.metaDescription}
                        onChange={e => setSeoConfig({ ...seoConfig, metaDescription: e.target.value })}
                        placeholder="Comprehensive description summarizing your PE digital platform capabilities..."
                      />
                    </div>

                    {/* Global Keywords */}
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Global Search Keywords</label>
                      <input
                        type="text"
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all"
                        value={seoConfig.keywords || ''}
                        onChange={e => setSeoConfig({ ...seoConfig, keywords: e.target.value })}
                        placeholder="PE Teachers India, CBSE PE Lesson Plan, Khelo India Fitness Test, smartpeindia.app"
                      />
                    </div>

                    {/* Author & Indexing options */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Publisher / Author</label>
                        <input
                          type="text"
                          className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all"
                          value={seoConfig.author || 'L Samy, SmartPE India'}
                          onChange={e => setSeoConfig({ ...seoConfig, author: e.target.value })}
                          placeholder="L Samy, SmartPE India"
                        />
                      </div>

                      <div className="flex flex-col justify-end">
                        <label className="flex items-center gap-3 bg-slate-50 p-3.5 border-2 border-slate-200 rounded-xl cursor-pointer hover:bg-slate-100 transition-colors">
                          <input
                            type="checkbox"
                            className="w-5 h-5 text-[#0D2B52] border-slate-300 rounded focus:ring-[#0D2B52] cursor-pointer"
                            checked={seoConfig.allowCrawling}
                            onChange={e => setSeoConfig({ ...seoConfig, allowCrawling: e.target.checked })}
                          />
                          <div>
                            <span className="text-xs font-black text-[#0D2B52] uppercase block">Allow Search Engine Indexing</span>
                            <span className="text-[10px] text-slate-500 font-semibold block">Injects `index, follow` tags for Googlebot</span>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* PER-ROUTE SEO OVERRIDES SUB-TAB */}
                {selectedSeoSubTab === 'routes' && (
                  <div className="space-y-6 animate-in fade-in duration-200">
                    <div>
                      <h4 className="text-xl font-black text-[#0D2B52] uppercase tracking-tight font-display mb-1">
                        Per-Route Dynamic Meta Tag Customizer
                      </h4>
                      <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                        Customize route-specific titles, meta descriptions, and canonical sub-paths so each tab on <strong className="text-[#0D2B52]">smartpeindia.app</strong> has unique search metadata.
                      </p>
                    </div>

                    {/* Route Selector Dropdown / Buttons */}
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Select App View / Route to Edit</label>
                      <select
                        value={selectedRouteKey}
                        onChange={e => setSelectedRouteKey(e.target.value)}
                        className="w-full p-4 bg-slate-50 border-2 border-slate-900 rounded-2xl font-black text-sm uppercase tracking-wider text-[#0D2B52] outline-none focus:bg-white shadow-sm"
                      >
                        <option value="dashboard">Dashboard & Overview (/)</option>
                        <option value="planner">Lesson Planner (/cbse-pe-lesson-planner)</option>
                        <option value="yearly">Yearly Curriculum Planner (/yearly-planner)</option>
                        <option value="weekly-planner">Academic Weekly Planner (/weekly-planner)</option>
                        <option value="fitness">Khelo India Fitness Tests (/fitness-tests)</option>
                        <option value="khelo">Khelo India Calculator (/khelo-india-fitness-test-calculator)</option>
                        <option value="school-admin">School Admin Center (/school-admin)</option>
                        <option value="subscription-plans">Pricing & Pilot (/pricing)</option>
                        <option value="about">About SmartPE India (/about)</option>
                        <option value="contact">Contact & Support (/contact)</option>
                      </select>
                    </div>

                    {/* Current Route Fields */}
                    {(() => {
                      const currentOverride = seoConfig.routeOverrides?.[selectedRouteKey] || {};

                      const updateRouteField = (field: keyof RouteSEOOverride, val: string) => {
                        setSeoConfig(prev => ({
                          ...prev,
                          routeOverrides: {
                            ...prev.routeOverrides,
                            [selectedRouteKey]: {
                              ...prev.routeOverrides?.[selectedRouteKey],
                              [field]: val
                            }
                          }
                        }));
                      };

                      return (
                        <div className="bg-slate-50 border-2 border-slate-200 p-6 rounded-2xl space-y-5">
                          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <span className="text-xs font-black text-[#0D2B52] uppercase tracking-wider flex items-center gap-1.5">
                              <Tag size={14} className="text-[#D4A017]" />
                              <span>Editing: {selectedRouteKey.toUpperCase()} Route</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const newOverrides = { ...(seoConfig.routeOverrides || {}) };
                                delete newOverrides[selectedRouteKey];
                                setSeoConfig({ ...seoConfig, routeOverrides: newOverrides });
                                toast.info(`Reset ${selectedRouteKey} route to default`);
                              }}
                              className="text-[10px] font-black text-rose-600 uppercase tracking-widest hover:underline"
                            >
                              Reset Route
                            </button>
                          </div>

                          <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 block">Route Page Title</label>
                            <input
                              type="text"
                              value={currentOverride.title || ''}
                              onChange={e => updateRouteField('title', e.target.value)}
                              className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52]"
                              placeholder="e.g., AI PE Lesson Plan Generator (CBSE/ICSE)"
                            />
                            <p className="text-[10px] text-slate-400 font-semibold mt-1">
                              Rendered as: <code className="text-[#0D2B52]">{currentOverride.title || 'Default Title'} | {seoConfig.metaTitlePrefix || 'SmartPE India'}</code>
                            </p>
                          </div>

                          <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 block">Route Meta Description</label>
                            <textarea
                              rows={2}
                              value={currentOverride.description || ''}
                              onChange={e => updateRouteField('description', e.target.value)}
                              className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] resize-none"
                              placeholder="Specific description for this route..."
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 block">Canonical Sub-Path</label>
                              <input
                                type="text"
                                value={currentOverride.canonicalPath || ''}
                                onChange={e => updateRouteField('canonicalPath', e.target.value)}
                                className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] font-mono"
                                placeholder={`/#${selectedRouteKey}`}
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 block">Route Keywords</label>
                              <input
                                type="text"
                                value={currentOverride.keywords || ''}
                                onChange={e => updateRouteField('keywords', e.target.value)}
                                className="w-full px-4 py-3 bg-white border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52]"
                                placeholder="Route specific keywords..."
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* SOCIAL CARDS SUB-TAB */}
                {selectedSeoSubTab === 'social' && (
                  <div className="space-y-6 animate-in fade-in duration-200">
                    <div>
                      <h4 className="text-xl font-black text-[#0D2B52] uppercase tracking-tight font-display mb-1">
                        Open Graph & Social Sharing Cards
                      </h4>
                      <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                        Control how shared links display on WhatsApp, Telegram, Twitter, and Facebook when parents or teachers send links.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {/* Social Preview Title */}
                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Social Title (og:title)</label>
                        <input
                          type="text"
                          required
                          className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all"
                          value={seoConfig.socialTitle}
                          onChange={e => setSeoConfig({ ...seoConfig, socialTitle: e.target.value })}
                          placeholder="Catchy sharing title..."
                        />
                      </div>

                      {/* Twitter Handle */}
                      <div>
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Twitter Handle (twitter:site)</label>
                        <input
                          type="text"
                          className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all"
                          value={seoConfig.twitterHandle || '@smartpeindia'}
                          onChange={e => setSeoConfig({ ...seoConfig, twitterHandle: e.target.value })}
                          placeholder="@smartpeindia"
                        />
                      </div>
                    </div>

                    {/* Social Description */}
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Social Description (og:description)</label>
                      <textarea
                        rows={3}
                        required
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all resize-none"
                        value={seoConfig.socialDescription}
                        onChange={e => setSeoConfig({ ...seoConfig, socialDescription: e.target.value })}
                        placeholder="Short copy specifically written to drive click-throughs on social networks..."
                      />
                    </div>

                    {/* Social Image URL & Preset Selection */}
                    <div>
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Social Image Banner URL (og:image)</label>
                      <div className="relative mb-3">
                        <Link className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                          type="text"
                          required
                          className="w-full pl-12 pr-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl font-bold text-sm outline-none focus:border-[#0D2B52] focus:bg-white transition-all"
                          value={seoConfig.socialImageUrl}
                          onChange={e => setSeoConfig({ ...seoConfig, socialImageUrl: e.target.value })}
                          placeholder="https://..."
                        />
                      </div>

                      {/* Preset Image Options */}
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Or select a high-res PE preset image:</span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                          { label: 'PE Sports Action', url: 'https://images.unsplash.com/photo-1594882645126-14020914d58d?q=80&w=1200&auto=format&fit=crop' },
                          { label: 'School Playground', url: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=1200&auto=format&fit=crop' },
                          { label: 'Fitness Battery', url: 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?q=80&w=1200&auto=format&fit=crop' },
                          { label: 'Athletics & Track', url: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?q=80&w=1200&auto=format&fit=crop' }
                        ].map((preset, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setSeoConfig({ ...seoConfig, socialImageUrl: preset.url })}
                            className={`p-2 border-2 rounded-xl text-left overflow-hidden transition-all group ${
                              seoConfig.socialImageUrl === preset.url ? 'border-[#0D2B52] bg-[#0D2B52]/5' : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="aspect-video w-full rounded-lg overflow-hidden mb-1.5 bg-slate-100 relative">
                              <img src={preset.url} alt={preset.label} className="w-full h-full object-cover group-hover:scale-105 transition-transform" referrerPolicy="no-referrer" />
                            </div>
                            <span className="text-[10px] font-bold text-slate-800 block truncate">{preset.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-end pt-4 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={seoLoading}
                    className="px-8 py-4 bg-[#0D2B52] text-white border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-[#164077] transition-all shadow-[4px_4px_0px_0px_rgba(13,43,82,1)] flex items-center justify-center gap-2 min-w-[200px]"
                  >
                    {seoLoading ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        <span>Syncing & Saving...</span>
                      </>
                    ) : (
                      <>
                        <Globe size={16} className="text-[#D4A017]" />
                        <span>Save All SEO Settings</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Sidebar Column: Previews, Sitemap & Robots.txt */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white border-4 border-slate-900 p-6 rounded-[2.5rem] shadow-[6px_6px_0px_0px_rgba(13,43,82,0.15)] space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs font-black text-[#0D2B52] uppercase tracking-wider flex items-center gap-1.5">
                    <Eye size={16} className="text-[#D4A017]" />
                    <span>Live SEO Inspector</span>
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[9px] font-black uppercase tracking-widest">
                    LIVE
                  </span>
                </div>

                {/* Preview Mode Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSeoPreviewMode('google')}
                    className={`py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${
                      seoPreviewMode === 'google' ? 'bg-[#0D2B52] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Google Search
                  </button>

                  <button
                    type="button"
                    onClick={() => setSeoPreviewMode('social')}
                    className={`py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${
                      seoPreviewMode === 'social' ? 'bg-[#0D2B52] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    WhatsApp Card
                  </button>

                  <button
                    type="button"
                    onClick={() => setSeoPreviewMode('sitemap')}
                    className={`py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${
                      seoPreviewMode === 'sitemap' ? 'bg-[#0D2B52] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    XML Sitemap
                  </button>

                  <button
                    type="button"
                    onClick={() => setSeoPreviewMode('robots')}
                    className={`py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${
                      seoPreviewMode === 'robots' ? 'bg-[#0D2B52] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    robots.txt
                  </button>
                </div>

                {/* GOOGLE SEARCH PREVIEW */}
                {seoPreviewMode === 'google' && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Google Search Result Snippet Preview</span>
                    
                    <div className="p-4 bg-white border-2 border-slate-200 rounded-2xl space-y-2 shadow-sm font-sans">
                      {/* Brand Favicon & Site Name Line (Google's Search format) */}
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden flex-shrink-0 p-0.5">
                          <img src="/favicon-48x48.png" alt="SmartPE India Logo" className="w-full h-full object-contain" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-slate-900 leading-none truncate">
                            {seoConfig.siteName || 'SmartPE India'}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono leading-tight truncate">
                            {(seoConfig.canonicalUrl || 'https://smartpeindia.app/').replace(/\/$/, '')}{selectedSeoSubTab === 'routes' ? (seoConfig.routeOverrides?.[selectedRouteKey]?.canonicalPath || `/${selectedRouteKey}`) : ''}
                          </span>
                        </div>
                      </div>

                      {/* Snippet Title */}
                      <h5 className="text-[#1a0dab] hover:underline font-normal text-base leading-snug cursor-pointer font-sans line-clamp-2">
                        {selectedSeoSubTab === 'routes' && seoConfig.routeOverrides?.[selectedRouteKey]?.title
                          ? `${seoConfig.routeOverrides[selectedRouteKey].title} | ${seoConfig.metaTitlePrefix || 'SmartPE India'}`
                          : `${seoConfig.metaTitlePrefix || 'SmartPE India'} | Your Digital PE Department`}
                      </h5>

                      {/* Snippet Description */}
                      <p className="text-xs text-[#4d5156] font-normal leading-relaxed line-clamp-3">
                        <strong className="text-slate-800">SmartPE India</strong> {selectedSeoSubTab === 'routes' && seoConfig.routeOverrides?.[selectedRouteKey]?.description
                          ? seoConfig.routeOverrides[selectedRouteKey].description
                          : (seoConfig.metaDescription || "PE Digital Department for CBSE teachers and schools in India.")}
                      </p>

                      {/* Google Sitelinks */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px] text-[#1a0dab]">
                        <span className="hover:underline cursor-pointer font-medium">PE Lesson Planner</span>
                        <span className="hover:underline cursor-pointer font-medium">Khelo India Tests</span>
                        <span className="hover:underline cursor-pointer font-medium">Curriculum Planner</span>
                        <span className="hover:underline cursor-pointer font-medium">Pricing &amp; Free Pilot</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* WHATSAPP / SOCIAL CARD PREVIEW */}
                {seoPreviewMode === 'social' && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">WhatsApp & Chat Card Preview</span>

                    <div className="bg-slate-100/80 p-3 rounded-2xl border border-slate-200">
                      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                        {seoConfig.socialImageUrl ? (
                          <div className="aspect-[1.91/1] w-full bg-slate-200 relative overflow-hidden">
                            <img
                              src={seoConfig.socialImageUrl}
                              alt="Social Preview Banner"
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        ) : (
                          <div className="aspect-[1.91/1] w-full bg-[#0D2B52]/10 flex items-center justify-center">
                            <Globe size={40} className="text-[#0D2B52]/40" />
                          </div>
                        )}

                        <div className="p-3.5 space-y-1">
                          <span className="text-[9px] font-black uppercase text-[#0D2B52] tracking-widest block">
                            {seoConfig.metaTitlePrefix || 'SmartPE India'}
                          </span>
                          <h5 className="font-bold text-xs text-slate-800 line-clamp-1">
                            {seoConfig.socialTitle || 'SmartPE India - Your Digital PE Department'}
                          </h5>
                          <p className="text-[10px] text-slate-500 font-medium leading-relaxed line-clamp-2">
                            {seoConfig.socialDescription || 'Generate CBSE/ICSE PE lesson plans in 60 seconds.'}
                          </p>
                          <div className="text-[9px] text-slate-400 font-bold flex items-center gap-1 pt-1.5 border-t border-slate-100 uppercase tracking-widest font-mono">
                            <Link size={8} />
                            <span>{(seoConfig.canonicalUrl || 'https://smartpeindia.app/').replace('https://', '').replace(/\/$/, '')}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* DYNAMIC XML SITEMAP PREVIEW */}
                {seoPreviewMode === 'sitemap' && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Generated XML Sitemap</span>
                      <button
                        type="button"
                        onClick={() => {
                          const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${seoConfig.canonicalUrl || 'https://smartpeindia.app/'}</loc>\n    <priority>1.0</priority>\n  </url>\n</urlset>`;
                          safeCopyToClipboard(xml, "XML Sitemap copied to clipboard!");
                          setCopiedText('xml');
                          setTimeout(() => isMountedRef.current && setCopiedText(null), 2000);
                        }}
                        className="text-[10px] font-black text-[#0D2B52] uppercase tracking-wider flex items-center gap-1 hover:underline"
                      >
                        {copiedText === 'xml' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                        <span>{copiedText === 'xml' ? 'Copied!' : 'Copy XML'}</span>
                      </button>
                    </div>

                    <div className="bg-slate-900 border-2 border-slate-950 p-4 rounded-2xl font-mono text-[9px] text-emerald-400 space-y-1 overflow-x-auto max-h-[220px] select-all scrollbar-thin">
                      <div>&lt;?xml version="1.0" encoding="UTF-8"?&gt;</div>
                      <div>&lt;urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"&gt;</div>
                      <div className="pl-4 text-slate-500">&lt;!-- Target Domain: smartpeindia.app --&gt;</div>
                      <div className="pl-4">&lt;url&gt;</div>
                      <div className="pl-8">&lt;loc&gt;{seoConfig.canonicalUrl || 'https://smartpeindia.app/'}&lt;/loc&gt;</div>
                      <div className="pl-8">&lt;priority&gt;1.0&lt;/priority&gt;</div>
                      <div className="pl-4">&lt;/url&gt;</div>
                      {['cbse-pe-lesson-planner', 'khelo-india-fitness-test-calculator', 'cbse-class-12-pe-practical', 'cbse-pe-record-file', 'school-tournament-fixture-generator', 'coaching-academy', 'compliance', 'principal-dashboard', 'pricing', 'contact', 'about'].map(rKey => (
                        <React.Fragment key={rKey}>
                          <div className="pl-4">&lt;url&gt;</div>
                          <div className="pl-8">&lt;loc&gt;{(seoConfig.canonicalUrl || 'https://smartpeindia.app/').replace(/\/$/, '')}/{rKey}&lt;/loc&gt;</div>
                          <div className="pl-8">&lt;priority&gt;0.8&lt;/priority&gt;</div>
                          <div className="pl-4">&lt;/url&gt;</div>
                        </React.Fragment>
                      ))}
                      <div>&lt;/urlset&gt;</div>
                    </div>
                  </div>
                )}

                {/* ROBOTS.TXT PREVIEW */}
                {seoPreviewMode === 'robots' && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">robots.txt Directives</span>
                      <button
                        type="button"
                        onClick={() => {
                          const txt = `User-agent: *\n${seoConfig.allowCrawling ? 'Allow: /' : 'Disallow: /'}\nSitemap: ${(seoConfig.canonicalUrl || 'https://smartpeindia.app/').replace(/\/$/, '')}/sitemap.xml`;
                          safeCopyToClipboard(txt, "robots.txt copied to clipboard!");
                          setCopiedText('robots');
                          setTimeout(() => isMountedRef.current && setCopiedText(null), 2000);
                        }}
                        className="text-[10px] font-black text-[#0D2B52] uppercase tracking-wider flex items-center gap-1 hover:underline"
                      >
                        {copiedText === 'robots' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                        <span>{copiedText === 'robots' ? 'Copied!' : 'Copy Text'}</span>
                      </button>
                    </div>

                    <div className="bg-slate-900 border-2 border-slate-950 p-4 rounded-2xl font-mono text-[10px] text-emerald-400 space-y-1.5 select-all">
                      <div>User-agent: *</div>
                      <div className={seoConfig.allowCrawling ? 'text-emerald-400' : 'text-rose-400'}>
                        {seoConfig.allowCrawling ? 'Allow: /' : 'Disallow: /'}
                      </div>
                      <div className="text-slate-400 pt-1">
                        Sitemap: {(seoConfig.canonicalUrl || 'https://smartpeindia.app/').replace(/\/$/, '')}/sitemap.xml
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isSuperAdmin && activeAdminTab === 'directory' && (() => {
        const institutionRows = [
          ...allSchools.map((s) => ({
            id: s.id,
            name: s.name || 'Registered School',
            workspaceType: 'school' as const,
            sport: undefined,
            createdAt: s.createdAt,
            raw: s
          })),
          ...academicPrograms.map((p) => ({
            id: p.id,
            name: p.programName || 'Sports Academy',
            workspaceType: 'academy' as const,
            sport: p.sport,
            createdAt: p.createdAt,
            raw: p
          }))
        ].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

        const filteredInstitutions = institutionRows.filter((row) => {
          if (directoryTypeFilter !== 'all' && row.workspaceType !== directoryTypeFilter) return false;
          if (!directorySearchQuery.trim()) return true;
          const q = directorySearchQuery.toLowerCase();
          return (row.name || '').toLowerCase().includes(q) || (row.sport || '').toLowerCase().includes(q);
        });

        const totalRegisteredStudents = institutionRows.reduce((sum, row) => {
          const stat = institutionStatsMap[row.id];
          return sum + (stat ? stat.studentCount : 0);
        }, 0);

        return (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Header Banner & Stats */}
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border-2 border-slate-900 p-8 rounded-[2.5rem] text-white shadow-[6px_6px_0px_0px_rgba(15,23,42,1)] relative overflow-hidden">
              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex px-3 py-1 border border-emerald-400/40 bg-emerald-950/80 text-emerald-300 rounded-lg text-[9px] font-black uppercase tracking-widest mb-2">
                      Zero-PII Institution Registry
                    </span>
                    <h3 className="text-3xl font-black uppercase tracking-tighter">
                      Registered Schools &amp; Sports Academies
                    </h3>
                    <p className="text-slate-400 text-xs max-w-2xl mt-1">
                      Displays only which schools and sports academies are registering and their numeric student registration counts. All student, teacher, coach, and fitness details are strictly private to each school.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={async () => {
                        setLoadingDirectory(true);
                        try {
                          const [schoolsList, progsList, statsSnap] = await Promise.all([
                            fitnessService.getAllSchools(),
                            fitnessService.getAllAcademicPrograms(),
                            getDocs(collection(db, 'school_registration_stats')).catch(() => null)
                          ]);
                          setAllSchools(schoolsList.map(s => ({ id: s.id, name: s.name, createdAt: s.createdAt })));
                          setAcademicPrograms(progsList.map((p: any) => ({
                            id: p.id,
                            programName: p.programName,
                            sport: p.sport,
                            createdAt: p.createdAt
                          })));
                          const nextStats: Record<string, { studentCount: number; updatedAt?: string }> = {};
                          if (statsSnap) {
                            statsSnap.docs.forEach(d => {
                              const sData = d.data() as any;
                              nextStats[d.id] = {
                                studentCount: Number(sData.studentCount || 0),
                                updatedAt: sData.updatedAt
                              };
                            });
                          }
                          setInstitutionStatsMap(nextStats);
                          toast.success("Institution registration counts refreshed!");
                        } catch {
                          toast.error("Failed to refresh institution registry.");
                        } finally {
                          setLoadingDirectory(false);
                        }
                      }}
                      disabled={loadingDirectory}
                      className="px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw size={14} className={loadingDirectory ? 'animate-spin' : ''} />
                      <span>Refresh</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const headers = ['Institution Name', 'Type', 'Students Registered', 'Registered Date'];
                        const rows = institutionRows.map(row => {
                          const stat = institutionStatsMap[row.id];
                          return [
                            row.name,
                            row.workspaceType === 'academy' ? 'Sports Academy' : 'School',
                            stat ? stat.studentCount : 'Pending next school sync',
                            row.createdAt ? new Date(row.createdAt).toLocaleDateString() : ''
                          ];
                        });
                        downloadCsvFile(`smartpe_registered_institutions_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
                        toast.success("Institution registry CSV exported (zero PII).");
                      }}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Download size={14} />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {/* Metric Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Schools Registered</span>
                      <Building size={16} className="text-indigo-400" />
                    </div>
                    <div className="text-2xl font-black text-white mt-1">{allSchools.length}</div>
                    <span className="text-[10px] text-indigo-400 font-bold">School Workspaces</span>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Sports Academies</span>
                      <Trophy size={16} className="text-amber-400" />
                    </div>
                    <div className="text-2xl font-black text-white mt-1">{academicPrograms.length}</div>
                    <span className="text-[10px] text-amber-400 font-bold">Academy Programs</span>
                  </div>

                  <div className="bg-white/5 border border-white/10 p-4 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Students Registered</span>
                      <Users size={16} className="text-emerald-400" />
                    </div>
                    <div className="text-2xl font-black text-emerald-300 mt-1">{totalRegisteredStudents}</div>
                    <span className="text-[10px] text-emerald-400 font-bold">Synced Count Across Institutions</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Filter & Table */}
            <div className="bg-white border-2 border-slate-900 p-6 rounded-[2rem] shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search registered school or academy name..."
                    value={directorySearchQuery}
                    onChange={(e) => setDirectorySearchQuery(e.target.value)}
                    className="w-full pl-12 pr-8 py-3 bg-slate-50 border-2 border-slate-200 focus:border-indigo-600 rounded-xl font-bold text-sm outline-none transition-all"
                  />
                  {directorySearchQuery && (
                    <button
                      type="button"
                      onClick={() => setDirectorySearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'all', label: `All (${institutionRows.length})` },
                    { key: 'school', label: `Schools (${allSchools.length})` },
                    { key: 'academy', label: `Sports Academies (${academicPrograms.length})` }
                  ].map(filter => (
                    <button
                      key={filter.key}
                      type="button"
                      onClick={() => setDirectoryTypeFilter(filter.key as any)}
                      className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                        directoryTypeFilter === filter.key
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {filter.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredInstitutions.length === 0 ? (
                <div className="p-12 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 font-bold text-sm">
                  No registered schools or academies match this filter.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-2xl border-2 border-slate-900">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white text-[10px] font-black uppercase tracking-widest border-b-2 border-slate-900">
                        <th className="p-4">School / Academy Name</th>
                        <th className="p-4">Type</th>
                        <th className="p-4">Students Registered</th>
                        <th className="p-4">Registered Date</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-xs font-bold text-slate-700 bg-white">
                      {filteredInstitutions.map((row) => {
                        const stat = institutionStatsMap[row.id];
                        return (
                          <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-4 font-black text-slate-900 text-sm">
                              {row.name}
                            </td>
                            <td className="p-4">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                                row.workspaceType === 'academy'
                                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                                  : 'bg-indigo-50 border-indigo-300 text-indigo-800'
                              }`}>
                                {row.workspaceType === 'academy' ? <Trophy size={10} /> : <School size={10} />}
                                <span>{row.workspaceType === 'academy' ? 'Sports Academy' : 'School'}</span>
                              </span>
                            </td>
                            <td className="p-4">
                              {stat ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-black">
                                  {stat.studentCount} {stat.studentCount === 1 ? 'Student' : 'Students'}
                                </span>
                              ) : (
                                <span className="text-[11px] font-semibold text-slate-400">
                                  Pending next school sync
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-slate-500 text-[11px]">
                              {row.createdAt ? new Date(row.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                            </td>
                            <td className="p-4 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  row.workspaceType === 'academy'
                                    ? handleSuperAdminDeleteAcademy(row.raw)
                                    : handleSuperAdminDeleteSchool(row.raw)
                                }
                                disabled={deletingTargetId === row.id}
                                title={`Delete ${row.name}`}
                                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 rounded-lg text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-40"
                              >
                                {deletingTargetId === row.id ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                                <span>Delete</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {activeAdminTab === 'privacy' && (
        <DataPrivacyTab
          schoolId={currentSchool?.id || userProfile?.schoolId || (auth.currentUser?.uid ? `personal_${auth.currentUser.uid}` : 'default')}
          schoolName={currentSchool?.name || schoolNameInput || userProfile?.schoolName || 'Partner Educational Institution'}
          isAdmin={accessLevel === 'school_admin' || isSuperAdmin}
        />
      )}

      {/* Add Member Modal */}
      {isAdding && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[2.5rem] border-4 border-slate-900 p-10 max-w-xl w-full shadow-2xl"
          >
            <h3 className="text-3xl font-black text-slate-900 uppercase tracking-tighter mb-8">Grant School Access</h3>
            <form onSubmit={handleAddMember} className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      required
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-indigo-600 transition-all"
                      value={newMember.displayName}
                      onChange={e => setNewMember({...newMember, displayName: e.target.value})}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="email" 
                      required
                      className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-indigo-600 transition-all"
                      value={newMember.email}
                      onChange={e => setNewMember({...newMember, email: e.target.value})}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">Access Level &amp; Role</label>
                  <select 
                    className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-indigo-600 transition-all"
                    value={newMember.role}
                    onChange={e => setNewMember({...newMember, role: e.target.value as 'teacher' | 'admin'})}
                  >
                    <option value="teacher">Level 1 · PE Teacher (Assessments, Students, Lesson Plans)</option>
                    <option value="admin">Level 2 · School Admin / HoD (Branding, Staff Roles, Timetable Import, Privacy)</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 text-red-600 rounded-2xl text-xs font-bold flex items-start gap-2">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center gap-4 pt-4">
                <button 
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="flex-1 py-4 border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 transition-all"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-4 bg-indigo-600 text-white border-2 border-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : 'Grant Access'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
      {/* Live Camera Viewport Modal */}
      {isCameraOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border-2 border-slate-900 rounded-[2.5rem] p-6 max-w-lg w-full shadow-2xl space-y-4 relative animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center border-b-2 border-slate-900 pb-3">
              <div className="flex items-center gap-2">
                <Camera className="text-indigo-600" size={20} />
                <h3 className="font-black text-sm uppercase tracking-wider text-slate-900">
                  Camera Logo Capture
                </h3>
              </div>
              <button
                onClick={stopCamera}
                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
                title="Close Camera"
              >
                <X size={18} />
              </button>
            </div>

            {cameraError ? (
              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl space-y-3 text-center">
                <p className="text-xs font-bold text-red-700">{cameraError}</p>
                <button
                  onClick={() => startCamera('environment')}
                  className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-black uppercase tracking-wider hover:bg-red-700 cursor-pointer"
                >
                  Retry Camera Access
                </button>
              </div>
            ) : capturedPhoto ? (
              <div className="space-y-4">
                <div className="relative rounded-2xl overflow-hidden border-2 border-slate-900 bg-slate-900 flex items-center justify-center p-2">
                  <img src={capturedPhoto} alt="Captured School Logo" className="max-h-64 object-contain rounded-xl bg-white" />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCapturedPhoto(null)}
                    className="flex-1 py-3 bg-slate-200 text-slate-800 rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-slate-300 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={14} />
                    <span>Retake Photo</span>
                  </button>
                  <button
                    onClick={applyCapturedPhoto}
                    className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-indigo-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check size={14} />
                    <span>Use as School Logo</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative rounded-2xl overflow-hidden border-2 border-slate-900 bg-black aspect-video flex items-center justify-center">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 right-3">
                    <button
                      type="button"
                      onClick={() => {
                        const newMode = facingMode === 'environment' ? 'user' : 'environment';
                        setFacingMode(newMode);
                        startCamera(newMode);
                      }}
                      className="p-2 bg-black/60 hover:bg-black/80 text-white rounded-xl backdrop-blur-sm border border-white/20 transition-all flex items-center gap-1 text-[10px] font-black uppercase cursor-pointer"
                      title="Switch Camera"
                    >
                      <RefreshCw size={12} />
                      <span>Switch Camera</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="flex-1 py-3 bg-slate-200 text-slate-800 rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-slate-300 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-wider hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Camera size={16} />
                    <span>Snap Photo</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SchoolAdmin;
