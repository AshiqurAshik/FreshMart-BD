'use client';

import {
  useId,
  useState,
} from 'react';

import {
  TrendingUp,
  UserPlus,
} from 'lucide-react';

import type {
  ChartPoint,
} from '@/lib/super-admin-analytics-types';

import {
  formatCurrency,
  formatCompactCurrency,
} from '@/lib/super-admin-analytics-data';

type TrendChartProps = {
  title: string;
  description: string;
  data: ChartPoint[];
  type: 'users' | 'sales';
};

export default function TrendChart({
  title,
  description,
  data,
  type,
}: TrendChartProps) {
  const [activeIndex, setActiveIndex] =
    useState<number | null>(null);

  const gradientId = useId().replace(/:/g, '');

  const isSales = type === 'sales';

  const Icon = isSales
    ? TrendingUp
    : UserPlus;

  const width = 700;
  const height = 300;

  const padding = {
    top: 25,
    right: 40,
    bottom: 45,
    left: 80,
  };

  const chartWidth =
    width - padding.left - padding.right;

  const chartHeight =
    height - padding.top - padding.bottom;

  const bottom = height - padding.bottom;

  const highestValue = Math.max(
    0,
    ...data.map((item) => item.value)
  );

  const hasAnyValue = highestValue > 0;

  const step = isSales
    ? highestValue <= 400
      ? 100
      : highestValue <= 2000
        ? 500
        : 1000
    : 1;

  const maxValue =
    Math.max(
      1,
      Math.ceil(highestValue / (4 * step))
    ) *
    4 *
    step;

  const points = data.map((item, index) => {
    const x =
      padding.left +
      (index / Math.max(data.length - 1, 1)) *
        chartWidth;

    const y =
      padding.top +
      chartHeight -
      (item.value / maxValue) * chartHeight;

    return {
      ...item,
      x,
      y,
    };
  });

  const linePath = points
    .map((point, index) => {
      return `${index === 0 ? 'M' : 'L'} ${
        point.x
      } ${point.y}`;
    })
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath}
         L ${points[points.length - 1].x} ${bottom}
         L ${points[0].x} ${bottom} Z`
      : '';

  const activePoint =
    activeIndex !== null
      ? points[activeIndex]
      : undefined;

  const labelInterval = Math.max(
    1,
    Math.ceil(data.length / 7)
  );

  const gridLines = [0, 1, 2, 3, 4];

  const pointDistance =
    chartWidth /
    Math.max(data.length - 1, 1);

  function displayValue(value: number) {
    return isSales
      ? formatCurrency(value)
      : value.toLocaleString('en-BD');
  }

  return (
    <section className="flex h-full min-w-0 flex-col rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm sm:p-6">
      {/* Chart Header */}

      <div className="flex flex-wrap items-start justify-between gap-4">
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

        {/* Highest Value */}

        <div className="rounded-2xl bg-success-soft px-4 py-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-success">
            <TrendingUp size={15} />

            {isSales
              ? 'Highest Sales'
              : 'Highest Registration'}
          </div>

          <p className="mt-1 text-base font-black text-success">
            {displayValue(highestValue)}

            {!isSales && ' Users'}
          </p>
        </div>
      </div>

      {/* Chart */}

      {data.length === 0 ? (
        <div className="my-6 flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-page-bg">
          <Icon
            size={36}
            className="text-text-secondary"
          />

          <p className="text-sm text-text-secondary">
            No data available for this period.
          </p>
        </div>
      ) : (
        <div className="my-auto overflow-x-auto py-6">
          <div className="min-w-[520px]">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full"
              role="group"
              aria-label={title}
              onMouseLeave={() =>
                setActiveIndex(null)
              }
            >
              {/* Gradient Background */}

              <defs>
                <linearGradient
                  id={gradientId}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="var(--brand-teal)"
                    stopOpacity="0.28"
                  />

                  <stop
                    offset="100%"
                    stopColor="var(--brand-aqua)"
                    stopOpacity="0.02"
                  />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}

              {gridLines.map((line) => {
                const y =
                  padding.top +
                  (line / 4) * chartHeight;

                const value =
                  maxValue -
                  (line / 4) * maxValue;

                return (
                  <g key={line}>
                    <line
                      x1={padding.left}
                      y1={y}
                      x2={width - padding.right}
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="5 5"
                    />

                    <text
                      x={padding.left - 12}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="13"
                      fill="var(--text-secondary)"
                    >
                      {isSales
                        ? formatCompactCurrency(
                            value
                          )
                        : value}
                    </text>
                  </g>
                );
              })}

              {/* Area Fill */}

              <path
                d={areaPath}
                fill={`url(#${gradientId})`}
              />

              {/* Main Graph Line */}

              <path
                d={linePath}
                fill="none"
                stroke="var(--brand-teal)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Active Point Guide */}

              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={activePoint.y}
                  x2={activePoint.x}
                  y2={bottom}
                  stroke="var(--brand-teal)"
                  strokeDasharray="4 4"
                  opacity="0.5"
                />
              )}

              {/* Graph Points */}

              {points.map((point, index) => {
                const lastIndex =
                  points.length - 1;

                const showLabel =
                  index === lastIndex ||
                  (index % labelInterval === 0 &&
                    lastIndex - index >=
                      labelInterval / 2);

                return (
                  <g key={`${point.label}-${index}`}>
                    {/* Date Labels */}

                    {showLabel && (
                      <text
                        x={point.x}
                        y={height - 15}
                        textAnchor="middle"
                        fontSize="13"
                        fill="var(--text-secondary)"
                      >
                        {point.label}
                      </text>
                    )}

                    {/* Active Point Highlight */}

                    {activeIndex === index && (
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={12}
                        fill="var(--brand-teal)"
                        opacity="0.15"
                      />
                    )}

                    {/* Visible Point */}

                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={
                        activeIndex === index
                          ? 6
                          : 4
                      }
                      fill="var(--brand-teal)"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      className="transition-all duration-200"
                    />

                    {/* Interactive Area */}

                    <rect
                      x={
                        point.x -
                        pointDistance / 2
                      }
                      y={padding.top - 5}
                      width={pointDistance}
                      height={chartHeight + 10}
                      fill="transparent"
                      tabIndex={0}
                      role="button"
                      aria-label={`${point.label}, ${displayValue(
                        point.value
                      )}`}
                      className="cursor-pointer"
                      onMouseEnter={() =>
                        setActiveIndex(index)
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
                      onKeyDown={(event) => {
                        if (
                          event.key === 'Enter' ||
                          event.key === ' '
                        ) {
                          event.preventDefault();

                          setActiveIndex(index);
                        }

                        if (
                          event.key === 'Escape'
                        ) {
                          setActiveIndex(null);
                        }
                      }}
                    />
                  </g>
                );
              })}

              {/* Interactive Tooltip */}

              {activePoint && (
                <g
                  pointerEvents="none"
                  transform={`translate(
                    ${Math.min(
                      Math.max(
                        activePoint.x - 80,
                        5
                      ),
                      width - 165
                    )},
                    ${
                      activePoint.y < 80
                        ? activePoint.y + 15
                        : activePoint.y - 70
                    }
                  )`}
                >
                  <rect
                    width="160"
                    height="58"
                    rx="12"
                    fill="var(--text-heading)"
                  />

                  <text
                    x="80"
                    y="21"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12"
                  >
                    {activePoint.fullLabel ?? activePoint.label}
                  </text>

                  <text
                    x="80"
                    y="42"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="15"
                    fontWeight="700"
                  >
                    {displayValue(
                      activePoint.value
                    )}

                    {!isSales && ' Users'}
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>
      )}

      {/* Chart Footer */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-brand-teal" />

          <span className="text-sm font-semibold text-text-secondary">
            {isSales
              ? 'Total Sales (BDT)'
              : 'New Registrations'}
          </span>
        </div>

        <p className="text-xs text-text-secondary">
          {hasAnyValue
            ? 'Hover or tap for details.'
            : isSales
              ? 'No paid and delivered sales in this period.'
              : 'No registrations recorded in this period.'}
        </p>
      </div>
    </section>
  );
}