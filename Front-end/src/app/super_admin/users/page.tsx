'use client';

import Link from 'next/link';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  Search,
  UserPlus,
  Users,
  UserCheck,
  UserX,
  ShieldCheck,
  RotateCcw,
  CircleCheck,
  CircleAlert,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  X,
} from 'lucide-react';

import UserTable from '@/components/super_admin/UserTable';
import UserActionsDropdown from '@/components/super_admin/UserActionsDropdown';
import UserEditModal from '@/components/super_admin/UserEditModal';
import Pagination from '@/components/super_admin/Pagination';
import RoleUpdateModal from '@/components/super_admin/RoleUpdateModal';
import StatusUpdateModal from '@/components/super_admin/StatusUpdateModal';
import DeleteUserModal from '@/components/super_admin/DeleteUserModal';
import BanDetailsModal from '@/components/super_admin/BanDetailsModal';

import type {
  User,
  UserRole,
  AccountStatus,
  BanStatusPayload,
} from '@/lib/super-admin-types';

type AuthErrorType = 'unauthorized' | 'forbidden' | null;

const VALID_ROLES = new Set<UserRole>(['customer', 'admin', 'super_admin']);
const VALID_STATUSES = new Set<AccountStatus>(['active', 'inactive', 'banned']);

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

  const phone = typeof record.phone === 'string' ? record.phone : '';
  const createdAt =
    typeof record.created_at === 'string' ? record.created_at : '';
  const updatedAt =
    typeof record.updated_at === 'string' ? record.updated_at : '';

  return {
    id,
    name: name || email,
    email,
    phone,
    role: role as UserRole,
    account_status: accountStatus as AccountStatus,
    created_at: createdAt,
    updated_at: updatedAt,
    ban_reason:
      typeof record.ban_reason === 'string' ? record.ban_reason : null,
    ban_details:
      typeof record.ban_details === 'string' ? record.ban_details : null,
    banned_by:
      typeof record.banned_by === 'string' ? record.banned_by : null,
    banned_by_name:
      typeof record.banned_by_name === 'string' ? record.banned_by_name : null,
    banned_at:
      typeof record.banned_at === 'string' ? record.banned_at : null,
  };
}

async function readApiJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function fetchUsersFromApi(): Promise<{
  users: User[];
  authError: AuthErrorType;
  error: string;
}> {
  const response = await fetch('/api/users', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });

  const payload = await readApiJson(response);

  if (response.status === 401) {
    return {
      users: [],
      authError: 'unauthorized',
      error: extractMessage(
        payload,
        'Your session has expired. Please log in as a Super Admin.',
      ),
    };
  }

  if (response.status === 403) {
    return {
      users: [],
      authError: 'forbidden',
      error: extractMessage(
        payload,
        'You do not have permission to manage users. Super Admin access is required.',
      ),
    };
  }

  if (!response.ok) {
    return {
      users: [],
      authError: null,
      error: extractMessage(
        payload,
        'Unable to load users from the database.',
      ),
    };
  }

  const rawList = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === 'object' &&
        'users' in payload &&
        Array.isArray((payload as { users?: unknown }).users)
      ? ((payload as { users: unknown[] }).users)
      : null;

  if (!rawList) {
    return {
      users: [],
      authError: null,
      error: 'Received an unexpected response format from the server.',
    };
  }

  const normalized = rawList
    .map(normalizeUser)
    .filter((user): user is User => user !== null);

  return {
    users: normalized,
    authError: null,
    error: '',
  };
}

