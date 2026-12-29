'use client';

import Link from 'next/link';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  RefreshCw,
  Clock3,
  CircleAlert,
  LockKeyhole,
} from 'lucide-react';

import DashboardCards from '@/components/super_admin/DashboardCards';
import DashboardAnalytics from '@/components/super_admin/analytics/DashboardAnalytics';
import TrendChart from '@/components/super_admin/analytics/TrendChart';
import DistributionChart from '@/components/super_admin/analytics/DistributionChart';

import {
  formatLastUpdated,
  mapAccountStatusChart,
  mapAnalyticsData,
} from '@/lib/super-admin-analytics-data';

import type {
  AnalyticsPeriod,
  SuperAdminDashboardPayload,
} from '@/lib/super-admin-analytics-types';

type AuthErrorType = 'unauthorized' | 'forbidden' | null;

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

async function readApiJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function fetchDashboardFromApi(period: AnalyticsPeriod): Promise<{
  data: SuperAdminDashboardPayload | null;
  authError: AuthErrorType;
  error: string;
}> {
  const response = await fetch(
    `/api/super-admin/dashboard?period=${encodeURIComponent(period)}`,
    {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    },
  );

  const payload = await readApiJson(response);

  if (response.status === 401) {
    return {
      data: null,
      authError: 'unauthorized',
      error: extractMessage(
        payload,
        'Your session has expired. Please log in as a Super Admin.',
      ),
    };
  }

  if (response.status === 403) {
    return {
      data: null,
      authError: 'forbidden',
      error: extractMessage(
        payload,
        'You do not have permission to view this dashboard. Super Admin access is required.',
      ),
    };
  }

  if (!response.ok) {
    return {
      data: null,
      authError: null,
      error: extractMessage(
        payload,
        'Unable to load dashboard statistics from the server.',
      ),
    };
  }

  if (!payload || typeof payload !== 'object' || !('dashboard_stats' in payload)) {
    return {
      data: null,
      authError: null,
      error: 'Received an unexpected dashboard response from the server.',
    };
  }

  return {
    data: payload as SuperAdminDashboardPayload,
    authError: null,
    error: '',
  };
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      {/* User stats skeleton */}
      <section className="space-y-4">
        <div className="h-7 w-48 animate-pulse rounded-xl bg-border-subtle/70" />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm"
            >
              <div className="mb-4 h-12 w-12 animate-pulse rounded-2xl bg-soft-aqua/60" />
              <div className="h-4 w-24 animate-pulse rounded-lg bg-border-subtle/70" />
              <div className="mt-3 h-8 w-16 animate-pulse rounded-lg bg-border-subtle/70" />
            </div>
          ))}
        </div>
      </section>

      {/* Charts skeleton */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="h-96 animate-pulse rounded-3xl border border-border-subtle bg-card-surface p-6 shadow-sm xl:col-span-2" />
        <div className="h-96 animate-pulse rounded-3xl border border-border-subtle bg-card-surface p-6 shadow-sm" />
      </div>

      {/* Analytics skeleton */}
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="h-8 w-52 animate-pulse rounded-xl bg-border-subtle/70" />
          <div className="h-12 w-52 animate-pulse rounded-2xl bg-border-subtle/70" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-36 animate-pulse rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SuperAdminPage() {
  const [period, setPeriod] = useState<AnalyticsPeriod>('7days');
  const [dashboard, setDashboard] =
    useState<SuperAdminDashboardPayload | null>(null);
  const [adminName, setAdminName] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [authError, setAuthError] = useState<AuthErrorType>(null);
  const [error, setError] = useState('');

  const periodRef = useRef<AnalyticsPeriod>('7days');
  const requestIdRef = useRef(0);

  const loadDashboard = useCallback(
    async (targetPeriod: AnalyticsPeriod, mode: 'initial' | 'refresh') => {
      const requestId = ++requestIdRef.current;

      if (mode === 'initial') {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      try {
        const result = await fetchDashboardFromApi(targetPeriod);

        if (requestId !== requestIdRef.current) return;

        setAuthError(result.authError);
        setError(result.error);

        if (result.data) {
          setDashboard(result.data);
        } else if (result.authError) {
          setDashboard(null);
        }
      } catch {
        if (requestId !== requestIdRef.current) return;

        setError(
          'Unable to connect to the server. Please check that the backend is running and try again.',
        );
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [],
  );

  // Initial load of authenticated Super Admin profile & dashboard data
  useEffect(() => {
    let active = true;

    async function init() {
      const [meResponse, dashboardResult] = await Promise.all([
        fetch('/api/users/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        }).catch(() => null),
        fetchDashboardFromApi('7days').catch(() => ({
          data: null,
          authError: null as AuthErrorType,
          error:
            'Unable to connect to the server. Please check that the backend is running and try again.',
        })),
      ]);

      if (!active) return;

      if (meResponse && meResponse.ok) {
        const mePayload = (await readApiJson(meResponse)) as {
          name?: unknown;
        } | null;
        if (mePayload && typeof mePayload.name === 'string' && mePayload.name.trim() !== '') {
          setAdminName(mePayload.name.trim());
        }
      }

      setAuthError(dashboardResult.authError);
      setError(dashboardResult.error);
      setDashboard(dashboardResult.data);
      setLoading(false);
    }

    init();

    return () => {
      active = false;
    };
  }, []);

  // Automatically refresh dashboard when returning to the tab/window
  useEffect(() => {
    const handleFocus = () => {
      loadDashboard(periodRef.current, 'refresh');
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadDashboard(periodRef.current, 'refresh');
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [loadDashboard]);

  const handlePeriodChange = (nextPeriod: AnalyticsPeriod) => {
    periodRef.current = nextPeriod;
    setPeriod(nextPeriod);
    loadDashboard(nextPeriod, 'refresh');
  };

  const handleManualRefresh = () => {
    loadDashboard(periodRef.current, dashboard ? 'refresh' : 'initial');
  };

  const accountStatusChart = useMemo(() => {
    if (!dashboard) return [];
    return mapAccountStatusChart(dashboard.account_status);
  }, [dashboard]);

  const analyticsData = useMemo(() => {
    if (!dashboard) return null;
    return mapAnalyticsData(dashboard);
  }, [dashboard]);

  const registrationDescription = useMemo(() => {
    if (!dashboard) {
      return 'Monthly user registrations for the last 6 months.';
    }

    const { start_label, end_label } = dashboard.user_registration_range;
    if (start_label && end_label) {
      return `Monthly registrations from ${start_label} to ${end_label}.`;
    }

    return 'Monthly user registrations for the last 6 months.';
  }, [dashboard]);

  const lastUpdatedText = dashboard?.generated_at
    ? formatLastUpdated(dashboard.generated_at)
    : '';

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <section className="relative overflow-hidden rounded-3xl bg-text-heading px-6 py-6 sm:px-8 sm:py-7">
        {/* Background Decorations */}
        <div
          aria-hidden="true"
          className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-brand-aqua/10"
        />

        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-28 h-52 w-52 rounded-full bg-brand-aqua/10"
        />

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-soft-aqua">
              FreshMart BD
            </p>

            <h2 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
              {adminName
                ? `Welcome back, ${adminName}`
                : 'Welcome back, Super Admin'}
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-white/80">
              Manage users, control account access and monitor your store from
              one place.
            </p>
          </div>

          {/* Refresh & Last Updated */}
          <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
            {lastUpdatedText && (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white/90">
                <Clock3 size={14} className="shrink-0 text-soft-aqua" />
                <span>Updated {lastUpdatedText}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={loading || refreshing}
              aria-label="Refresh dashboard data"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={refreshing ? 'animate-spin' : ''}
              />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      {loading ? (
        <DashboardSkeleton />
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
            {error}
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
      ) : !dashboard ? (
        <section
          role="alert"
          className="flex flex-col items-center justify-center rounded-3xl border border-border-subtle bg-card-surface px-6 py-16 text-center shadow-sm"
        >
          <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-error-soft text-error">
            <CircleAlert size={34} />
          </div>

          <h3 className="text-xl font-black text-text-heading">
            Unable to load dashboard
          </h3>

          <p className="mt-2 max-w-md text-sm leading-6 text-text-secondary">
            {error || 'Unable to load dashboard statistics from the server.'}
          </p>

          <button
            type="button"
            onClick={handleManualRefresh}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </section>
      ) : (
        <>
          {/* Non-blocking Refresh Error Banner */}
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-error-border bg-error-soft px-5 py-3.5 text-error"
            >
              <div className="flex items-center gap-2.5 text-sm font-semibold">
                <CircleAlert size={18} className="shrink-0" />
                <span>{error}</span>
              </div>

              <button
                type="button"
                onClick={handleManualRefresh}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-error transition hover:bg-error hover:text-white"
              >
                <RefreshCw size={13} />
                Retry
              </button>
            </div>
          )}

          {/* Dashboard Statistics */}
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-black tracking-tight text-text-heading">
                Dashboard Overview
              </h2>
            </div>

            <DashboardCards stats={dashboard.dashboard_stats} />
          </section>

          {/* User Registration and Account Status */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* User Registration Graph */}
            <div className="min-w-0 xl:col-span-2">
              <TrendChart
                title="User Registration"
                description={registrationDescription}
                data={dashboard.user_registrations}
                type="users"
              />
            </div>

            {/* Account Status Doughnut Chart */}
            <DistributionChart
              title="Account Status"
              description="Overview of registered accounts."
              data={accountStatusChart}
              type="accounts"
            />
          </div>

          {/* Sales and Analytics */}
          <DashboardAnalytics
            period={period}
            onPeriodChange={handlePeriodChange}
            analytics={analyticsData}
            refreshing={refreshing}
          />
        </>
      )}
    </div>
  );
}
