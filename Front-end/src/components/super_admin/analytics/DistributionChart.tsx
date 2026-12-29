'use client';

import Link from 'next/link';

import {
  useState,
} from 'react';

import {
  Users,
  ClipboardList,
  CreditCard,
  ArrowRight,
} from 'lucide-react';

import type {
  DistributionItem,
} from '@/lib/super-admin-analytics-types';

type DistributionChartProps = {
  title: string;
  description: string;
  data: DistributionItem[];
  type: 'accounts' | 'orders' | 'payments';
};

export default function DistributionChart({
  title,
  description,
  data,
  type,
}: DistributionChartProps) {
  const [activeIndex, setActiveIndex] =
    useState<number | null>(null);

  const total = data.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const icons = {
    accounts: Users,
    orders: ClipboardList,
    payments: CreditCard,
  };

  const labels = {
    accounts: 'Total Accounts',
    orders: 'Total Orders',
    payments: 'Total Payments',
  };

  const Icon = icons[type];

  const activeItem =
    activeIndex !== null
      ? data[activeIndex]
      : undefined;

  function getPercentage(value: number) {
    if (total === 0) {
      return 0;
    }

    return (value / total) * 100;
  }

  return (
    <section
      className="flex h-full min-w-0 flex-col rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm sm:p-6"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setActiveIndex(null);
        }
      }}
    >
      {/* Chart Header */}

      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
          <Icon size={23} />
        </div>

        <div>
          <h3 className="text-lg font-black text-text-heading">
            {title}
          </h3>

          <p className="mt-1 text-sm text-text-secondary">
            {description}
          </p>
        </div>
      </div>

      {/* Doughnut Chart */}

      <div className="relative mx-auto my-6 aspect-square w-full max-w-48">
        <svg
          viewBox="0 0 200 200"
          className="h-full w-full -rotate-90"
          aria-hidden="true"
          onMouseLeave={() =>
            setActiveIndex(null)
          }
        >
          {/* Background Ring */}

          <circle
            cx="100"
            cy="100"
            r="80"
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="22"
          />

          {/* Chart Segments */}

          {total > 0 &&
            data.map((item, index) => {
              const percentage =
                getPercentage(item.value);

              const previousValue = data
                .slice(0, index)
                .reduce(
                  (sum, previous) =>
                    sum + previous.value,
                  0
                );

              const offset =
                getPercentage(previousValue);

              if (item.value === 0) {
                return null;
              }

              return (
                <circle
                  key={item.label}
                  cx="100"
                  cy="100"
                  r="80"
                  pathLength="100"
                  fill="none"
                  stroke={item.color}
                  strokeWidth={
                    activeIndex === index
                      ? 27
                      : 22
                  }
                  strokeDasharray={`${percentage} ${
                    100 - percentage
                  }`}
                  strokeDashoffset={-offset}
                  className="cursor-pointer transition-all duration-300"
                  onMouseEnter={() =>
                    setActiveIndex(index)
                  }
                  onClick={() =>
                    setActiveIndex(index)
                  }
                />
              );
            })}
        </svg>

        {/* Center Information */}

        <button
          type="button"
          aria-label="Show total"
          onClick={() => setActiveIndex(null)}
          className="absolute inset-[20%] flex flex-col items-center justify-center rounded-full text-center"
        >
          <span className="text-3xl font-black tracking-tight text-text-heading">
            {(
              activeItem?.value ?? total
            ).toLocaleString('en-BD')}
          </span>

          <span className="mt-1 text-xs font-semibold text-text-secondary">
            {activeItem?.label ?? labels[type]}
          </span>

          {activeItem && (
            <span
              className="mt-1 text-xs font-bold"
              style={{
                color: activeItem.color,
              }}
            >
              {getPercentage(
                activeItem.value
              ).toFixed(1)}
              %
            </span>
          )}
        </button>
      </div>

      {/* Status List */}

      <div className="space-y-1">
        {data.map((item, index) => (
          <button
            key={item.label}
            type="button"
            aria-pressed={activeIndex === index}
            onMouseEnter={() =>
              setActiveIndex(index)
            }
            onMouseLeave={() =>
              setActiveIndex(null)
            }
            onFocus={() =>
              setActiveIndex(index)
            }
            onBlur={() =>
              setActiveIndex(null)
            }
            onClick={() =>
              setActiveIndex(index)
            }
            className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-all duration-200 ${
              activeIndex === index
                ? 'bg-soft-aqua'
                : 'hover:bg-page-bg'
            }`}
          >
            <div className="flex items-center gap-3">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{
                  backgroundColor: item.color,
                }}
              />

              <span className="text-sm font-semibold text-text-secondary">
                {item.label}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-text-secondary">
                {getPercentage(
                  item.value
                ).toFixed(1)}
                %
              </span>

              <span className="min-w-7 text-right text-sm font-black text-text-heading">
                {item.value.toLocaleString(
                  'en-BD'
                )}
              </span>
            </div>
          </button>
        ))}
      </div>

      {/* Empty State */}

      {total === 0 && (
        <p className="mt-4 text-center text-sm text-text-secondary">
          No records available.
        </p>
      )}

      {/* Manage Accounts Button */}

      {type === 'accounts' && (
        <div className="mt-auto pt-6">
          <Link
            href="/super_admin/users"
            className="flex items-center justify-center gap-2 rounded-xl bg-soft-aqua px-4 py-3 text-sm font-bold text-brand-teal transition-all duration-200 hover:bg-brand-teal hover:text-white"
          >
            Manage Accounts

            <ArrowRight size={18} />
          </Link>
        </div>
      )}
    </section>
  );
}