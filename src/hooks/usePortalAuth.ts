/**
 * خطاطيف الواجهة المشتركة (React Hooks)
 * أبرز الصادرات: usePortalAuth
 */
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useConfirm } from '../core/ui/ConfirmDialog';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ensureInitialSeedForAdmin,
  ensureUserRoleDoc,
  touchUserActivity,
} from '../core/services/authGovernanceService';
import { REVOKED_ACCOUNT_ERROR_CODE } from '../core/services/serviceHelpers';
import type { PermissionKey, RoleAssignment, UserProfile, UserRole } from '../types/itsu';
import { formatFirestoreUiError } from '../utils/core/errorMessages';
import {
  isBootstrappedAdminEmail,
  isPasswordProviderUser,
  needsEmailVerificationGate,
  resolveEffectiveUserRole,
} from '../utils/rbac/rbac';

interface UsePortalAuthParams {
  onSignedOut: () => void;
}

export function usePortalAuth({ onSignedOut }: UsePortalAuthParams) {
  const confirm = useConfirm();
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [emailVerifiedOverride, setEmailVerifiedOverride] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<
    'member' | 'academic' | 'new_initiative' | 'support_tracker' | 'emergency' | undefined
  >(() => {
    if (typeof window === 'undefined') return undefined;
    const params = new URLSearchParams(window.location.search);
    return params.get('recovery') === '1' ? 'emergency' : undefined;
  });

  const [userRole, setUserRole] = useState<UserRole>('student');
  const [userCommitteeId, setUserCommitteeId] = useState<string | undefined>(undefined);
  const [grantedPermissions, setGrantedPermissions] = useState<PermissionKey[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [roleSyncError, setRoleSyncError] = useState<string | null>(null);
  const [roleSyncRetrying, setRoleSyncRetrying] = useState(false);

  const lastActivityTouchKeyRef = useRef<string>('');
  const hadSignedInUserRef = useRef<boolean>(false);
  const onSignedOutRef = useRef(onSignedOut);

  useEffect(() => {
    onSignedOutRef.current = onSignedOut;
  }, [onSignedOut]);

  useEffect(() => {
    if (authInitialTab === 'emergency') {
      setAuthModalOpen(true);
    }
  }, [authInitialTab]);

  const syncAuthenticatedUser = useCallback(async (user: User) => {
    setRoleSyncError(null);
    try {
      const roleDoc = await ensureUserRoleDoc(user.uid, user.email, user.displayName);
      setUserRole(resolveEffectiveUserRole(roleDoc, user.email));
      setUserCommitteeId(roleDoc.committeeId ?? undefined);
      setGrantedPermissions(roleDoc.grantedPermissions ?? []);

      if (isBootstrappedAdminEmail(user.email)) {
        await ensureInitialSeedForAdmin(user.uid, user.email);
      }
      setRoleSyncError(null);
    } catch (err) {
      if (err instanceof Error && err.message === REVOKED_ACCOUNT_ERROR_CODE) {
        await signOut(auth);
        setAuthNotice('تم حذف أو إيقاف هذا الحساب نهائياً من قبل إدارة الاتحاد.');
        return;
      }
      const readable = formatFirestoreUiError(
        err,
        'تعذر مزامنة سجل الصلاحيات أو تهيئة إعدادات الاتحاد مع قاعدة البيانات.'
      );
      setRoleSyncError(readable);
    }
  }, []);

  const retryRoleSync = useCallback(async () => {
    if (!authUser) return;
    setRoleSyncRetrying(true);
    try {
      await syncAuthenticatedUser(authUser);
    } finally {
      setRoleSyncRetrying(false);
    }
  }, [authUser, syncAuthenticatedUser]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setEmailVerifiedOverride(false);
      if (!user) {
        setUserRole('student');
        setUserCommitteeId(undefined);
        setGrantedPermissions([]);
        setUserProfile(null);
        setRoleSyncError(null);
        lastActivityTouchKeyRef.current = '';
        hadSignedInUserRef.current = false;
        onSignedOutRef.current();
        return;
      }

      hadSignedInUserRef.current = true;
      await syncAuthenticatedUser(user);
    });
    return () => unsub();
  }, [syncAuthenticatedUser]);

  useEffect(() => {
    if (!authUser) return;
    const resolvedName = userProfile?.fullName ?? authUser.displayName ?? '';
    const touchKey = `${authUser.uid}:${resolvedName}`;
    if (lastActivityTouchKeyRef.current === touchKey) return;
    lastActivityTouchKeyRef.current = touchKey;
    void touchUserActivity(authUser.uid, resolvedName || null);
  }, [authUser, userProfile?.fullName]);

  useEffect(() => {
    if (!authUser) return;
    const unsubProfile = onSnapshot(
      doc(db, 'users', authUser.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${authUser.uid}`)
    );

    const unsubRole = onSnapshot(
      doc(db, 'roles', authUser.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as RoleAssignment;
          setUserRole(resolveEffectiveUserRole(data, authUser.email));
          setUserCommitteeId(data.committeeId ?? undefined);
          setGrantedPermissions(data.grantedPermissions ?? []);
          setRoleSyncError(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `roles/${authUser.uid}`)
    );

    return () => {
      unsubProfile();
      unsubRole();
    };
  }, [authUser]);

  const openAuthModal = useCallback(
    (tab?: 'member' | 'academic' | 'new_initiative' | 'support_tracker' | 'emergency') => {
      setAuthNotice(null);
      setAuthInitialTab(typeof tab === 'string' ? tab : undefined);
      setAuthModalOpen(true);
    },
    []
  );

  const handleGoogleSignIn = useCallback(async () => {
    setAuthNotice(null);
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = formatFirestoreUiError(error, 'تعذر إتمام تسجيل الدخول.');
      setAuthNotice(`ملاحظة تسجيل الدخول: ${msg}`);
      throw error;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    const confirmed = await confirm({
      title: 'تأكيد تسجيل الخروج',
      message: 'هل أنت متأكد من رغبتك في تسجيل الخروج من بوابة اتحاد الطلبة؟',
      confirmLabel: 'تسجيل الخروج',
      tone: 'danger',
    });
    if (!confirmed) return;
    await signOut(auth);
  }, [confirm]);

  const providerIds = authUser?.providerData?.map((p) => p.providerId) ?? [];
  const isPasswordProvider = isPasswordProviderUser(providerIds);
  const isEmailVerified = Boolean(authUser?.emailVerified || emailVerifiedOverride);
  const requiresEmailVerification = needsEmailVerificationGate({
    isSignedIn: Boolean(authUser),
    emailVerified: isEmailVerified,
    providerIds,
  });

  return {
    authUser,
    emailVerifiedOverride,
    setEmailVerifiedOverride,
    isEmailVerified,
    isPasswordProvider,
    requiresEmailVerification,
    authLoading,
    authNotice,
    setAuthNotice,
    authModalOpen,
    setAuthModalOpen,
    authInitialTab,
    setAuthInitialTab,
    userRole,
    userCommitteeId,
    grantedPermissions,
    userProfile,
    roleSyncError,
    roleSyncRetrying,
    retryRoleSync,
    openAuthModal,
    handleGoogleSignIn,
    handleSignOut,
  };
}
