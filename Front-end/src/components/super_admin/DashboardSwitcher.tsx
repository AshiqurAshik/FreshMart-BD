'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  Store,
  LayoutDashboard,
  ShieldCheck,
  ArrowUpRight,
} from 'lucide-react';

type DashboardSwitcherProps = {
  onClose?: () => void;
};

const dashboards = [
  {
    name: 'Customer Store',
    href: '/',
    icon: Store,
  },
  {
    name: 'Admin Dashboard',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    name: 'Super Admin',
    href: '/super_admin',
    icon: ShieldCheck,
  },
];

export default function DashboardSwitcher({
  onClose,
}: DashboardSwitcherProps) {
  const pathname = usePathname();

  return (
    <div className="border-t border-border-subtle pt-5">
      <p className="mb-3 px-3 text-xs font-bold uppercase tracking-widest text-text-secondary">
        Switch Dashboard
      </p>

      <div className="space-y-1">
        {dashboards.map((dashboard) => {
          const Icon = dashboard.icon;

          const isActive =
            dashboard.href === '/super_admin'
              ? pathname === '/super_admin' ||
                pathname.startsWith('/super_admin/')
              : pathname === dashboard.href;

          return (
            <Link
              key={dashboard.href}
              href={dashboard.href}
              onClick={onClose}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 ${
                isActive
                  ? 'bg-soft-aqua text-brand-teal'
                  : 'text-text-secondary hover:bg-page-bg hover:text-brand-teal'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon size={18} />

                <span>{dashboard.name}</span>
              </div>

              {!isActive && (
                <ArrowUpRight size={15} />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}