export default function ManageUsersPage() {
  // Real user data from PostgreSQL via NestJS backend
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUserId] = useState('');

  // Loading & auth states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorType>(null);
  const [loadError, setLoadError] = useState('');

  // Search and filters
  const [search, setSearch] = useState('');

  const [roleFilter, setRoleFilter] =
    useState<UserRole | 'all'>('all');

  const [statusFilter, setStatusFilter] =
    useState<AccountStatus | 'all'>('all');

  // Pagination
  const [currentPage, setCurrentPage] =
    useState(1);

  const [itemsPerPage, setItemsPerPage] =
    useState(5);

  // Edit user
  const [selectedUser, setSelectedUser] =
    useState<User | null>(null);

  // Role management
  const [roleAction, setRoleAction] = useState<{
    user: User;
    targetRole: 'customer' | 'admin';
  } | null>(null);

  // Account status management
  const [statusAction, setStatusAction] = useState<{
    user: User;
    targetStatus: AccountStatus;
  } | null>(null);

  // User deletion
  const [deleteUser, setDeleteUser] =
    useState<User | null>(null);

  // Ban details viewer
  const [banDetailsUser, setBanDetailsUser] =
    useState<User | null>(null);

  // Feedback
  const [successMessage, setSuccessMessage] =
    useState('');

  const [errorMessage, setErrorMessage] =
    useState('');

  const clearNotifications = () => {
    setSuccessMessage('');
    setErrorMessage('');
  };

  // Load authenticated profile and real users on mount
  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      try {
        const [meResponse, usersResult] = await Promise.all([
          fetch('/api/users/me', {
            method: 'GET',
            credentials: 'include',
            cache: 'no-store',
          }),
          fetchUsersFromApi(),
        ]);

        if (!active) return;

        if (meResponse.ok) {
          const mePayload = await readApiJson(meResponse);
          const meUser = normalizeUser(mePayload);
          if (meUser) {
            setCurrentUserId(meUser.id);
          }
        }

        setAuthError(usersResult.authError);
        setLoadError(usersResult.error);
        setUsers(usersResult.users);
      } catch {
        if (!active) return;
        setUsers([]);
        setLoadError(
          'Unable to connect to the server. Please check that the backend is running and try again.',
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  // Re-fetch real users from database without full page reload
  const refreshUsers = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setRefreshing(true);
    }

    try {
      const usersResult = await fetchUsersFromApi();

      setAuthError(usersResult.authError);
      setLoadError(usersResult.error);

      if (!usersResult.error && !usersResult.authError) {
        setUsers(usersResult.users);
      } else if (usersResult.authError) {
        setUsers([]);
      }
    } catch {
      setLoadError(
        'Unable to connect to the server. Please try again.',
      );
    } finally {
      if (showSpinner) {
        setRefreshing(false);
      }
    }
  }, []);

  const handleRetryLoad = async () => {
    setLoading(true);
    setLoadError('');
    setAuthError(null);
    clearNotifications();

    try {
      const [meResponse, usersResult] = await Promise.all([
        fetch('/api/users/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        }),
        fetchUsersFromApi(),
      ]);

      if (meResponse.ok) {
        const mePayload = await readApiJson(meResponse);
        const meUser = normalizeUser(mePayload);
        if (meUser) {
          setCurrentUserId(meUser.id);
        }
      }

      setAuthError(usersResult.authError);
      setLoadError(usersResult.error);
      setUsers(usersResult.users);
    } catch {
      setUsers([]);
      setLoadError(
        'Unable to connect to the server. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  // Dashboard statistics computed from real database records
  const statistics = useMemo(() => {
    return [
      {
        title: 'Total Users',
        value: users.length,
        icon: Users,
        style: 'bg-soft-aqua text-brand-teal',
      },
      {
        title: 'Active Users',
        value: users.filter(
          (user) => user.account_status === 'active'
        ).length,
        icon: UserCheck,
        style: 'bg-success-soft text-success',
      },
      {
        title: 'Inactive Users',
        value: users.filter(
          (user) => user.account_status === 'inactive'
        ).length,
        icon: ShieldCheck,
        style: 'bg-warning-soft text-warning',
      },
      {
        title: 'Banned Users',
        value: users.filter(
          (user) => user.account_status === 'banned'
        ).length,
        icon: UserX,
        style: 'bg-error-soft text-error',
      },
    ];
  }, [users]);

  // Search and filter users
  const filteredUsers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return users.filter((user) => {
      const matchesSearch =
        keyword === '' ||
        user.name.toLowerCase().includes(keyword) ||
        user.email.toLowerCase().includes(keyword) ||
        user.phone.toLowerCase().includes(keyword);

      const matchesRole =
        roleFilter === 'all' ||
        user.role === roleFilter;

      const matchesStatus =
        statusFilter === 'all' ||
        user.account_status === statusFilter;

      return (
        matchesSearch &&
        matchesRole &&
        matchesStatus
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  // Pagination calculation
  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / itemsPerPage)
  );

  const safeCurrentPage = Math.min(
    currentPage,
    totalPages
  );

  const startIndex =
    (safeCurrentPage - 1) * itemsPerPage;

  const currentUsers = filteredUsers.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const hasFilters =
    search.trim() !== '' ||
    roleFilter !== 'all' ||
    statusFilter !== 'all';

  // Reset all filters
  const handleClearFilters = () => {
    setSearch('');
    setRoleFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  // Open edit modal
  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    clearNotifications();
  };

  // Validate protection before opening role modal
  const handleOpenRoleAction = (
    user: User,
    targetRole: 'customer' | 'admin'
  ) => {
    clearNotifications();

    if (currentUserId && user.id === currentUserId) {
      setErrorMessage('You cannot change your own role.');
      return;
    }

    if (user.role === 'super_admin') {
      setErrorMessage(
        'Super Admin accounts are protected and cannot be demoted.'
      );
      return;
    }

    if (user.account_status === 'banned') {
      setErrorMessage(
        'Banned accounts cannot have their role changed. Unban the user first.'
      );
      return;
    }

    setRoleAction({ user, targetRole });
  };

  // Validate protection before opening status modal
  const handleOpenStatusAction = (
    user: User,
    targetStatus: AccountStatus
  ) => {
    clearNotifications();

    if (currentUserId && user.id === currentUserId) {
      setErrorMessage(
        'You cannot perform restricted actions on your own account.'
      );
      return;
    }

    if (user.role === 'super_admin') {
      setErrorMessage(
        'Super Admin accounts are protected and cannot be banned or deactivated.'
      );
      return;
    }

    setStatusAction({ user, targetStatus });
  };

  // Validate protection before opening delete modal
  const handleOpenDeleteAction = (user: User) => {
    clearNotifications();

    if (currentUserId && user.id === currentUserId) {
      setErrorMessage('You cannot delete your own account.');
      return;
    }

    if (user.role === 'super_admin') {
      setErrorMessage(
        'Super Admin accounts are protected and cannot be deleted or deactivated.'
      );
      return;
    }

    setDeleteUser(user);
  };

  // Save updated user via NestJS PATCH /users/:id
  const handleSaveUser = async (
    updatedUser: User
  ) => {
    const body: {
      name: string;
      email: string;
      phone?: string;
    } = {
      name: updatedUser.name.trim(),
      email: updatedUser.email.trim(),
    };

    if (updatedUser.phone.trim() !== '') {
      body.phone = updatedUser.phone.trim();
    }

    const response = await fetch(
      `/api/users/${encodeURIComponent(updatedUser.id)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(body),
      },
    );

    const payload = await readApiJson(response);

    if (!response.ok) {
      throw new Error(
        extractMessage(payload, 'Unable to update user information.'),
      );
    }

    setSelectedUser(null);
    setErrorMessage('');
    setSuccessMessage(
      extractMessage(
        payload,
        `${updatedUser.name}'s information was updated successfully.`,
      ),
    );

    await refreshUsers(true);
  };

  // Update user role via NestJS PATCH /users/:id/role
  const handleUpdateRole = async (
    updatedUser: User
  ) => {
    const targetUser = users.find(
      (user) => user.id === updatedUser.id
    );

    if (!targetUser) {
      throw new Error('User not found.');
    }

    if (currentUserId && targetUser.id === currentUserId) {
      throw new Error('You cannot change your own role.');
    }

    if (targetUser.role === 'super_admin') {
      throw new Error(
        'Super Admin accounts are protected and cannot be demoted.'
      );
    }

    if (updatedUser.role === 'super_admin') {
      throw new Error(
        'Assigning the Super Admin role is not permitted here.'
      );
    }

    if (targetUser.account_status === 'banned') {
      throw new Error(
        'Banned accounts cannot have their role changed. Unban the user first.'
      );
    }

    const response = await fetch(
      `/api/users/${encodeURIComponent(targetUser.id)}/role`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ role: updatedUser.role }),
      },
    );

    const payload = await readApiJson(response);

    if (!response.ok) {
      throw new Error(
        extractMessage(payload, 'Unable to update user role.'),
      );
    }

    setRoleAction(null);
    setErrorMessage('');

    const roleLabels: Record<UserRole, string> = {
      customer: 'Customer',
      admin: 'Admin',
      super_admin: 'Super Admin',
    };

    setSuccessMessage(
      extractMessage(
        payload,
        `${targetUser.name}'s role was changed to ${
          roleLabels[updatedUser.role]
        } successfully.`,
      ),
    );

    await refreshUsers(true);
  };

  // Update account status via NestJS PATCH /users/:id/status
  const handleUpdateStatus = async (
    updatedUser: User,
    banPayload?: BanStatusPayload,
  ) => {
    const targetUser = users.find(
      (user) => user.id === updatedUser.id
    );

    if (!targetUser) {
      throw new Error('User not found.');
    }

    if (currentUserId && targetUser.id === currentUserId) {
      throw new Error('You cannot change your own account status.');
    }

    if (targetUser.role === 'super_admin') {
      throw new Error(
        'Super Admin accounts are protected and cannot be banned or deactivated.'
      );
    }

    if (targetUser.account_status === updatedUser.account_status) {
      throw new Error('No status change was selected.');
    }

    const previousStatus = targetUser.account_status;

    const requestBody: {
      account_status: AccountStatus;
      ban_reason?: string;
      ban_details?: string;
    } = {
      account_status: updatedUser.account_status,
    };

    if (updatedUser.account_status === 'banned' && banPayload) {
      if (banPayload.ban_reason) {
        requestBody.ban_reason = banPayload.ban_reason;
      }
      if (banPayload.ban_details) {
        requestBody.ban_details = banPayload.ban_details;
      }
    }

    const response = await fetch(
      `/api/users/${encodeURIComponent(targetUser.id)}/status`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(requestBody),
      },
    );

    const payload = await readApiJson(response);

    if (!response.ok) {
      throw new Error(
        extractMessage(payload, 'Unable to update account status.'),
      );
    }

    setStatusAction(null);
    setErrorMessage('');

    const fallbackMessage =
      previousStatus === 'banned' && updatedUser.account_status === 'active'
        ? `${targetUser.name} was unbanned and their account is now active.`
        : updatedUser.account_status === 'active'
          ? `${targetUser.name}'s account was activated successfully.`
          : updatedUser.account_status === 'inactive'
            ? `${targetUser.name}'s account was deactivated successfully.`
            : `${targetUser.name}'s account was banned successfully.`;

    setSuccessMessage(extractMessage(payload, fallbackMessage));

    await refreshUsers(true);
  };

  // Delete or deactivate user via NestJS DELETE /users/:id
  // Backend checks real PostgreSQL order history and deactivates if orders exist.
  const handleDeleteUser = async (
    userToDelete: User
  ) => {
    const targetUser = users.find(
      (user) => user.id === userToDelete.id
    );

    if (!targetUser) {
      throw new Error('User not found.');
    }

    if (currentUserId && targetUser.id === currentUserId) {
      throw new Error('You cannot delete your own account.');
    }

    if (targetUser.role === 'super_admin') {
      throw new Error(
        'Super Admin accounts are protected and cannot be deleted or deactivated.'
      );
    }

    const response = await fetch(
      `/api/users/${encodeURIComponent(targetUser.id)}`,
      {
        method: 'DELETE',
        credentials: 'include',
      },
    );

    const payload = await readApiJson(response);

    if (!response.ok) {
      throw new Error(
        extractMessage(payload, 'Unable to delete or deactivate user.'),
      );
    }

    setDeleteUser(null);
    setErrorMessage('');
    setSuccessMessage(
      extractMessage(
        payload,
        `${targetUser.name}'s request was processed successfully.`,
      ),
    );

    await refreshUsers(true);
  };

  const selectStyle =
    'w-full cursor-pointer rounded-xl border border-border-subtle bg-page-bg px-4 py-3 text-sm font-semibold text-text-heading outline-none transition focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua';

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-teal">
            User Administration
          </p>

          <h2 className="mt-2 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            User Management
          </h2>

          <p className="mt-2 text-sm text-text-secondary">
            View, search and manage registered user accounts.
          </p>
        </div>

        <Link
          href="/super_admin/create-admin"
          className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-teal-hover hover:shadow-md"
        >
          <UserPlus size={18} />

          Create Admin
        </Link>
      </section>

      {/* Success Message */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-success/20 bg-success-soft px-5 py-4"
        >
          <div className="flex items-center gap-3 text-success">
            <CircleCheck
              size={21}
              className="shrink-0"
            />

            <p className="text-sm font-semibold">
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

      {/* Error Message */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-error-border bg-error-soft px-5 py-4"
        >
          <div className="flex items-center gap-3 text-error">
            <CircleAlert
              size={21}
              className="shrink-0"
            />

            <p className="text-sm font-semibold">
              {errorMessage}
            </p>
          </div>

          <button
            type="button"
            aria-label="Dismiss error message"
            onClick={() => setErrorMessage('')}
            className="rounded-lg p-1 text-error transition hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Account Statistics */}
      <section
        aria-label="Account statistics"
        className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4"
      >
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-3xl border border-border-subtle bg-card-surface p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${item.style}`}
                >
                  <Icon size={23} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-text-secondary">
                    {item.title}
                  </p>

                  <p className="mt-1 text-2xl font-black text-text-heading sm:text-3xl">
                    {loading || authError || (loadError && users.length === 0)
                      ? '—'
                      : item.value}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* User Management Container */}
      <section className="overflow-hidden rounded-3xl border border-border-subtle bg-card-surface shadow-sm">
        {loading ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col items-center justify-center px-6 py-20 text-center"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
              <LoaderCircle size={30} className="animate-spin" />
            </div>

            <h3 className="text-lg font-black text-text-heading">
              Loading users...
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              Fetching registered accounts from the database.
            </p>
          </div>
        ) : authError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center px-6 py-16 text-center"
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
              {loadError}
            </p>

            {authError === 'unauthorized' && (
              <Link
                href="/login"
                className="mt-5 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
              >
                Go to Login
              </Link>
            )}
          </div>
        ) : loadError && users.length === 0 ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center px-6 py-16 text-center"
          >
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-error-soft text-error">
              <CircleAlert size={34} />
            </div>

            <h3 className="text-xl font-black text-text-heading">
              Unable to load users
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-text-secondary">
              {loadError}
            </p>

            <button
              type="button"
              onClick={handleRetryLoad}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
            >
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* Search and Filters */}
            <div className="space-y-5 p-5 sm:p-6">
              {loadError && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-error-border bg-error-soft px-4 py-3 text-error"
                >
                  <div className="flex items-center gap-2.5 text-sm font-semibold">
                    <CircleAlert size={18} className="shrink-0" />
                    <span>{loadError}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => refreshUsers(true)}
                    className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold underline transition hover:bg-white"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-black text-text-heading">
                    All Users
                  </h2>

                  <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                    {filteredUsers.length}
                  </span>

                  {refreshing && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary"
                    >
                      <LoaderCircle size={14} className="animate-spin text-brand-teal" />
                      Syncing...
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="flex items-center gap-2 text-sm font-bold text-brand-teal transition hover:text-brand-teal-hover"
                    >
                      <RotateCcw size={16} />

                      Clear Filters
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => refreshUsers(true)}
                    disabled={refreshing}
                    aria-label="Refresh users list"
                    title="Refresh users from database"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-page-bg px-3 py-2 text-xs font-bold text-text-secondary transition hover:border-brand-teal/40 hover:bg-soft-aqua hover:text-brand-teal disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      size={14}
                      className={refreshing ? 'animate-spin' : ''}
                    />
                    Refresh
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_180px_180px]">
                {/* Search Input */}
                <div className="relative sm:col-span-2 xl:col-span-1">
                  <Search
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                  />

                  <input
                    type="text"
                    aria-label="Search users"
                    placeholder="Search by name, email or phone..."
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full rounded-xl border border-border-subtle bg-page-bg py-3 pl-11 pr-11 text-sm text-text-heading outline-none transition placeholder:text-text-secondary/60 focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua"
                  />

                  {search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => {
                        setSearch('');
                        setCurrentPage(1);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-text-secondary transition hover:bg-soft-aqua hover:text-brand-teal"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>

                {/* Role Filter */}
                <select
                  aria-label="Filter by role"
                  value={roleFilter}
                  onChange={(event) => {
                    setRoleFilter(
                      event.target.value as UserRole | 'all'
                    );

                    setCurrentPage(1);
                  }}
                  className={selectStyle}
                >
                  <option value="all">All Roles</option>

                  <option value="customer">Customer</option>

                  <option value="admin">Admin</option>

                  <option value="super_admin">
                    Super Admin
                  </option>
                </select>

                {/* Status Filter */}
                <select
                  aria-label="Filter by account status"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(
                      event.target.value as AccountStatus | 'all'
                    );

                    setCurrentPage(1);
                  }}
                  className={selectStyle}
                >
                  <option value="all">All Statuses</option>

                  <option value="active">Active</option>

                  <option value="inactive">Inactive</option>

                  <option value="banned">Banned</option>
                </select>
              </div>

              {/* Search Result Information */}
              {hasFilters && (
                <p
                  aria-live="polite"
                  className="text-sm text-text-secondary"
                >
                  Found{' '}
                  <span className="font-bold text-brand-teal">
                    {filteredUsers.length}
                  </span>{' '}
                  matching{' '}
                  {filteredUsers.length === 1
                    ? 'user'
                    : 'users'}
                </p>
              )}
            </div>

            {/* User Table */}
            <UserTable
              users={currentUsers}
              onEdit={handleEditUser}
              onClearFilters={handleClearFilters}
              hasFilters={hasFilters}
              renderActions={(user) => (
                <UserActionsDropdown
                  user={user}
                  isCurrentUser={
                    Boolean(currentUserId) && user.id === currentUserId
                  }
                  onMakeAdmin={(selected) =>
                    handleOpenRoleAction(selected, 'admin')
                  }
                  onMakeCustomer={(selected) =>
                    handleOpenRoleAction(selected, 'customer')
                  }
                  onBan={(selected) =>
                    handleOpenStatusAction(selected, 'banned')
                  }
                  onUnban={(selected) =>
                    handleOpenStatusAction(selected, 'active')
                  }
                  onViewBanDetails={(selected) => {
                    clearNotifications();
                    setBanDetailsUser(selected);
                  }}
                  onActivate={(selected) =>
                    handleOpenStatusAction(selected, 'active')
                  }
                  onDeactivate={(selected) =>
                    handleOpenStatusAction(selected, 'inactive')
                  }
                  onDelete={handleOpenDeleteAction}
                />
              )}
            />

            {/* Pagination */}
            {filteredUsers.length > 0 && (
              <Pagination
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                totalItems={filteredUsers.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={(value) => {
                  setItemsPerPage(value);
                  setCurrentPage(1);
                }}
              />
            )}
          </>
        )}
      </section>

      {/* Edit User Modal */}
      {selectedUser && (
        <UserEditModal
          key={selectedUser.id}
          user={selectedUser}
          users={users}
          onClose={() => setSelectedUser(null)}
          onSave={handleSaveUser}
        />
      )}

      {/* Update Role Modal */}
      {roleAction && (
        <RoleUpdateModal
          key={`${roleAction.user.id}-${roleAction.targetRole}`}
          user={roleAction.user}
          users={users}
          currentUserId={currentUserId}
          targetRole={roleAction.targetRole}
          onClose={() => setRoleAction(null)}
          onSave={handleUpdateRole}
        />
      )}

      {/* Update Account Status Modal */}
      {statusAction && (
        <StatusUpdateModal
          key={`${statusAction.user.id}-${statusAction.targetStatus}`}
          user={statusAction.user}
          users={users}
          currentUserId={currentUserId}
          targetStatus={statusAction.targetStatus}
          onClose={() => setStatusAction(null)}
          onSave={handleUpdateStatus}
        />
      )}

      {/* Delete User Modal */}
      {deleteUser && (
        <DeleteUserModal
          key={deleteUser.id}
          user={deleteUser}
          users={users}
          currentUserId={currentUserId}
          hasOrders={null}
          onClose={() => setDeleteUser(null)}
          onDelete={handleDeleteUser}
        />
      )}

      {/* Ban Details Modal */}
      {banDetailsUser && (
        <BanDetailsModal
          key={banDetailsUser.id}
          user={banDetailsUser}
          onClose={() => setBanDetailsUser(null)}
          onUnban={(userToUnban) => {
            setBanDetailsUser(null);
            handleOpenStatusAction(userToUnban, 'active');
          }}
        />
      )}
    </div>
  );
}
