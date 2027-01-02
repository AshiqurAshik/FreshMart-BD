'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  signOut,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
  type User,
} from 'firebase/auth';
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import {
  ArrowLeft,
  Calendar,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
  X,
} from 'lucide-react';
import { auth, storage } from '@/lib/firebase';
import {
  PASSWORD_VALIDATION_MESSAGE,
  isValidPassword,
} from '@/lib/auth-schema';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';

type BackendUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  account_status: string;
  created_at?: string;
};

const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3 MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function mapFirebaseError(error: unknown, fallback: string): string {
  const code = (error as { code?: string })?.code;
  switch (code) {
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Your current password is incorrect.';
    case 'auth/requires-recent-login':
      return 'For security, please sign in again before making this change.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with uppercase, lowercase, number, and symbol.';
    case 'auth/email-already-in-use':
      return 'This email address is already in use by another account.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/provider-already-linked':
      return 'Password sign-in is already linked to this account.';
    case 'storage/unauthorized':
      return 'Upload permission denied. Check your Firebase Storage security rules.';
    default:
      return error instanceof Error ? error.message : fallback;
  }
}

export default function AccountPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [backendUser, setBackendUser] = useState<BackendUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  // Avatar state
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarProgress, setAvatarProgress] = useState<number | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);

  // Personal info edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // Verification email
  const [sendingVerification, setSendingVerification] = useState(false);

  // Password management state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newPasswordError, setNewPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace('/login?redirect=%2Faccount');
        return;
      }

      setFirebaseUser(user);

      try {
        const res = await fetch('/api/users/me', {
          method: 'GET',
          cache: 'no-store',
          credentials: 'include',
        });

        if (res.ok) {
          const data: BackendUser = await res.json();
          setBackendUser(data);
          setProfileForm({
            name: data.name || user.displayName || '',
            email: data.email || user.email || '',
            phone: data.phone || user.phoneNumber || '',
          });
        } else {
          setProfileForm({
            name: user.displayName || '',
            email: user.email || '',
            phone: user.phoneNumber || '',
          });
        }
      } catch {
        setProfileForm({
          name: user.displayName || '',
          email: user.email || '',
          phone: user.phoneNumber || '',
        });
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  // Clean up object URL preview
  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  if (loading || !firebaseUser) {
    return (
      <main className="min-h-screen bg-[#F5F8F2]">
        <GlobalLoader variant="full" message="Loading your profile..." />
      </main>
    );
  }

  const providers = firebaseUser.providerData.map((p) => p.providerId);
  const hasPasswordProvider = providers.includes('password');
  const hasGoogleProvider = providers.includes('google.com');

  const displayName =
    backendUser?.name || firebaseUser.displayName || 'FreshMart Customer';
  const displayEmail = backendUser?.email || firebaseUser.email || '';
  const displayPhone =
    backendUser?.phone || firebaseUser.phoneNumber || 'Not provided';
  const roleLabel =
    backendUser?.role === 'super_admin'
      ? 'Super Admin'
      : backendUser?.role === 'admin'
        ? 'Admin'
        : 'Customer Account';

  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const createdAt = firebaseUser.metadata.creationTime
    ? new Date(firebaseUser.metadata.creationTime).toLocaleDateString('en-BD', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Unavailable';

  const displayedAvatar = avatarPreview || firebaseUser.photoURL || null;

  /* ---- Avatar Handlers ---- */
  const handleSelectAvatar = (file: File | undefined) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      notify.warning('Please select a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      notify.warning('Profile picture must be smaller than 3 MB.');
      return;
    }

    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleCancelAvatar = () => {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null);
    setAvatarPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUploadAvatar = async () => {
    if (!avatarFile || avatarBusy) return;

    try {
      setAvatarBusy(true);
      setAvatarProgress(0);
      const ext = avatarFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      const storageRef = ref(
        storage,
        `avatars/${firebaseUser.uid}/profile.${ext}`,
      );

      const uploadTask = uploadBytesResumable(storageRef, avatarFile, {
        contentType: avatarFile.type,
      });

      const downloadURL = await new Promise<string>((resolve, reject) => {
        uploadTask.on(
          'state_changed',
          (snapshot) => {
            const pct = Math.round(
              (snapshot.bytesTransferred / snapshot.totalBytes) * 100,
            );
            setAvatarProgress(pct);
          },
          reject,
          async () => {
            try {
              const url = await getDownloadURL(uploadTask.snapshot.ref);
              resolve(url);
            } catch (err) {
              reject(err);
            }
          },
        );
      });

      await updateProfile(firebaseUser, { photoURL: downloadURL });
      setFirebaseUser({ ...firebaseUser } as User);
      handleCancelAvatar();
      notify.success('Profile picture updated successfully.');
    } catch (error) {
      notify.error(
        mapFirebaseError(
          error,
          'Unable to upload profile picture. Verify Firebase Storage rules.',
        ),
      );
    } finally {
      setAvatarBusy(false);
      setAvatarProgress(null);
    }
  };

  const handleRemoveAvatar = async () => {
    if (avatarBusy || !firebaseUser.photoURL) return;
    try {
      setAvatarBusy(true);
      if (firebaseUser.photoURL.includes('firebasestorage.googleapis.com')) {
        try {
          const oldRef = ref(storage, firebaseUser.photoURL);
          await deleteObject(oldRef);
        } catch {
          // Ignore if already removed
        }
      }
      await updateProfile(firebaseUser, { photoURL: '' });
      setFirebaseUser({ ...firebaseUser } as User);
      notify.success('Profile picture removed.');
    } catch (error) {
      notify.error(
        mapFirebaseError(error, 'Unable to remove profile picture.'),
      );
    } finally {
      setAvatarBusy(false);
    }
  };

  /* ---- Personal Info Handlers ---- */
  const handleStartEdit = () => {
    setProfileForm({
      name: backendUser?.name || firebaseUser.displayName || '',
      email: backendUser?.email || firebaseUser.email || '',
      phone: backendUser?.phone || firebaseUser.phoneNumber || '',
    });
    setIsEditingProfile(true);
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (savingProfile) return;

    const name = profileForm.name.trim();
    const email = profileForm.email.trim().toLowerCase();
    const phone = profileForm.phone.trim();

    if (!name) {
      notify.warning('Full name is required.');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      notify.warning('Please enter a valid email address.');
      return;
    }

    const emailChanged =
      email !== (firebaseUser.email || '').trim().toLowerCase();

    try {
      setSavingProfile(true);

      // 1. Update Firebase displayName
      if (name !== (firebaseUser.displayName || '')) {
        await updateProfile(firebaseUser, { displayName: name });
      }

      // 2. If email changed, use Firebase verification flow first
      if (emailChanged) {
        await verifyBeforeUpdateEmail(firebaseUser, email);
        notify.info(
          `A verification link was sent to ${email}. Confirm it to finish updating your sign-in email.`,
          { duration: 7000 },
        );
      }

      // 3. Synchronize name & phone (and email only if unchanged or verified) with PostgreSQL via NestJS
      const backendPayload: Record<string, string> = { name };
      if (phone) backendPayload.phone = phone;

      const res = await fetch('/api/users/me', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(backendPayload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const msg = Array.isArray(data?.message)
          ? data.message.join(' ')
          : data?.message || 'Unable to sync profile with server.';
        throw new Error(msg);
      }

      setBackendUser((prev) =>
        prev
          ? {
              ...prev,
              name,
              phone: phone || prev.phone,
            }
          : (data as BackendUser),
      );
      setFirebaseUser({ ...firebaseUser } as User);
      setIsEditingProfile(false);
      notify.success('Profile updated successfully.');
    } catch (error) {
      notify.error(
        mapFirebaseError(error, 'Unable to update your profile.'),
      );
    } finally {
      setSavingProfile(false);
    }
  };

  /* ---- Email Verification ---- */
  const handleSendVerification = async () => {
    if (sendingVerification || firebaseUser.emailVerified) return;
    try {
      setSendingVerification(true);
      await sendEmailVerification(firebaseUser);
      notify.success('Verification email sent. Please check your inbox.');
    } catch (error) {
      notify.error(
        mapFirebaseError(error, 'Unable to send verification email.'),
      );
    } finally {
      setSendingVerification(false);
    }
  };

  /* ---- Password Management ---- */
  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (savingPassword || !firebaseUser.email) return;

    if (!isValidPassword(newPassword)) {
      setNewPasswordError(PASSWORD_VALIDATION_MESSAGE);
      notify.warning(PASSWORD_VALIDATION_MESSAGE);
      return;
    }
    if (newPassword !== confirmPassword) {
      setConfirmPasswordError('Passwords do not match.');
      notify.warning('New password and confirmation do not match.');
      return;
    }
    setNewPasswordError('');
    setConfirmPasswordError('');

    try {
      setSavingPassword(true);

      if (hasPasswordProvider) {
        if (!currentPassword) {
          notify.warning('Enter your current password to continue.');
          return;
        }
        const credential = EmailAuthProvider.credential(
          firebaseUser.email,
          currentPassword,
        );
        await reauthenticateWithCredential(firebaseUser, credential);
        await updatePassword(firebaseUser, newPassword);
        notify.success('Your password has been updated successfully.');
      } else if (hasGoogleProvider) {
        const credential = EmailAuthProvider.credential(
          firebaseUser.email,
          newPassword,
        );
        try {
          await linkWithCredential(firebaseUser, credential);
        } catch (err) {
          if ((err as { code?: string })?.code === 'auth/requires-recent-login') {
            await reauthenticateWithPopup(firebaseUser, new GoogleAuthProvider());
            await linkWithCredential(firebaseUser, credential);
          } else {
            throw err;
          }
        }
        setFirebaseUser({ ...firebaseUser } as User);
        notify.success(
          'Password added! You can now sign in with email & password or Google.',
        );
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNewPasswordError('');
      setConfirmPasswordError('');
    } catch (error) {
      notify.error(
        mapFirebaseError(error, 'Unable to update your password.'),
      );
    } finally {
      setSavingPassword(false);
    }
  };

  /* ---- Logout ---- */
  const handleLogout = async () => {
    if (loggingOut) return;
    try {
      setLoggingOut(true);
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      }).catch(() => null);
      await signOut(auth);
      window.dispatchEvent(new Event('freshmart-cart-updated'));
      router.replace('/');
    } catch (error) {
      console.error('Logout failed:', error);
      notify.error('Unable to log out right now.');
      setLoggingOut(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5F8F2] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Top Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#829084] transition hover:text-[#193F2D]"
          >
            <ArrowLeft size={16} />
            Back to Home
          </Link>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-full border border-[#193F2D]/15 bg-white px-4 py-2 text-xs font-bold text-[#193F2D] transition hover:border-[#245B3C] hover:bg-[#A9D58D]/25"
          >
            <LayoutDashboard size={14} />
            Go to Dashboard
          </Link>
        </div>

        {/* Profile Header Card */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative overflow-hidden rounded-3xl bg-[#193F2D] p-6 text-white shadow-[0_20px_48px_rgba(25,63,45,0.2)] sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#A9D58D]/20 blur-3xl"
          />

          <div className="relative z-10 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
            {/* Avatar + Upload Controls */}
            <div className="relative shrink-0">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-[#245B3C] text-3xl font-black text-white ring-4 ring-[#A9D58D]/40 shadow-xl">
                {displayedAvatar ? (
                  <img
                    src={displayedAvatar}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Change profile picture"
                className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#A9D58D] text-[#193F2D] shadow-lg transition hover:bg-white disabled:opacity-50"
              >
                <Camera size={16} strokeWidth={2.3} />
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleSelectAvatar(e.target.files?.[0])}
                className="hidden"
              />
            </div>

            <div className="flex-1 text-center sm:text-left">
              <span className="inline-flex items-center rounded-full bg-[#A9D58D]/25 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#A9D58D]">
                {roleLabel}
              </span>
              <h1 className="mt-2.5 text-2xl font-black tracking-tight sm:text-3xl">
                {displayName}
              </h1>
              <p className="mt-1 break-all text-sm text-white/75">
                {displayEmail}
              </p>

              {/* Avatar preview actions */}
              {avatarFile ? (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={handleUploadAvatar}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#A9D58D] px-4 py-1.5 text-xs font-bold text-[#193F2D] hover:bg-white disabled:opacity-60"
                  >
                    <Upload size={13} />
                    {avatarBusy
                      ? `Uploading ${avatarProgress ?? 0}%`
                      : 'Save Picture'}
                  </button>
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={handleCancelAvatar}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/30 px-4 py-1.5 text-xs font-bold text-white hover:bg-white/10"
                  >
                    <X size={13} />
                    Cancel
                  </button>
                </div>
              ) : (
                firebaseUser.photoURL && (
                  <button
                    type="button"
                    disabled={avatarBusy}
                    onClick={handleRemoveAvatar}
                    className="mt-3 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-white/75 underline underline-offset-2 transition hover:text-white disabled:opacity-50"
                  >
                    <Trash2 size={12} />
                    Remove picture
                  </button>
                )
              )}

              {avatarProgress !== null && (
                <div className="mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-white/20">
                  <div
                    style={{ width: `${avatarProgress}%` }}
                    className="h-full rounded-full bg-[#A9D58D] transition-all duration-200"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-500/80 disabled:opacity-50"
            >
              <LogOut size={16} />
              {loggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </motion.section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Personal Information Card (2 cols) */}
          <section className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)] sm:p-7 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#193F2D]/10 pb-5">
              <div>
                <h2 className="text-xl font-black text-[#193F2D]">
                  Personal Information
                </h2>
                <p className="mt-1 text-xs text-[#829084]">
                  Synced with your FreshMart BD account and PostgreSQL profile.
                </p>
              </div>
              {!isEditingProfile && (
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F5F8F2] px-4 py-2 text-xs font-bold text-[#193F2D] ring-1 ring-[#193F2D]/10 transition hover:bg-[#A9D58D]/30"
                >
                  <Pencil size={13} />
                  Edit Profile
                </button>
              )}
            </div>

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, name: e.target.value }))
                    }
                    className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, email: e.target.value }))
                    }
                    className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                  />
                  <p className="mt-1 text-[11px] text-[#829084]">
                    Changing your email sends a verification link via Firebase
                    before switching your sign-in address.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) =>
                      setProfileForm((f) => ({ ...f, phone: e.target.value }))
                    }
                    placeholder="01XXXXXXXXX"
                    className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={() => setIsEditingProfile(false)}
                    className="cursor-pointer rounded-full border border-[#193F2D]/15 px-5 py-2.5 text-sm font-bold text-[#193F2D] hover:bg-[#F5F8F2]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="cursor-pointer rounded-full bg-[#193F2D] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#245B3C] disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-4 rounded-2xl bg-[#F5F8F2] p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#245B3C] shadow-xs">
                    <UserRound size={19} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#829084]">
                      Full Name
                    </p>
                    <p className="mt-0.5 truncate text-sm font-bold text-[#193F2D]">
                      {displayName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-2xl bg-[#F5F8F2] p-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#245B3C] shadow-xs">
                      <Mail size={19} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#829084]">
                        Email Address
                      </p>
                      <p className="mt-0.5 break-all text-sm font-bold text-[#193F2D]">
                        {displayEmail || 'Not provided'}
                      </p>
                    </div>
                  </div>
                  {firebaseUser.emailVerified ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#A9D58D]/35 px-2.5 py-1 text-[11px] font-bold text-[#193F2D]">
                      <CheckCircle2 size={12} />
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={sendingVerification}
                      onClick={handleSendVerification}
                      className="shrink-0 cursor-pointer rounded-full bg-[#FEF3C7] px-3 py-1 text-[11px] font-bold text-[#92400E] hover:bg-[#FDE68A] disabled:opacity-60"
                    >
                      {sendingVerification ? 'Sending...' : 'Verify email'}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-4 rounded-2xl bg-[#F5F8F2] p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#245B3C] shadow-xs">
                    <Phone size={19} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#829084]">
                      Phone Number
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#193F2D]">
                      {displayPhone}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Account Security Card (1 col) */}
          <section className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)]">
            <h2 className="text-lg font-black text-[#193F2D]">
              Account Security
            </h2>
            <p className="mt-1 text-xs text-[#829084]">
              Verification and sign-in details.
            </p>

            <div className="mt-5 space-y-4 text-sm">
              <div className="rounded-2xl bg-[#F5F8F2] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#829084]">
                  {firebaseUser.emailVerified ? (
                    <ShieldCheck size={14} className="text-[#245B3C]" />
                  ) : (
                    <ShieldAlert size={14} className="text-[#B45309]" />
                  )}
                  Email Status
                </div>
                <p className="mt-1.5 font-bold text-[#193F2D]">
                  {firebaseUser.emailVerified ? 'Verified' : 'Not verified yet'}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F5F8F2] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#829084]">
                  <KeyRound size={14} className="text-[#245B3C]" />
                  Connected Providers
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {hasGoogleProvider && (
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#193F2D] ring-1 ring-[#193F2D]/10">
                      Google
                    </span>
                  )}
                  {hasPasswordProvider && (
                    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#193F2D] ring-1 ring-[#193F2D]/10">
                      Email & Password
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl bg-[#F5F8F2] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#829084]">
                  <Calendar size={14} className="text-[#245B3C]" />
                  Member Since
                </div>
                <p className="mt-1.5 font-bold text-[#193F2D]">{createdAt}</p>
              </div>
            </div>
          </section>
        </div>

        {/* Password Management Card */}
        <section className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)] sm:p-7">
          <div className="border-b border-[#193F2D]/10 pb-5">
            <div className="flex items-center gap-2">
              <Lock size={19} className="text-[#245B3C]" />
              <h2 className="text-xl font-black text-[#193F2D]">
                {hasPasswordProvider ? 'Change Password' : 'Set Password'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#829084]">
              {hasPasswordProvider
                ? 'Reauthenticate with your current password to choose a new one. Passwords are handled exclusively by Firebase Auth.'
                : 'Your account currently signs in with Google. Add a password so you can also sign in with email and password (no duplicate account will be created).'}
            </p>
          </div>

          <form
            onSubmit={handlePasswordSubmit}
            className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            {hasPasswordProvider && (
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPw ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 pr-10 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    aria-label="Toggle current password visibility"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#829084] hover:text-[#193F2D]"
                  >
                    {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showNewPw ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    const value = e.target.value;
                    setNewPassword(value);
                    setNewPasswordError(
                      value && !isValidPassword(value)
                        ? PASSWORD_VALIDATION_MESSAGE
                        : '',
                    );
                    if (confirmPassword) {
                      setConfirmPasswordError(
                        value !== confirmPassword ? 'Passwords do not match.' : '',
                      );
                    }
                  }}
                  aria-invalid={Boolean(newPasswordError)}
                  aria-describedby={
                    newPasswordError ? 'account-new-password-error' : undefined
                  }
                  placeholder="At least 8 characters"
                  className={`h-11 w-full rounded-xl border bg-[#F5F8F2] px-4 pr-10 text-sm text-[#193F2D] outline-none focus:bg-white ${
                    newPasswordError
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-[#193F2D]/15 focus:border-[#245B3C]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw((v) => !v)}
                  aria-label="Toggle new password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#829084] hover:text-[#193F2D]"
                >
                  {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {newPasswordError && (
                <p
                  id="account-new-password-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-red-600"
                >
                  {newPasswordError}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                Confirm New Password
              </label>
              <input
                type={showNewPw ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  const value = e.target.value;
                  setConfirmPassword(value);
                  setConfirmPasswordError(
                    value && newPassword !== value ? 'Passwords do not match.' : '',
                  );
                }}
                aria-invalid={Boolean(confirmPasswordError)}
                aria-describedby={
                  confirmPasswordError
                    ? 'account-confirm-password-error'
                    : undefined
                }
                placeholder="Repeat new password"
                className={`h-11 w-full rounded-xl border bg-[#F5F8F2] px-4 text-sm text-[#193F2D] outline-none focus:bg-white ${
                  confirmPasswordError
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#193F2D]/15 focus:border-[#245B3C]'
                }`}
              />
              {confirmPasswordError && (
                <p
                  id="account-confirm-password-error"
                  role="alert"
                  className="mt-1.5 text-xs font-semibold text-red-600"
                >
                  {confirmPasswordError}
                </p>
              )}
            </div>

            <div className="flex items-end md:col-span-3">
              <button
                type="submit"
                disabled={savingPassword}
                className="cursor-pointer rounded-full bg-[#193F2D] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#245B3C] disabled:opacity-60"
              >
                {savingPassword
                  ? 'Updating...'
                  : hasPasswordProvider
                    ? 'Update Password'
                    : 'Set Password'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}
