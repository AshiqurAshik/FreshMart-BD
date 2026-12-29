import {
  Users,
  ShoppingBag,
  UserCog,
  ShieldCheck,
} from 'lucide-react';

import type {
  DashboardStats,
} from '@/lib/super-admin-types';

type DashboardCardsProps = {
  stats: DashboardStats;
};

export default function DashboardCards({
  stats,
}: DashboardCardsProps) {
  const cards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      background: 'bg-soft-aqua',
      color: 'text-brand-teal',
    },
    {
      title: 'Total Customers',
      value: stats.totalCustomers,
      icon: ShoppingBag,
      background: 'bg-success-soft',
      color: 'text-success',
    },
    {
      title: 'Total Admins',
      value: stats.totalAdmins,
      icon: UserCog,
      background: 'bg-warning-soft',
      color: 'text-warning',
    },
    {
      title: 'Total Super Admins',
      value: stats.totalSuperAdmins,
      icon: ShieldCheck,
      background: 'bg-soft-aqua',
      color: 'text-text-heading',
    },
  ];

  return (
    <section
      aria-label="User statistics"
      className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;

        return (
          <div
            key={card.title}
            className="flex h-full flex-col rounded-3xl border border-border-subtle bg-card-surface p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md sm:p-5"
          >
            <div
              className={`mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ${card.background} ${card.color}`}
            >
              <Icon size={23} />
            </div>

            <p className="text-sm font-semibold text-text-secondary">
              {card.title}
            </p>

            <h2 className="mt-2 text-3xl font-black tracking-tight text-text-heading">
              {card.value.toLocaleString('en-BD')}
            </h2>
          </div>
        );
      })}
    </section>
  );
}