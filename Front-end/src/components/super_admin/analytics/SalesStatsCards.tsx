import {
  Banknote,
  ShoppingBag,
  PackageCheck,
  TrendingUp,
} from 'lucide-react';

import type {
  SalesStats,
} from '@/lib/super-admin-analytics-types';

import {
  formatCurrency,
} from '@/lib/super-admin-analytics-data';

type SalesStatsCardsProps = {
  stats: SalesStats;
};

export default function SalesStatsCards({
  stats,
}: SalesStatsCardsProps) {
  const cards = [
    {
      title: 'Total Sales',
      value: formatCurrency(stats.totalSales),
      icon: Banknote,
      background: 'bg-soft-aqua',
      color: 'text-brand-teal',
      description: 'Paid and delivered orders',
    },

    {
      title: 'Total Orders',
      value: stats.totalOrders.toLocaleString(
        'en-BD'
      ),
      icon: ShoppingBag,
      background: 'bg-blue-50',
      color: 'text-blue-700',
      description: 'All order statuses',
    },

    {
      title: 'Completed Orders',
      value: stats.completedOrders.toLocaleString(
        'en-BD'
      ),
      icon: PackageCheck,
      background: 'bg-success-soft',
      color: 'text-success',
      description: 'Successfully delivered',
    },

    {
      title: 'Average Order Value',
      value: formatCurrency(
        stats.averageOrderValue
      ),
      icon: TrendingUp,
      background: 'bg-warning-soft',
      color: 'text-warning',
      description: 'Per paid and delivered order',
    },
  ];

  return (
    <section
      aria-label="Sales statistics"
      className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.title}
            className="min-w-0 rounded-3xl border border-border-subtle bg-card-surface p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:p-5"
          >
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${card.background} ${card.color}`}
            >
              <Icon size={23} />
            </div>

            <p className="text-sm font-semibold text-text-secondary">
              {card.title}
            </p>

            <h3 className="mt-2 break-words text-xl font-black tracking-tight text-text-heading sm:text-2xl">
              {card.value}
            </h3>

            <p className="mt-2 text-xs leading-5 text-text-secondary">
              {card.description}
            </p>
          </div>
        );
      })}
    </section>
  );
}