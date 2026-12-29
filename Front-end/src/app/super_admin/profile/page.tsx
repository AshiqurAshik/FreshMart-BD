'use client';

import Link from 'next/link';

import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  ArrowLeft,
  ShieldCheck,
  CalendarDays,
  Clock3,
  CircleCheck,
  CircleAlert,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  X,
} from 'lucide-react';

import ProfileForm from '@/components/super_admin/ProfileForm';

import type {
  AccountStatus,
  User,
  UserRole,
} from '@/lib/super-admin-types';

type AuthErrorType = 'unauthorized' | 'forbidden' | null;

const VALID_ROLES = new Set<UserRole>(['customer', 'admin', 'super_admin']);
const VALID_STATUSES = new Set<AccountStatus>(['active', 'inactive', 'banned']);

// Account role labels
const roleLabels: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

// Account status design
const statusStyles: Record<AccountStatus, string> = {
  active: 'bg-success-soft text-success',
  inactive: 'bg-warning-soft text-warning',
  banned: 'bg-error-soft text-error',
};

const statusDots: Record<AccountStatus, string> = {
  active: 'bg-success',
  inactive: 'bg-warning',
  banned: 'bg-error',
};

// Generate profile initials dynamically from actual name
const getInitials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  return parts
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();
};

// Format account dates — returns null when unavailable so field is hidden
const formatDate = (date?: string | null): string | null => {
  if (!date || date.trim() === '') {
    return null;
  }

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return null;
  }

  return value.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  });
};

function extractMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object' || !('message' in payload)) {
    return fallback;
  }

  const rawMessage = (payload as { message?: unknown }).message;

  if (Array.isArray(rawMessage)) {
    const joined = rawMessage
      .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      .join(' ');
    return joined || fallback;
  }

  return typeof rawMessage === 'string' && rawMessage.trim() !== ''
    ? rawMessage
    : fallback;
}

function normalizeUser(raw: unknown): User | null {
  if (!raw || typeof raw !== 'object') return null;

  const record = raw as Record<string, unknown>;
  const id = typeof record.id === 'string' ? record.id : '';
  const name = typeof record.name === 'string' ? record.name : '';
  const email = typeof record.email === 'string' ? record.email : '';
  const role = record.role;
  const accountStatus = record.account_status;

  if (
    !id ||
    !email ||
    typeof role !== 'string' ||
    !VALID_ROLES.has(role as UserRole) ||
    typeof accountStatus !== 'string' ||
    !VALID_STATUSES.has(accountStatus as AccountStatus)
  ) {
    return null;
  }

  return {
    id,
    name,
    email,
    phone: typeof record.phone === 'string' ? record.phone : '',
    role: role as UserRole,
    account_status: accountStatus as AccountStatus,
    created_at:
      typeof record.created_at === 'string' ? record.created_at : '',
    updated_at:
      typeof record.updated_at === 'string' ? record.updated_at : '',
  };
}

