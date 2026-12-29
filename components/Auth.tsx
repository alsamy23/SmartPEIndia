
import React, { useState } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  updateProfile,
  signInWithPopup,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  sendEmailVerification
} from 'firebase/auth';
import { collection, query, where, getDocs, deleteDoc, doc, setDoc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { motion } from 'motion/react';
import { Mail, Lock, User, School, Trophy, ArrowRight, Loader2, ArrowLeft, KeyRound, CheckCircle, ShieldCheck, CheckSquare, Square } from 'lucide-react';
import Logo from './Logo';
import { trackEvent } from '../services/analytics.ts';
import { toast } from '../services/toast.ts';
import { sendAutomatedWelcomeEmail } from '../services/emailService.ts';
import { academicCoachingCloudService, AcademicCoachingProgram } from '../services/academicCoachingCloudService.ts';
import { PrivacyNoticeModal } from './privacy/PrivacyNoticeModal.tsx';
import { userActivityService } from '../services/userActivityService.ts';
import { reportAuthFailure } from '../services/telemetryService.ts';
import { fitnessService } from '../services/fitnessService.ts';
import { offlineCacheService } from '../services/offlineCacheService.ts';
import { isBrandSuperAdmin } from '../types.ts';

interface AuthProps {
  onBack?: () => void;
}

export type WorkspaceType = 'school' | 'academy';

const Auth: React.FC<AuthProps> = ({ onBack }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [workspaceType, setWorkspaceType] = useState<WorkspaceType>('school');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [academyName, setAcademyName] = useState('');
  const [academySport, setAcademySport] = useState('football');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agreedToPrivacy, setAgreedToPrivacy] = useState(false);
  const [sharedDevice, setSharedDevice] = useState<boolean>(() => offlineCacheService.getIdleTimeoutMinutes() === 15);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [privacyModalTab, setPrivacyModalTab] = useState<'privacy' | 'terms'>('privacy');

  const applyIdleTimeoutPreference = () => {
    const current = offlineCacheService.getIdleTimeoutMinutes();
    if (sharedDevice) {
      offlineCacheService.setIdleTimeoutMinutes(15);
    } else if (current === 15) {
      offlineCacheService.setIdleTimeoutMinutes(30);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetSent(true);
      toast.success('If an account exists for this email, a password reset link has been sent.');
    } catch (err: any) {
      console.error('Password reset error:', err);
      if (err.code === 'auth/user-not-found') {
        // Avoid disclosing whether an email address is registered
        setResetSent(true);
        toast.success('If an account exists for this email, a password reset link has been sent.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else {
        setError('Failed to send password reset email. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!agreedToPrivacy) {
      setError(
        isLogin
          ? 'Please read and accept the Terms & Conditions and Privacy Notice before logging in.'
          : 'Please accept the Terms & Conditions and Privacy Notice before creating an account.'
      );
      return;
    }

    setLoading(true);
    setError(null);
    userActivityService.markInteractiveAuthInProgress();
    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const user = userCredential.user;

      // Check if user already has a profile
      const userDocRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userDocRef);
      
      if (!userSnap.exists()) {
        const nowIso = new Date().toISOString();
        const cleanEmail = (user.email || '').trim().toLowerCase();
        const cleanName = user.displayName?.trim() || cleanEmail.split('@')[0] || 'Coach';
        const isSuperAdminAccount = Boolean(user.emailVerified && isBrandSuperAdmin(cleanEmail));
        let resolvedOrgName = '';
        let resolvedRole = 'admin';

        if (isSuperAdminAccount) {
          resolvedOrgName = 'SmartPE Platform Oversight';
          resolvedRole = 'super_admin';
          localStorage.setItem('smartpe_active_workspace', 'school');
          await userActivityService.recordUserLogin(user, {
            workspaceType: 'school',
            orgName: resolvedOrgName,
            role: resolvedRole,
            privacyAcceptedAt: nowIso,
            privacyVersion: '2026-11'
          });
          trackEvent('sign_up', { method: 'google', workspace: 'school' });
          trackEvent('login_success', { method: 'google', workspace: 'school', user_role: resolvedRole });
          return;
        }

        if (workspaceType === 'academy') {
          // Check if coach was invited to an existing academy
          const qAcad = query(collection(db, 'academic_programs'), where('coachEmails', 'array-contains', cleanEmail));
          const snapAcad = await getDocs(qAcad);
          
          let programId = '';
          let progName = '';

          if (!snapAcad.empty) {
            const progDoc = snapAcad.docs[0];
            const progData = progDoc.data() as AcademicCoachingProgram;
            programId = progDoc.id;
            progName = progData.programName;

            if (progData.headCoachId === user.uid && !progData.coachUids?.includes(user.uid)) {
              try {
                await updateDoc(progDoc.ref, {
                  coachUids: arrayUnion(user.uid),
                  coachNames: arrayUnion(cleanName)
                });
                progData.coachUids = [...(progData.coachUids || []), user.uid];
                progData.coachNames = [...(progData.coachNames || []), cleanName];
              } catch (e) {}
            }
            progData.isHeadCoach = progData.headCoachId === user.uid;
            academicCoachingCloudService.setLocalProgram(progData);
          } else {
            progName = academyName.trim() || `${cleanName}'s Sports Academy`;
            const program = await academicCoachingCloudService.registerAcademicProgram({
              programName: progName,
              programType: 'after_school_academy',
              sport: academySport,
              coachName: cleanName,
              adminEmail: cleanEmail
            });
            programId = program.id;
          }

          resolvedOrgName = progName;
          await setDoc(userDocRef, {
            uid: user.uid,
            email: cleanEmail,
            displayName: cleanName,
            workspaceType: 'academy',
            activeWorkspace: 'academy',
            academyId: programId,
            academyName: progName,
            role: 'admin',
            createdAt: nowIso,
            registrationDate: nowIso,
            privacyAcceptedAt: nowIso,
            privacyVersion: '2026-11',
            nurtureStep1SentAt: nowIso
          });

          localStorage.setItem('smartpe_active_workspace', 'academy');
        } else {
          // Initialize School Workspace
          // Check for pending invited memberships (only when email is verified, matching Firestore rules)
          let matchedMemberDocs: any[] = [];
          if (user.emailVerified) {
            try {
              const membersRef = collection(db, 'schoolMembers');
              let querySnapshot = await getDocs(query(membersRef, where('email', '==', cleanEmail)));
              if (querySnapshot.empty && user.email && user.email !== cleanEmail) {
                querySnapshot = await getDocs(query(membersRef, where('email', '==', user.email)));
              }
              matchedMemberDocs = querySnapshot.docs;
            } catch (inviteErr) {
              console.warn('Could not look up pending school invite:', inviteErr);
            }
          }
          
          let schoolId = '';
          let role = 'admin';
          let customSchoolName = '';
          let customSchoolLogo = '';

          let pendingRefToDelete: any = null;
          let claimedInviteDocId: string | undefined;

          if (matchedMemberDocs.length > 0) {
            const pendingMemberDoc = matchedMemberDocs.find(d => d.id.startsWith('pending_')) || matchedMemberDocs[0];
            const data = pendingMemberDoc.data();
            schoolId = data.schoolId;
            role = data.role || 'teacher';
            customSchoolName = data.schoolName || '';
            customSchoolLogo = data.schoolLogo || '';
            if (pendingMemberDoc.id.startsWith('pending_')) {
              claimedInviteDocId = pendingMemberDoc.id;
              pendingRefToDelete = pendingMemberDoc.ref;
            }
          } else {
            schoolId = `school_${user.uid}`;
            const initialSchoolName = schoolName.trim() || `${cleanName}'s Partner School`;
            await setDoc(doc(db, 'schools', schoolId), {
              id: schoolId,
              name: initialSchoolName,
              adminId: user.uid,
              createdAt: nowIso
            });
          }

          const finalSchoolName = customSchoolName || schoolName.trim() || `${cleanName}'s Partner School`;
          resolvedOrgName = finalSchoolName;
          resolvedRole = role;
          
          await setDoc(userDocRef, {
            uid: user.uid,
            email: cleanEmail,
            displayName: cleanName,
            workspaceType: 'school',
            activeWorkspace: 'school',
            schoolName: finalSchoolName,
            schoolLogo: customSchoolLogo,
            schoolId,
            role,
            createdAt: nowIso,
            registrationDate: nowIso,
            privacyAcceptedAt: nowIso,
            privacyVersion: '2026-11',
            nurtureStep1SentAt: nowIso
          });

          await setDoc(doc(db, 'schoolMembers', user.uid), {
            uid: user.uid,
            schoolId: schoolId,
            role,
            displayName: cleanName,
            email: cleanEmail,
            schoolName: finalSchoolName,
            schoolLogo: customSchoolLogo,
            ...(claimedInviteDocId ? { inviteDocId: claimedInviteDocId } : {})
          });

          if (pendingRefToDelete) {
            try {
              await deleteDoc(pendingRefToDelete);
            } catch (e) {
              console.warn("Could not delete pending doc:", e);
            }
          }

          localStorage.setItem('smartpe_active_workspace', 'school');
        }

        await userActivityService.recordUserLogin(user, {
          workspaceType: workspaceType,
          orgName: resolvedOrgName || (workspaceType === 'academy' ? academyName : schoolName),
          role: resolvedRole
        });

        applyIdleTimeoutPreference();
        sessionStorage.setItem('smartpe_show_onboarding', 'true');
        trackEvent('sign_up', { method: 'google', workspace: workspaceType });
        trackEvent('login_success', { method: 'google', workspace: workspaceType, user_role: resolvedRole });

        if (cleanEmail) {
          sendAutomatedWelcomeEmail(cleanEmail, cleanName, resolvedOrgName || (workspaceType === 'academy' ? academyName : schoolName))
            .catch(e => console.warn('Google signup welcome email note:', e));
        }
      } else {
        const uData = userSnap.data();
        const activeWs = uData.activeWorkspace || (uData.academyId && !uData.schoolId ? 'academy' : 'school');
        localStorage.setItem('smartpe_active_workspace', activeWs);
        const cleanGoogleEmail = (user.email || '').trim().toLowerCase();
        const isSuperAdminAccount = Boolean(user.emailVerified && isBrandSuperAdmin(cleanGoogleEmail));

        let resolvedOrgName = uData.schoolName || uData.academyName;
        let resolvedRole = uData.role;

        if (!isSuperAdminAccount && user.emailVerified && activeWs === 'school') {
          const claimedMember = await fitnessService.getSchoolMember(user.uid).catch(() => null);
          if (claimedMember && claimedMember.schoolId && !claimedMember.schoolId.startsWith('personal_')) {
            resolvedOrgName = claimedMember.schoolName || resolvedOrgName;
            resolvedRole = claimedMember.role || resolvedRole;
          }
        }

        // Pre-fetch program if academy
        if (activeWs === 'academy' || uData.academyId) {
          academicCoachingCloudService.getOrFetchProgramForCurrentUser().catch(() => {});
        }

        // Record existing user login event for Super Admin tracking and record latest Terms acceptance
        await userActivityService.recordUserLogin(user, {
          workspaceType: activeWs,
          orgName: isSuperAdminAccount ? 'SmartPE Platform Oversight' : resolvedOrgName,
          role: isSuperAdminAccount ? 'super_admin' : resolvedRole,
          privacyAcceptedAt: new Date().toISOString(),
          privacyVersion: '2026-11'
        });
        applyIdleTimeoutPreference();
        trackEvent('login', { method: 'google', workspace: activeWs });
        trackEvent('login_success', {
          method: 'google',
          workspace: activeWs,
          user_role: isSuperAdminAccount ? 'super_admin' : resolvedRole
        });
      }
    } catch (err: any) {
      if (
        err?.code === 'auth/popup-closed-by-user' ||
        err?.code === 'auth/cancelled-popup-request' ||
        err?.message?.includes('popup-closed-by-user') ||
        err?.message?.includes('cancelled-popup-request')
      ) {
        // User closed the popup - silently clean up state
        console.info('Google Sign-In popup closed by user.');
        return;
      }
      console.error('Google Auth Error:', err);
      setError(err.message || 'Google Sign-In failed. Please try again.');
    } finally {
      userActivityService.clearInteractiveAuthInProgress();
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!agreedToPrivacy) {
      setError(
        isLogin
          ? 'Please read and accept the Terms & Conditions and Privacy Notice before logging in.'
          : 'Please accept the Terms & Conditions and Privacy Notice to proceed with registration.'
      );
      return;
    }

    if (!isLogin && password.length < 8) {
      setError('Password must be at least 8 characters. For stronger security, use a 10–12+ character passphrase.');
      return;
    }

    setLoading(true);
    setError(null);
    userActivityService.markInteractiveAuthInProgress();
    const cleanInputEmail = email.trim().toLowerCase();

    try {
      if (isLogin) {
        const userCredential = await signInWithEmailAndPassword(auth, cleanInputEmail, password);
        const user = userCredential.user;
        const isSuperAdminAccount = Boolean(user.emailVerified && isBrandSuperAdmin(cleanInputEmail));

        // Determine active workspace from user document
        const userDocRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userDocRef);
        let activeWs: WorkspaceType = 'school';
        let orgName = '';
        let userRole = isSuperAdminAccount ? 'super_admin' : 'admin';

        if (userSnap.exists()) {
          const uData = userSnap.data();
          activeWs = (uData.activeWorkspace || (uData.academyId && !uData.schoolId ? 'academy' : 'school')) as WorkspaceType;
          orgName = uData.schoolName || uData.academyName || '';
          userRole = isSuperAdminAccount ? 'super_admin' : (uData.role || 'teacher');
          localStorage.setItem('smartpe_active_workspace', activeWs);
        }

        // Auto-claim pending school invite upon verified email login
        if (!isSuperAdminAccount && user.emailVerified && activeWs === 'school') {
          const claimedMember = await fitnessService.getSchoolMember(user.uid).catch(() => null);
          if (claimedMember && claimedMember.schoolId && !claimedMember.schoolId.startsWith('personal_')) {
            orgName = claimedMember.schoolName || orgName;
            userRole = claimedMember.role || userRole;
          }
        }

        // Record user login event and latest Terms/Privacy acceptance (also backfills missing profile)
        await userActivityService.recordUserLogin(user, {
          workspaceType: activeWs,
          orgName: isSuperAdminAccount ? 'SmartPE Platform Oversight' : orgName,
          role: userRole,
          privacyAcceptedAt: new Date().toISOString(),
          privacyVersion: '2026-11'
        });
        applyIdleTimeoutPreference();
        trackEvent('login', { method: 'email', workspace: activeWs });
        trackEvent('login_success', { method: 'email', workspace: activeWs, user_role: userRole });
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, cleanInputEmail, password);
        const user = userCredential.user;

        await updateProfile(user, { displayName });
        if (!user.emailVerified) {
          sendEmailVerification(user).catch(() => {});
        }
        const nowIso = new Date().toISOString();

        if (workspaceType === 'academy') {
          // --- ACADEMY WORKSPACE REGISTRATION ---
          const finalAcademyName = academyName.trim() || (displayName ? `${displayName}'s Sports Academy` : 'Sports Coaching Academy');
          
          const program = await academicCoachingCloudService.registerAcademicProgram({
            programName: finalAcademyName,
            programType: 'after_school_academy',
            sport: academySport,
            coachName: displayName || 'Head Coach',
            adminEmail: cleanInputEmail
          });

          // Save user record
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: cleanInputEmail,
            displayName: displayName.trim() || cleanInputEmail.split('@')[0],
            workspaceType: 'academy',
            activeWorkspace: 'academy',
            academyId: program.id,
            academyName: finalAcademyName,
            role: 'admin',
            createdAt: nowIso,
            registrationDate: nowIso,
            privacyAcceptedAt: nowIso,
            privacyVersion: '2026-11',
            lastLoginAt: nowIso,
            lastActiveAt: nowIso,
            nurtureStep1SentAt: nowIso
          });

          localStorage.setItem('smartpe_active_workspace', 'academy');

          // Record new registration login activity
          await userActivityService.recordUserLogin(user, {
            workspaceType: 'academy',
            orgName: finalAcademyName,
            role: 'admin'
          });

          applyIdleTimeoutPreference();
          sessionStorage.setItem('smartpe_show_onboarding', 'true');
          trackEvent('sign_up', { method: 'email', workspace: 'academy' });
          trackEvent('login_success', { method: 'email', workspace: 'academy', user_role: 'admin' });

          if (cleanInputEmail) {
            sendAutomatedWelcomeEmail(cleanInputEmail, displayName || 'Head Coach', finalAcademyName)
              .catch(e => console.warn('Academy welcome email trigger note:', e));
          }
        } else {
          // --- SCHOOL WORKSPACE REGISTRATION ---
          // Firestore rules restrict email-based schoolMembers lookups to verified emails;
          // unverified signups receive a verification email and auto-claim pending invites after verifying & signing in.
          let matchedMemberDocs: any[] = [];
          if (user.emailVerified) {
            try {
              const membersRef = collection(db, 'schoolMembers');
              let querySnapshot = await getDocs(query(membersRef, where('email', '==', cleanInputEmail)));
              if (querySnapshot.empty && email.trim() !== cleanInputEmail) {
                querySnapshot = await getDocs(query(membersRef, where('email', '==', email.trim())));
              }
              matchedMemberDocs = querySnapshot.docs;
            } catch (inviteErr) {
              console.warn('Could not look up pending school invite:', inviteErr);
            }
          }
          
          let schoolId = '';
          let role = 'admin';
          let customSchoolName = '';
          let customSchoolLogo = '';

          let pendingRefToDelete: any = null;
          let claimedInviteDocId: string | undefined;

          if (matchedMemberDocs.length > 0) {
            // Claim existing pending membership
            const pendingMemberDoc = matchedMemberDocs.find(d => d.id.startsWith('pending_')) || matchedMemberDocs[0];
            const data = pendingMemberDoc.data();
            schoolId = data.schoolId;
            role = data.role || 'teacher';
            customSchoolName = data.schoolName || '';
            customSchoolLogo = data.schoolLogo || '';
            
            if (pendingMemberDoc.id.startsWith('pending_')) {
              claimedInviteDocId = pendingMemberDoc.id;
              pendingRefToDelete = pendingMemberDoc.ref;
            }
          } else {
            // Create new school
            schoolId = `school_${user.uid}`;
            const initialSchoolName = schoolName.trim() || (displayName ? `${displayName}'s School` : 'SmartPE Member School');
            
            await setDoc(doc(db, 'schools', schoolId), {
              id: schoolId,
              name: initialSchoolName,
              adminId: user.uid,
              createdAt: nowIso
            });
          }
          
          const finalSchoolName = customSchoolName || schoolName.trim() || (displayName ? `${displayName}'s School` : 'SmartPE Member School');
          const needsEmailVerificationToClaimInvite = Boolean(claimedInviteDocId && !user.emailVerified);

          // Create user document in Firestore
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            email: cleanInputEmail,
            displayName: displayName.trim() || cleanInputEmail.split('@')[0],
            workspaceType: 'school',
            activeWorkspace: 'school',
            schoolName: finalSchoolName,
            schoolLogo: customSchoolLogo,
            schoolId,
            role,
            ...(needsEmailVerificationToClaimInvite && claimedInviteDocId ? { pendingInviteDocId: claimedInviteDocId } : {}),
            createdAt: nowIso,
            registrationDate: nowIso,
            privacyAcceptedAt: nowIso,
            privacyVersion: '2026-11',
            nurtureStep1SentAt: nowIso
          });

          if (needsEmailVerificationToClaimInvite) {
            // Firestore rules require verified email to claim pending school invites: keep pending invite intact until login after verification
            toast.success(`Account created! Verify the link sent to ${cleanInputEmail} and sign in to activate access to ${finalSchoolName}.`);
          } else {
            // Add as proper school member
            await setDoc(doc(db, 'schoolMembers', user.uid), {
              uid: user.uid,
              schoolId: schoolId,
              role,
              displayName: displayName.trim() || cleanInputEmail.split('@')[0],
              email: cleanInputEmail,
              schoolName: finalSchoolName,
              schoolLogo: customSchoolLogo,
              ...(claimedInviteDocId ? { inviteDocId: claimedInviteDocId } : {})
            });

            if (pendingRefToDelete) {
              try {
                await deleteDoc(pendingRefToDelete);
              } catch (e) {
                console.warn("Could not delete pending doc:", e);
              }
            }
          }

          localStorage.setItem('smartpe_active_workspace', 'school');

          // Record new school registration login activity
          await userActivityService.recordUserLogin(user, {
            workspaceType: 'school',
            orgName: finalSchoolName,
            role
          });

          applyIdleTimeoutPreference();
          sessionStorage.setItem('smartpe_show_onboarding', 'true');
          trackEvent('sign_up', { method: 'email', workspace: 'school' });
          trackEvent('login_success', { method: 'email', workspace: 'school', user_role: role });

          // Corporate Automated Welcome Email Dispatch
          if (cleanInputEmail) {
            sendAutomatedWelcomeEmail(cleanInputEmail, displayName || 'Physical Education Educator', finalSchoolName)
              .then(res => {
                if (res.success) {
                  console.log('Automated welcome email dispatched:', res);
                }
              })
              .catch(e => console.warn('Welcome email trigger note:', e));
          }
        }
      }
    } catch (err: any) {
      console.error('Auth Error:', err);
      let userFriendlyMessage = 'An unexpected error occurred. Please try again.';
      
      if (err.code === 'auth/email-already-in-use') {
        userFriendlyMessage = 'This email is already registered. Please log in instead or use a different email.';
        setIsLogin(true);
      } else if (err.code === 'auth/operation-not-allowed') {
        userFriendlyMessage = 'Email/Password registration is not enabled for this project. Please contact the administrator or enable it in the Firebase Console.';
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        userFriendlyMessage = 'Invalid email or password. Please check your credentials.';
      } else if (err.code === 'auth/invalid-email') {
        userFriendlyMessage = 'Please enter a valid email address.';
      } else if (err.code === 'auth/weak-password') {
        userFriendlyMessage = 'Password must be at least 8 characters. For stronger security, use a 10–12+ character passphrase.';
      } else if (err.message) {
        userFriendlyMessage = err.message;
      }
      
      setError(userFriendlyMessage);

      // Report to telemetry so the admin receives email & WhatsApp intimation
      reportAuthFailure(err, isLogin ? 'User Sign-In' : 'User Sign-Up', {
        email: email.trim(),
        workspaceType,
        friendlyMessage: userFriendlyMessage
      }).catch(() => {});
    } finally {
      userActivityService.clearInteractiveAuthInProgress();
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-[2rem] sm:rounded-[2.5rem] border-2 sm:border-4 border-[#0D2B52] p-6 md:p-10 shadow-2xl relative my-auto"
      >
        {onBack && (
          <button 
            onClick={onBack}
            className="absolute left-4 top-4 sm:left-6 sm:top-6 p-2 bg-[#F5F7FA] border border-slate-200 hover:bg-slate-100 rounded-xl text-[#333333]/70 hover:text-[#0D2B52] transition-all flex items-center justify-center"
            style={{ width: '40px', height: '40px' }}
            aria-label="Back"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        <div className="flex flex-col items-center mb-6">
          <Logo variant="color" size="lg" showText={true} showTagline={true} className="mb-3" />
          <h1 className="text-2xl sm:text-3xl font-black text-[#0D2B52] uppercase tracking-tighter text-center">
            {isForgotPassword 
              ? 'Reset Password' 
              : isLogin 
                ? 'Welcome Back' 
                : 'Create Account'}
          </h1>
          <p className="text-slate-500 font-medium text-center text-xs sm:text-sm mt-1">
            {isForgotPassword
              ? 'Enter your email to receive a password reset link'
              : isLogin 
                ? 'Log in to access your School or Academy workspace' 
                : 'Select your workspace type to get started'}
          </p>
        </div>

        {/* --- FORGOT PASSWORD VIEW --- */}
        {isForgotPassword ? (
          <form onSubmit={handlePasswordReset} className="space-y-4">
            {resetSent ? (
              <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-2xl text-center space-y-2">
                <CheckCircle className="mx-auto text-emerald-600" size={32} />
                <p className="text-sm font-black text-emerald-900">Check Your Email</p>
                <p className="text-xs text-emerald-700">If an account exists for <strong>{email}</strong>, we have sent a secure password reset link.</p>
              </div>
            ) : (
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="email" 
                  placeholder="Registered Email Address"
                  required
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-primary transition-all text-sm"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            )}

            {error && (
              <p className="text-red-500 text-xs font-bold px-2">{error}</p>
            )}

            {!resetSent ? (
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-primary text-white border-2 border-slate-900 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-primary-container transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : (
                  <>
                    <span>Send Reset Link</span>
                    <KeyRound size={18} />
                  </>
                )}
              </button>
            ) : null}

            <button 
              type="button"
              onClick={() => {
                setIsForgotPassword(false);
                setResetSent(false);
                setError(null);
              }}
              className="w-full py-2.5 text-slate-600 font-bold text-xs hover:text-slate-950 transition-colors uppercase tracking-wider text-center"
            >
              ← Back to Login
            </button>
          </form>
        ) : (
          /* --- LOGIN / REGISTER VIEW --- */
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* WORKSPACE SELECTION (Only visible on Registration) */}
            {!isLogin && (
              <div className="space-y-2 mb-4">
                <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
                  Select Workspace Type:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWorkspaceType('school')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all text-center ${
                      workspaceType === 'school'
                        ? 'border-blue-600 bg-blue-50/70 text-blue-950 font-black shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-600 font-bold hover:bg-slate-100'
                    }`}
                  >
                    <School size={22} className={workspaceType === 'school' ? 'text-blue-600' : 'text-slate-400'} />
                    <span className="text-xs uppercase tracking-tight leading-tight">School PE</span>
                    <span className="text-[9px] text-slate-500 font-semibold leading-none">PE & Curriculum</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWorkspaceType('academy')}
                    className={`p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1.5 transition-all text-center ${
                      workspaceType === 'academy'
                        ? 'border-amber-500 bg-amber-50/70 text-amber-950 font-black shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-600 font-bold hover:bg-slate-100'
                    }`}
                  >
                    <Trophy size={22} className={workspaceType === 'academy' ? 'text-amber-500' : 'text-slate-400'} />
                    <span className="text-xs uppercase tracking-tight leading-tight">Coaching & Academy</span>
                    <span className="text-[9px] text-slate-500 font-semibold leading-none">Coaching & Players</span>
                  </button>
                </div>
              </div>
            )}

            {!isLogin && (
              <>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder={workspaceType === 'academy' ? 'Coach / Director Name' : 'Educator Full Name'}
                    required
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-primary transition-all text-sm"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>

                {workspaceType === 'school' ? (
                  <div className="relative">
                    <School className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      placeholder="School / Institution Name"
                      required
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-primary transition-all text-sm"
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                    />
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <Trophy className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input 
                        type="text" 
                        placeholder="Sports Academy / Club Name"
                        required
                        className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-amber-500 transition-all text-sm"
                        value={academyName}
                        onChange={(e) => setAcademyName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1">
                        Primary Sport:
                      </label>
                      <select
                        value={academySport}
                        onChange={(e) => setAcademySport(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-amber-500 transition-all text-xs text-slate-800"
                      >
                        <option value="football">⚽ Football (Soccer)</option>
                        <option value="basketball">🏀 Basketball</option>
                        <option value="cricket">🏏 Cricket</option>
                        <option value="athletics">🏃 Track & Field (Athletics)</option>
                        <option value="badminton">🏸 Badminton</option>
                        <option value="tennis">🎾 Tennis</option>
                        <option value="volleyball">🏐 Volleyball</option>
                        <option value="swimming">🏊 Swimming</option>
                        <option value="chess">♟️ Chess</option>
                        <option value="tabletennis">🏓 Table Tennis</option>
                        <option value="kabaddi">🤼 Kabaddi</option>
                        <option value="kho_kho">🏃 Kho Kho</option>
                        <option value="skating">🛼 Roller Skating</option>
                      </select>
                    </div>
                  </>
                )}
              </>
            )}

            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="email" 
                placeholder="Email Address"
                autoComplete="email"
                required
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-primary transition-all text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="password" 
                  placeholder={isLogin ? 'Enter your password' : 'Password (min. 8 chars; 10–12+ recommended)'}
                  minLength={!isLogin ? 8 : undefined}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-transparent rounded-2xl font-bold outline-none focus:border-primary transition-all text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {!isLogin && (() => {
                const len = password.length;
                const hasMixed = /[a-z]/.test(password) && (/[A-Z0-9]/.test(password) || /[^a-zA-Z0-9]/.test(password));
                const wordCount = password.trim().split(/[\s\-_]+/).filter(Boolean).length;
                const isPassphrase = len >= 12 && (wordCount >= 3 || hasMixed);
                const level =
                  len === 0 ? 0 : len < 8 ? 1 : len < 10 ? 2 : isPassphrase ? 4 : 3;
                const label =
                  level === 0
                    ? 'Minimum 8 characters. A 10–12+ character passphrase is recommended.'
                    : level === 1
                      ? `Too short (${len}/8 min) — add at least ${8 - len} more character${8 - len === 1 ? '' : 's'}.`
                      : level === 2
                        ? 'Acceptable — add a few more characters (10–12+) for stronger protection.'
                        : level === 3
                          ? 'Good strength — a 3+ word passphrase makes it even stronger.'
                          : 'Strong passphrase.';
                const barColor =
                  level <= 1 ? 'bg-rose-500' : level === 2 ? 'bg-amber-500' : level === 3 ? 'bg-sky-500' : 'bg-emerald-600';
                const textColor =
                  level === 0 ? 'text-slate-500' : level === 1 ? 'text-rose-600' : level === 2 ? 'text-amber-700' : level === 3 ? 'text-sky-700' : 'text-emerald-700';
                return (
                  <div className="px-1 space-y-1">
                    {len > 0 && (
                      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`h-1 rounded-full transition-colors ${step <= level ? barColor : 'bg-slate-200'}`}
                          />
                        ))}
                      </div>
                    )}
                    <p className={`text-[11px] font-semibold leading-snug ${textColor}`}>{label}</p>
                  </div>
                );
              })()}
            </div>

            {isLogin && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setIsForgotPassword(true);
                    setError(null);
                  }}
                  className="text-xs text-primary font-bold hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            {isLogin && (
              <div className="p-4 bg-emerald-50/80 border-2 border-emerald-300 rounded-2xl text-[11px] text-emerald-950 leading-relaxed space-y-2 shadow-sm">
                <div className="font-black uppercase tracking-wider text-emerald-900 flex items-center justify-between gap-1 text-xs">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck size={16} className="text-emerald-700 shrink-0" />
                    <span>Physical Education Privacy & Trust</span>
                  </div>
                  <span className="text-[9px] px-2 py-0.5 bg-emerald-200/80 text-emerald-800 rounded-full font-black uppercase tracking-widest">
                    Zero Data Sale
                  </span>
                </div>
                <p className="text-emerald-900/90 font-medium">
                  SmartPE India is an assistive educational utility built for PE teachers. All student fitness metrics and sports assessment records remain the exclusive property of your school/academy and are <strong>never sold, monetized, or shared for marketing</strong>; data is processed by the service providers listed in our Privacy Policy (including Vercel, Google Firebase, Gemini/Groq AI, GA4 analytics, and email/WhatsApp providers). Names are kept out of AI prompts, but coaching insights may send age, gender, and scores to Gemini — see /privacy.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 pt-1 text-[10px] font-black text-emerald-800">
                  <span className="flex items-center gap-1">✓ School Data Ownership</span>
                  <span className="flex items-center gap-1">✓ Names Kept Out of AI Prompts</span>
                  <span className="flex items-center gap-1">✓ Self-Service Export &amp; Delete</span>
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl space-y-1.5">
                <p className="text-rose-600 text-xs font-bold">{error}</p>
                <div className="flex items-center justify-between pt-1 border-t border-rose-100">
                  <span className="text-[10px] text-slate-500 font-medium">Need help logging in?</span>
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(
                        new CustomEvent('smartpe:open_support', {
                          detail: {
                            tab: 'whatsapp',
                            prefill: `Unable to sign in${email ? ` (${email})` : ''}. Error: ${error}`
                          }
                        })
                      );
                    }}
                    className="text-[11px] font-black text-emerald-700 hover:text-emerald-800 flex items-center gap-1 uppercase tracking-wider cursor-pointer"
                  >
                    <span>WhatsApp Help →</span>
                  </button>
                </div>
              </div>
            )}

            {!isLogin && (
              <div className="space-y-3 pt-2">
                {/* Concise Educational Privacy Notice */}
                <div className="p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-[11px] text-slate-600 leading-relaxed space-y-2">
                  <div className="font-black uppercase tracking-wider text-slate-900 flex items-center gap-1.5 text-xs">
                    <ShieldCheck size={16} className="text-indigo-600" />
                    <span>Privacy &amp; Data Protection Notice</span>
                  </div>
                  <p>
                    SmartPE India processes student names/identifiers, class/section, PE assessments, fitness results, sports performance records and progress reports solely to provide PE assessment, curriculum management and reporting services.
                  </p>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-500 font-semibold text-[10px]">
                    <li>Enter only information necessary for the intended educational purpose.</li>
                    <li>SmartPE India does <strong>not</strong> sell student data or use it for targeted advertising.</li>
                    <li>Only enter a child's records with parent/guardian consent obtained through your school/academy.</li>
                    <li>You or your school admin can export and delete workspace data in Data &amp; Privacy; check the scope and verify deletion (see /privacy).</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Optional Shared School Device Timeout Checkbox */}
            <label className="flex items-start gap-2.5 p-3 bg-amber-50/70 border border-amber-200 rounded-2xl hover:bg-amber-50 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={sharedDevice}
                onChange={(e) => setSharedDevice(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-2 border-amber-500 text-[#0D2B52] focus:ring-[#0D2B52] cursor-pointer shrink-0"
              />
              <span className="text-xs font-semibold text-slate-700 leading-snug">
                <strong className="text-[#0D2B52]">Shared school device</strong> — automatically sign out after 15 minutes of inactivity and clear cached records.
              </span>
            </label>

            {/* Required Terms & Privacy Checkbox (Shown on BOTH Login and Registration) */}
            <label className="flex items-start gap-2.5 p-3 bg-slate-50 border-2 border-slate-200 rounded-2xl hover:bg-slate-100/70 cursor-pointer select-none group">
              <input
                type="checkbox"
                required
                checked={agreedToPrivacy}
                onChange={(e) => {
                  setAgreedToPrivacy(e.target.checked);
                  if (error) setError(null);
                }}
                className="mt-0.5 w-4 h-4 rounded border-2 border-slate-400 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
              />
              <span className="text-xs font-bold text-slate-700 leading-snug">
                I have read and agree to the SmartPE India{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setPrivacyModalTab('terms');
                    setIsPrivacyModalOpen(true);
                  }}
                  className="text-indigo-600 underline font-black hover:text-indigo-800 cursor-pointer"
                >
                  Terms &amp; Conditions
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setPrivacyModalTab('privacy');
                    setIsPrivacyModalOpen(true);
                  }}
                  className="text-indigo-600 underline font-black hover:text-indigo-800 cursor-pointer"
                >
                  Privacy Policy
                </button>
                .
              </span>
            </label>

            <button 
              type="submit"
              disabled={loading || !agreedToPrivacy}
              className="w-full py-4 bg-primary text-white border-2 border-slate-900 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-primary-container transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : (
                <>
                  <span>{isLogin ? 'Log In to Workspace' : `Register ${workspaceType === 'academy' ? 'Academy' : 'School'} Workspace`}</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>
        )}

        {!isForgotPassword && (
          <>
            <div className="mt-6">
              <div className="relative mb-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t-2 border-slate-100"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-4 bg-white text-slate-400 font-black uppercase tracking-widest">Or continue with</span>
                </div>
              </div>

              <button 
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-3.5 bg-white text-slate-900 border-2 border-slate-900 rounded-2xl font-black text-xs sm:text-sm uppercase tracking-widest hover:bg-slate-50 transition-all shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] flex items-center justify-center gap-3"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>Google Account</span>
              </button>
            </div>

            <div className="mt-6 text-center">
              <button 
                onClick={() => {
                  const nextIsLogin = !isLogin;
                  setIsLogin(nextIsLogin);
                  setError(null);
                  if (!nextIsLogin) {
                    trackEvent('signup_start', { entry_point: 'auth_form', workspace: workspaceType });
                  }
                }}
                className="text-slate-500 font-bold text-xs sm:text-sm hover:text-primary transition-colors"
              >
                {isLogin ? "Don't have an account? Register" : "Already have an account? Log In"}
              </button>
            </div>
          </>
        )}
      </motion.div>

      {/* Privacy Notice & Terms Modal */}
      <PrivacyNoticeModal
        isOpen={isPrivacyModalOpen}
        onClose={() => setIsPrivacyModalOpen(false)}
        defaultTab={privacyModalTab}
      />
    </div>
  );
};

export default Auth;

