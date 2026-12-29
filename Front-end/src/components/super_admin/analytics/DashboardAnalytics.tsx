'use client';

import {
  CalendarDays,
  ChevronDown,
  ChartColumn,
  LoaderCircle,
} from 'lucide-react';

import SalesStatsCards from './SalesStatsCards';
import TrendChart from './TrendChart';
import DistributionChart from './DistributionChart';
import TopProductsChart from './TopProductsChart';

import {
  analyticsPeriods,
} from '@/lib/super-admin-analytics-data';

import type {
  AnalyticsData,
  AnalyticsPeriod,
} from '@/lib/super-admin-analytics-types';

type DashboardAnalyticsProps = {
  period: AnalyticsPeriod;
  onPeriodChange: (period: AnalyticsPeriod) => void;
  analytics: AnalyticsData | null;
  refreshing?: boolean;
};

export default function DashboardAnalytics({
  period,
  onPeriodChange,
  analytics,
  refreshing = false,
}: DashboardAnalyticsProps) {
  const isMonthly = period === '6months' || period === '12months';

  const selectedPeriodLabel =
    analyticsPeriods.find((option) => option.value === period)?.label ??
    'Selected Period';

  return (
    <section
      aria-label="Sales and analytics"
      className="space-y-6"
    >
      {/* Analytics Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ChartColumn
              size={23}
              className="text-brand-teal"
            />

            <h2 className="text-xl font-black tracking-tight text-text-heading">
              Sales & Analytics
            </h2>

            {refreshing && (
              <LoaderCircle
                size={16}
                aria-label="Updating analytics"
                className="animate-spin text-brand-teal"
              />
            )}
          </div>

          <p className="mt-1 text-sm text-text-secondary">
            Monitor sales, orders and store performance ({selectedPeriodLabel}).
          </p>
        </div>

        {/* Date Filter */}
        <div className="relative w-full sm:w-52">
          <CalendarDays
            size={19}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-teal"
          />

          <select
            value={period}
            disabled={refreshing}
            aria-label="Select analytics period"
            onChange={(event) =>
              onPeriodChange(
                event.target.value as AnalyticsPeriod
              )
            }
            className="w-full cursor-pointer appearance-none rounded-2xl border border-border-subtle bg-card-surface py-3.5 pl-11 pr-10 text-sm font-bold text-text-heading shadow-sm outline-none transition hover:border-brand-teal focus:border-brand-teal focus:ring-2 focus:ring-brand-teal/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {analyticsPeriods.map((option) => (
              <option
                key={option.value}
                value={option.value}
              >
                {option.label}
              </option>
            ))}
          </select>

          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-brand-teal"
          />
        </div>
      </div>

      {!analytics ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-3xl border border-border-subtle bg-card-surface p-5"
              />
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="h-80 animate-pulse rounded-3xl border border-border-subtle bg-card-surface xl:col-span-2" />
            <div className="h-80 animate-pulse rounded-3xl border border-border-subtle bg-card-surface" />
          </div>
        </div>
      ) : (
        <div
          className={`space-y-6 transition-opacity duration-200 ${
            refreshing ? 'opacity-70' : 'opacity-100'
          }`}
        >
          {/* Sales Statistics */}
          <SalesStatsCards stats={analytics.stats} />

          {/* Sales Overview and Order Status */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <TrendChart
                key={`sales-${period}`}
                title="Sales Overview"
                description={
                  isMonthly
                    ? 'Monthly paid and delivered sales (Asia/Dhaka).'
                    : 'Daily paid and delivered sales (Asia/Dhaka).'
                }
                data={analytics.salesOverview}
                type="sales"
              />
            </div>

            <DistributionChart
              key={`orders-${period}`}
              title="Order Status"
              description={`Distribution of orders (${selectedPeriodLabel}).`}
              data={analytics.orderStatus}
              type="orders"
            />
          </div>

          {/* Top Products and Payment Status */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="min-w-0 xl:col-span-2">
              <TopProductsChart products={analytics.topProducts} />
            </div>

            <DistributionChart
              key={`payments-${period}`}
              title="Payment Status"
              description={`Overview of payments (${selectedPeriodLabel}).`}
              data={analytics.paymentStatus}
              type="payments"
            />
          </div>
        </div>
      )}
    </section>
  );
}