async function readApiJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export default function SuperAdminProfilePage() {
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<AuthErrorType>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    setAuthError(null);
    setErrorMessage('');

    try {
      const response = await fetch('/api/users/me', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });

      const payload = await readApiJson(response);

      if (response.status === 401) {
        setProfile(null);
        setAuthError('unauthorized');
        setErrorMessage(
          extractMessage(
            payload,
            'Your session has expired. Please log in again.',
          ),
        );
        return;
      }

      if (response.status === 403) {
        setProfile(null);
        setAuthError('forbidden');
        setErrorMessage(
          extractMessage(
            payload,
            'You do not have permission to view this profile.',
          ),
        );
        return;
      }

      if (!response.ok) {
        setProfile(null);
        setErrorMessage(
          extractMessage(
            payload,
            'Unable to load your profile from the server.',
          ),
        );
        return;
      }

      const normalized = normalizeUser(payload);

      if (!normalized) {
        setProfile(null);
        setErrorMessage(
          'Received an unexpected profile response from the server.',
        );
        return;
      }

      setProfile(normalized);
    } catch {
      setProfile(null);
      setErrorMessage(
        'Unable to connect to the server. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch('/api/users/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        });

        const payload = await readApiJson(response);
        if (!active) return;

        if (response.status === 401) {
          setProfile(null);
          setAuthError('unauthorized');
          setErrorMessage(
            extractMessage(
              payload,
              'Your session has expired. Please log in again.',
            ),
          );
          return;
        }

        if (response.status === 403) {
          setProfile(null);
          setAuthError('forbidden');
          setErrorMessage(
            extractMessage(
              payload,
              'You do not have permission to view this profile.',
            ),
          );
          return;
        }

        if (!response.ok) {
          setProfile(null);
          setErrorMessage(
            extractMessage(
              payload,
              'Unable to load your profile from the server.',
            ),
          );
          return;
        }

        const normalized = normalizeUser(payload);

        if (!normalized) {
          setProfile(null);
          setErrorMessage(
            'Received an unexpected profile response from the server.',
          );
          return;
        }

        setProfile(normalized);
      } catch {
        if (!active) return;
        setProfile(null);
        setErrorMessage(
          'Unable to connect to the server. Please try again.',
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, []);

  // Save profile changes permanently to PostgreSQL via PATCH /api/users/:id
  const handleSaveProfile = async (payload: {
    name: string;
    email: string;
    phone?: string;
  }) => {
    if (!profile) {
      throw new Error('Profile data is not loaded yet.');
    }

    setSuccessMessage('');

    const response = await fetch(
      `/api/users/${encodeURIComponent(profile.id)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(payload),
      },
    );

    const responsePayload = await readApiJson(response);

    if (!response.ok) {
      throw new Error(
        extractMessage(
          responsePayload,
          'Unable to update your profile information.',
        ),
      );
    }

    // Re-fetch /api/users/me so timestamps and all fields match PostgreSQL exactly
    const refreshResponse = await fetch('/api/users/me', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    });

    if (refreshResponse.ok) {
      const refreshedPayload = await readApiJson(refreshResponse);
      const refreshedUser = normalizeUser(refreshedPayload);
      if (refreshedUser) {
        setProfile(refreshedUser);
      }
    } else if (
      responsePayload &&
      typeof responsePayload === 'object' &&
      'user' in responsePayload
    ) {
      const updatedUser = normalizeUser(
        (responsePayload as { user?: unknown }).user,
      );
      if (updatedUser) {
        setProfile((previous) =>
          previous
            ? {
                ...previous,
                name: updatedUser.name,
                email: updatedUser.email,
                phone: updatedUser.phone,
              }
            : updatedUser,
        );
      }
    }

    // Notify Header immediately so displayed name stays in sync
    window.dispatchEvent(new Event('freshmart-profile-updated'));

    setSuccessMessage(
      extractMessage(
        responsePayload,
        'Your profile information has been updated successfully.',
      ),
    );
  };

  const memberSince = formatDate(profile?.created_at);
  const lastUpdated = formatDate(profile?.updated_at);
  const avatarInitials = profile?.name ? getInitials(profile.name) : '';

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-teal">
            Account Management
          </p>

          <h2 className="mt-2 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            My Profile
          </h2>

          <p className="mt-2 text-sm text-text-secondary">
            View and manage your personal information.
          </p>
        </div>

        <Link
          href="/super_admin"
          className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-border-subtle bg-card-surface px-5 py-3.5 text-sm font-bold text-brand-teal shadow-sm transition hover:border-brand-teal hover:bg-soft-aqua"
        >
          <ArrowLeft size={18} />

          Back to Dashboard
        </Link>
      </section>

      {/* Success Notification */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-success/20 bg-success-soft px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <CircleCheck
              size={22}
              className="shrink-0 text-success"
            />

            <p className="text-sm font-semibold text-success">
              {successMessage}
            </p>
          </div>

          <button
            type="button"
            aria-label="Dismiss success message"
            onClick={() => setSuccessMessage('')}
            className="rounded-lg p-1 text-success transition hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <section
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center rounded-3xl border border-border-subtle bg-card-surface px-6 py-20 text-center shadow-sm"
        >
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
            <LoaderCircle size={30} className="animate-spin" />
          </div>

          <h3 className="text-lg font-black text-text-heading">
            Loading profile...
          </h3>

          <p className="mt-2 text-sm text-text-secondary">
            Fetching your account details from the database.
          </p>
        </section>
      ) : authError ? (
        <section
          role="alert"
          className="flex flex-col items-center justify-center rounded-3xl border border-border-subtle bg-card-surface px-6 py-16 text-center shadow-sm"
        >
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-error-soft text-error">
            <LockKeyhole size={34} />
          </div>

          <h3 className="text-xl font-black text-text-heading">
            {authError === 'unauthorized'
              ? 'Authentication Required'
              : 'Access Denied'}
          </h3>

          <p className="mt-2 max-w-md text-sm leading-6 text-text-secondary">
            {errorMessage}
          </p>

          {authError === 'unauthorized' && (
            <Link
              href="/login"
              className="mt-5 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
            >
              Go to Login
            </Link>
          )}
        </section>
      ) : !profile ? (
        <section
          role="alert"
          className="flex flex-col items-center justify-center rounded-3xl border border-border-subtle bg-card-surface px-6 py-16 text-center shadow-sm"
        >
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-error-soft text-error">
            <CircleAlert size={34} />
          </div>

          <h3 className="text-xl font-black text-text-heading">
            Unable to load profile
          </h3>

          <p className="mt-2 max-w-md text-sm leading-6 text-text-secondary">
            {errorMessage}
          </p>

          <button
            type="button"
            onClick={fetchProfile}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </section>
      ) : (
        /* Main Profile Layout */
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
          {/* Left Side — Profile Overview Card */}
          <aside>
            <section className="overflow-hidden rounded-3xl border border-border-subtle bg-card-surface shadow-sm">
              {/* Profile Cover */}
              <div className="relative h-32 overflow-hidden bg-text-heading">
                <div
                  aria-hidden="true"
                  className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-brand-aqua/10"
                />

                <div
                  aria-hidden="true"
                  className="absolute -bottom-20 -left-8 h-44 w-44 rounded-full bg-brand-aqua/10"
                />

                <div
                  aria-hidden="true"
                  className="absolute -bottom-12 right-16 h-28 w-28 rounded-full bg-white/5"
                />
              </div>

              {/* Profile Information */}
              <div className="relative px-6 pb-6">
                {/* Profile Avatar */}
                {avatarInitials && (
                  <div className="-mt-14 flex justify-center">
                    <div className="relative">
                      <div className="flex h-28 w-28 items-center justify-center rounded-full border-[5px] border-white bg-soft-aqua text-4xl font-black tracking-tight text-brand-teal shadow-md">
                        {avatarInitials}
                      </div>

                      <div
                        title={roleLabels[profile.role]}
                        className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-4 border-white bg-brand-teal text-white"
                      >
                        <ShieldCheck size={17} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Name and Email */}
                <div className="mt-5 text-center">
                  {profile.name.trim() && (
                    <h2 className="break-words text-2xl font-black tracking-tight text-text-heading">
                      {profile.name}
                    </h2>
                  )}

                  {profile.email.trim() && (
                    <p className="mt-2 break-all text-sm text-text-secondary">
                      {profile.email}
                    </p>
                  )}

                  {/* Role and Status Badges */}
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-soft-aqua px-3 py-1.5 text-xs font-bold text-brand-teal">
                      <ShieldCheck size={14} />

                      {roleLabels[profile.role]}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold capitalize ${
                        statusStyles[profile.account_status]
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          statusDots[profile.account_status]
                        }`}
                      />

                      {profile.account_status}
                    </span>
                  </div>
                </div>

                {/* Account Dates — hidden completely if unavailable */}
                {(memberSince || lastUpdated) && (
                  <div className="mt-7 space-y-5 border-t border-border-subtle pt-6">
                    {memberSince && (
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-page-bg text-brand-teal">
                          <CalendarDays size={20} />
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-text-secondary">
                            Member Since
                          </p>

                          <p className="mt-1 text-sm font-bold text-text-heading">
                            {memberSince}
                          </p>
                        </div>
                      </div>
                    )}

                    {lastUpdated && (
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-page-bg text-brand-teal">
                          <Clock3 size={20} />
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-text-secondary">
                            Last Updated
                          </p>

                          <p className="mt-1 text-sm font-bold text-text-heading">
                            {lastUpdated}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>
          </aside>

          {/* Right Side — Editable Personal Information */}
          <div className="min-w-0">
            <ProfileForm
              key={`${profile.id}-${profile.updated_at}`}
              user={profile}
              onSave={handleSaveProfile}
            />
          </div>
        </div>
      )}
    </div>
  );
}
