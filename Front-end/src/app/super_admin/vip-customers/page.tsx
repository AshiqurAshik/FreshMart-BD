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
  Crown,
  Users,
  UserPlus,
  UserRound,
  RotateCcw,
  RefreshCw,
  CircleCheck,
  CircleAlert,
  LockKeyhole,
  Phone,
  X,
  LoaderCircle,
} from 'lucide-react';

import Pagination from '@/components/super_admin/Pagination';
import VipConfirmModal from '@/components/super_admin/VipConfirmModal';
import CreateVipCustomerModal from '@/components/super_admin/CreateVipCustomerModal';

import { formatCurrency } from '@/lib/super-admin-analytics-data';

import type {
  AccountStatus,
  UserRole,
  VipCustomer,
  VipCustomerStats,
} from '@/lib/super-admin-types';

type MembershipFilter = 'all' | 'vip' | 'regular';
type SortOption = 'newest' | 'spent_desc' | 'orders_desc';
type AuthErrorType = 'unauthorized' | 'forbidden' | null;

const VALID_STATUSES = new Set<AccountStatus>(['active', 'inactive', 'banned']);

const getInitials = (name: string) => {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();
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

function normalizeCustomer(raw: unknown): VipCustomer | null {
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
    role !== 'customer' ||
    typeof accountStatus !== 'string' ||
    !VALID_STATUSES.has(accountStatus as AccountStatus)
  ) {
    return null;
  }

  return {
    id,
    name: name || email,
    email,
    phone: typeof record.phone === 'string' ? record.phone : '',
    role: role as UserRole,
    account_status: accountStatus as AccountStatus,
    is_vip: Boolean(record.is_vip),
    total_orders: Number(record.total_orders) || 0,
    total_spent: Number(record.total_spent) || 0,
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

async function fetchVipCustomersFromApi(): Promise<{
  customers: VipCustomer[];
  statistics: VipCustomerStats;
  authError: AuthErrorType;
  error: string;
}> {
  const emptyStats: VipCustomerStats = {
    totalCustomers: 0,
    vipCustomers: 0,
    regularCustomers: 0,
  };

  const response = await fetch('/api/users/vip-customers', {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });

  const payload = await readApiJson(response);

  if (response.status === 401) {
    return {
      customers: [],
      statistics: emptyStats,
      authError: 'unauthorized',
      error: extractMessage(
        payload,
        'Your session has expired. Please log in as a Super Admin.',
      ),
    };
  }

  if (response.status === 403) {
    return {
      customers: [],
      statistics: emptyStats,
      authError: 'forbidden',
      error: extractMessage(
        payload,
        'You do not have permission to manage VIP customers. Super Admin access is required.',
      ),
    };
  }

  if (!response.ok) {
    return {
      customers: [],
      statistics: emptyStats,
      authError: null,
      error: extractMessage(
        payload,
        'Unable to load VIP customers from the database.',
      ),
    };
  }

  const rawCustomers =
    payload &&
    typeof payload === 'object' &&
    'customers' in payload &&
    Array.isArray((payload as { customers?: unknown }).customers)
      ? ((payload as { customers: unknown[] }).customers)
      : null;

  if (!rawCustomers) {
    return {
      customers: [],
      statistics: emptyStats,
      authError: null,
      error: 'Received an unexpected response format from the server.',
    };
  }

  const customers = rawCustomers
    .map(normalizeCustomer)
    .filter((customer): customer is VipCustomer => customer !== null);

  const vipCount = customers.filter((c) => c.is_vip).length;

  return {
    customers,
    statistics: {
      totalCustomers: customers.length,
      vipCustomers: vipCount,
      regularCustomers: customers.length - vipCount,
    },
    authError: null,
    error: '',
  };
}

export default function VipCustomersPage() {
  const [customers, setCustomers] = useState<VipCustomer[]>([]);
  const [stats, setStats] = useState<VipCustomerStats>({
    totalCustomers: 0,
    vipCustomers: 0,
    regularCustomers: 0,
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorType>(null);
  const [loadError, setLoadError] = useState('');

  // Search, filter, sort & pagination
  const [search, setSearch] = useState('');
  const [membershipFilter, setMembershipFilter] =
    useState<MembershipFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);

  // Confirmation modal
  const [pendingAction, setPendingAction] = useState<{
    customer: VipCustomer;
    targetIsVip: boolean;
  } | null>(null);

  // Create VIP Customer modal
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Feedback
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const clearNotifications = () => {
    setSuccessMessage('');
    setErrorMessage('');
  };

  // Load real customers on mount
  useEffect(() => {
    let active = true;

    async function loadInitial() {
      try {
        const result = await fetchVipCustomersFromApi();
        if (!active) return;

        setAuthError(result.authError);
        setLoadError(result.error);
        setCustomers(result.customers);
        setStats(result.statistics);
      } catch {
        if (!active) return;
        setCustomers([]);
        setLoadError(
          'Unable to connect to the server. Please check that the backend is running and try again.',
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitial();

    return () => {
      active = false;
    };
  }, []);

  const refreshCustomers = useCallback(async () => {
    setRefreshing(true);

    try {
      const result = await fetchVipCustomersFromApi();
      setAuthError(result.authError);
      setLoadError(result.error);

      if (!result.error && !result.authError) {
        setCustomers(result.customers);
        setStats(result.statistics);
      } else if (result.authError) {
        setCustomers([]);
      }
    } catch {
      setLoadError('Unable to connect to the server. Please try again.');
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleRetryLoad = async () => {
    setLoading(true);
    setLoadError('');
    setAuthError(null);
    clearNotifications();

    try {
      const result = await fetchVipCustomersFromApi();
      setAuthError(result.authError);
      setLoadError(result.error);
      setCustomers(result.customers);
      setStats(result.statistics);
    } catch {
      setCustomers([]);
      setLoadError('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Filter & sort customers
  const filteredCustomers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const filtered = customers.filter((customer) => {
      const matchesSearch =
        keyword === '' ||
        customer.name.toLowerCase().includes(keyword) ||
        customer.email.toLowerCase().includes(keyword) ||
        customer.phone.toLowerCase().includes(keyword);

      const matchesMembership =
        membershipFilter === 'all' ||
        (membershipFilter === 'vip' ? customer.is_vip : !customer.is_vip);

      return matchesSearch && matchesMembership;
    });

    const sorted = [...filtered];

    if (sortBy === 'spent_desc') {
      sorted.sort((a, b) => b.total_spent - a.total_spent);
    } else if (sortBy === 'orders_desc') {
      sorted.sort((a, b) => b.total_orders - a.total_orders);
    }

    return sorted;
  }, [customers, search, membershipFilter, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / itemsPerPage),
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * itemsPerPage;
  const currentCustomers = filteredCustomers.slice(
    startIndex,
    startIndex + itemsPerPage,
  );

  const hasFilters =
    search.trim() !== '' || membershipFilter !== 'all' || sortBy !== 'newest';

  const handleClearFilters = () => {
    setSearch('');
    setMembershipFilter('all');
    setSortBy('newest');
    setCurrentPage(1);
  };

  const handleConfirmVipChange = async (
    customer: VipCustomer,
    targetIsVip: boolean,
  ) => {
    const response = await fetch(
      `/api/users/${encodeURIComponent(customer.id)}/vip`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ is_vip: targetIsVip }),
      },
    );

    const payload = await readApiJson(response);

    if (!response.ok) {
      throw new Error(
        extractMessage(payload, 'Unable to update VIP membership.'),
      );
    }

    setPendingAction(null);
    setErrorMessage('');
    setSuccessMessage(
      extractMessage(
        payload,
        targetIsVip
          ? `${customer.name} has been upgraded to VIP Customer.`
          : `${customer.name} has been moved back to Regular Customer.`,
      ),
    );

    await refreshCustomers();
  };

  const handleCreateVipCustomer = async (formPayload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    const response = await fetch('/api/users/vip-customers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(formPayload),
    });

    const payload = await readApiJson(response);

    if (!response.ok) {
      throw new Error(
        extractMessage(payload, 'Unable to create VIP Customer account.'),
      );
    }

    setShowCreateModal(false);
    setErrorMessage('');
    setSuccessMessage(
      extractMessage(
        payload,
        `VIP Customer account for ${formPayload.name} created successfully.`,
      ),
    );

    await refreshCustomers();
  };

  const statisticsCards = [
    {
      title: 'Total Customers',
      value: stats.totalCustomers,
      icon: Users,
      style: 'bg-soft-aqua text-brand-teal',
    },
    {
      title: 'VIP Customers',
      value: stats.vipCustomers,
      icon: Crown,
      style: 'bg-warning-soft text-warning',
    },
    {
      title: 'Regular Customers',
      value: stats.regularCustomers,
      icon: UserRound,
      style: 'bg-page-bg text-text-secondary',
    },
  ];

  const selectStyle =
    'w-full cursor-pointer rounded-xl border border-border-subtle bg-page-bg px-4 py-3 text-sm font-semibold text-text-heading outline-none transition focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua';

  const renderMembershipBadge = (customer: VipCustomer) =>
    customer.is_vip ? (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-warning-soft px-3 py-1.5 text-xs font-bold text-warning">
        <Crown size={14} className="shrink-0" />
        VIP
      </span>
    ) : (
      <span className="inline-flex items-center whitespace-nowrap rounded-full border border-border-subtle bg-page-bg px-3 py-1.5 text-xs font-bold text-text-secondary">
        Regular
      </span>
    );

  const renderActionButton = (customer: VipCustomer) => {
    if (customer.is_vip) {
      return (
        <button
          type="button"
          onClick={() => {
            clearNotifications();
            setPendingAction({ customer, targetIsVip: false });
          }}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-error-soft px-3.5 py-2.5 text-xs font-bold text-error transition hover:bg-error hover:text-white"
        >
          Remove VIP
        </button>
      );
    }

    const isIneligible = customer.account_status !== 'active';
    const disabledReason =
      customer.account_status === 'banned'
        ? 'Banned customers cannot receive VIP membership'
        : 'Inactive customers cannot receive VIP membership';

    return (
      <button
        type="button"
        disabled={isIneligible}
        title={isIneligible ? disabledReason : 'Assign VIP membership'}
        onClick={() => {
          if (isIneligible) return;
          clearNotifications();
          setPendingAction({ customer, targetIsVip: true });
        }}
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
          isIneligible
            ? 'cursor-not-allowed border border-border-subtle bg-page-bg text-text-secondary/50'
            : 'bg-brand-teal text-white hover:bg-brand-teal-hover'
        }`}
      >
        <Crown size={14} />
        Make VIP
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-teal">
            Customer Membership
          </p>

          <h2 className="mt-2 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            VIP Customer Management
          </h2>

          <p className="mt-2 text-sm text-text-secondary">
            Manage VIP membership for registered customers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            clearNotifications();
            setShowCreateModal(true);
          }}
          className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-teal-hover hover:shadow-md"
        >
          <UserPlus size={18} />
          Create VIP Customer
        </button>
      </section>

      {/* Success Message */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-success/20 bg-success-soft px-5 py-4"
        >
          <div className="flex items-center gap-3 text-success">
            <CircleCheck size={21} className="shrink-0" />
            <p className="text-sm font-semibold">{successMessage}</p>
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
            <CircleAlert size={21} className="shrink-0" />
            <p className="text-sm font-semibold">{errorMessage}</p>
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

      {/* Statistics Cards */}
      <section
        aria-label="Customer membership statistics"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-5"
      >
        {statisticsCards.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center gap-4">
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
                    {loading || authError || (loadError && customers.length === 0)
                      ? '—'
                      : item.value.toLocaleString('en-BD')}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Customer List Container */}
      <section className="overflow-hidden rounded-3xl border border-border-subtle bg-card-surface shadow-sm">
        {loading ? (
          <div
            role="status"
            aria-live="polite"
            className="space-y-4 p-6"
          >
            <div className="h-10 w-56 animate-pulse rounded-xl bg-border-subtle/70" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="h-11 animate-pulse rounded-xl bg-border-subtle/60" />
              <div className="h-11 animate-pulse rounded-xl bg-border-subtle/60" />
              <div className="h-11 animate-pulse rounded-xl bg-border-subtle/60" />
            </div>
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="h-16 animate-pulse rounded-2xl bg-page-bg"
              />
            ))}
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
        ) : loadError && customers.length === 0 ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center px-6 py-16 text-center"
          >
            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-error-soft text-error">
              <CircleAlert size={34} />
            </div>

            <h3 className="text-xl font-black text-text-heading">
              Unable to load customers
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
            {/* Search, Filter & Sort */}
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
                    onClick={refreshCustomers}
                    className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold underline transition hover:bg-white"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-black text-text-heading">
                    Registered Customers
                  </h2>

                  <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                    {filteredCustomers.length}
                  </span>

                  {refreshing && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                      <LoaderCircle
                        size={14}
                        className="animate-spin text-brand-teal"
                      />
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
                    onClick={refreshCustomers}
                    disabled={refreshing}
                    aria-label="Refresh customers"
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

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_190px_190px]">
                {/* Search */}
                <div className="relative sm:col-span-2 xl:col-span-1">
                  <Search
                    size={19}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                  />

                  <input
                    type="text"
                    aria-label="Search customers"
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

                {/* Membership Filter */}
                <select
                  aria-label="Filter by membership"
                  value={membershipFilter}
                  onChange={(event) => {
                    setMembershipFilter(event.target.value as MembershipFilter);
                    setCurrentPage(1);
                  }}
                  className={selectStyle}
                >
                  <option value="all">All Customers</option>
                  <option value="vip">VIP Customers</option>
                  <option value="regular">Regular Customers</option>
                </select>

                {/* Sort */}
                <select
                  aria-label="Sort customers"
                  value={sortBy}
                  onChange={(event) => {
                    setSortBy(event.target.value as SortOption);
                    setCurrentPage(1);
                  }}
                  className={selectStyle}
                >
                  <option value="newest">Newest First</option>
                  <option value="spent_desc">Highest Spending</option>
                  <option value="orders_desc">Most Orders</option>
                </select>
              </div>
            </div>

            {/* Empty State */}
            {currentCustomers.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
                  <Crown size={34} />
                </div>

                <h3 className="text-xl font-black text-text-heading">
                  No customers found
                </h3>

                <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
                  {hasFilters
                    ? 'Try a different search keyword or change your filters.'
                    : 'There are no registered customers to display.'}
                </p>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="mt-5 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[860px] text-left">
                    <thead className="bg-page-bg">
                      <tr>
                        <th className="px-6 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                          Customer Name
                        </th>
                        <th className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                          Email Address
                        </th>
                        <th className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                          Phone Number
                        </th>
                        <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                          Total Orders
                        </th>
                        <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                          Total Spent
                        </th>
                        <th className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                          Membership Type
                        </th>
                        <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                          Actions
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {currentCustomers.map((customer) => (
                        <tr
                          key={customer.id}
                          className="border-b border-border-subtle transition-colors last:border-0 hover:bg-page-bg"
                        >
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div
                                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-black ${
                                  customer.is_vip
                                    ? 'bg-warning-soft text-warning'
                                    : 'bg-soft-aqua text-brand-teal'
                                }`}
                              >
                                {customer.is_vip ? (
                                  <Crown size={18} />
                                ) : (
                                  getInitials(customer.name)
                                )}
                              </div>

                              <div className="min-w-0">
                                <p className="break-words text-sm font-bold text-text-heading">
                                  {customer.name}
                                </p>

                                {customer.account_status !== 'active' && (
                                  <p className="mt-1 text-xs font-semibold capitalize text-error">
                                    {customer.account_status}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-5">
                            <p className="break-all text-sm text-text-secondary">
                              {customer.email}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-4 py-5">
                            <p className="text-sm font-medium text-text-secondary">
                              {customer.phone?.trim()
                                ? customer.phone
                                : 'Not provided'}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-4 py-5 text-right">
                            <p className="text-sm font-bold text-text-heading">
                              {customer.total_orders.toLocaleString('en-BD')}
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-4 py-5 text-right">
                            <p className="text-sm font-bold text-text-heading">
                              {formatCurrency(customer.total_spent)}
                            </p>
                          </td>

                          <td className="px-4 py-5">
                            {renderMembershipBadge(customer)}
                          </td>

                          <td className="whitespace-nowrap px-6 py-5 text-right">
                            {renderActionButton(customer)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="space-y-4 px-4 pb-5 lg:hidden">
                  {currentCustomers.map((customer) => (
                    <article
                      key={customer.id}
                      className="rounded-2xl border border-border-subtle bg-card-surface p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-black ${
                              customer.is_vip
                                ? 'bg-warning-soft text-warning'
                                : 'bg-soft-aqua text-brand-teal'
                            }`}
                          >
                            {customer.is_vip ? (
                              <Crown size={20} />
                            ) : (
                              getInitials(customer.name)
                            )}
                          </div>

                          <div className="min-w-0">
                            <h3 className="break-words font-bold text-text-heading">
                              {customer.name}
                            </h3>
                            <p className="mt-1 break-all text-xs text-text-secondary">
                              {customer.email}
                            </p>
                          </div>
                        </div>

                        {renderMembershipBadge(customer)}
                      </div>

                      <div className="mt-4 flex items-center gap-2 text-sm text-text-secondary">
                        <Phone size={15} />
                        <span>
                          {customer.phone?.trim()
                            ? customer.phone
                            : 'Not provided'}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-page-bg p-3 text-center">
                        <div>
                          <p className="text-xs font-semibold text-text-secondary">
                            Total Orders
                          </p>
                          <p className="mt-1 text-base font-black text-text-heading">
                            {customer.total_orders.toLocaleString('en-BD')}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-text-secondary">
                            Total Spent
                          </p>
                          <p className="mt-1 text-base font-black text-text-heading">
                            {formatCurrency(customer.total_spent)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
                        <span className="text-xs font-semibold capitalize text-text-secondary">
                          Status: {customer.account_status}
                        </span>

                        {renderActionButton(customer)}
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}

            {/* Pagination */}
            {filteredCustomers.length > 0 && (
              <Pagination
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                totalItems={filteredCustomers.length}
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

      {/* Confirmation Modal */}
      {pendingAction && (
        <VipConfirmModal
          key={`${pendingAction.customer.id}-${String(pendingAction.targetIsVip)}`}
          customer={pendingAction.customer}
          targetIsVip={pendingAction.targetIsVip}
          onClose={() => setPendingAction(null)}
          onConfirm={handleConfirmVipChange}
        />
      )}

      {/* Create VIP Customer Modal */}
      {showCreateModal && (
        <CreateVipCustomerModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateVipCustomer}
        />
      )}
    </div>
  );
}
