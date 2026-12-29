'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  LayoutDashboard,
  Users,
  Crown,
  UserRound,
  ShieldCheck,
  Package,
  Tags,
  ShoppingBag,
  ChevronDown,
  X,
} from 'lucide-react';

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

const managementItems = [
  {
    name: 'Dashboard',
    href: '/super_admin',
    icon: LayoutDashboard,
  },
  {
    name: 'Manage Users',
    href: '/super_admin/users',
    icon: Users,
  },
  {
    name: 'VIP Customers',
    href: '/super_admin/vip-customers',
    icon: Crown,
  },
  {
    name: 'My Profile',
    href: '/super_admin/profile',
    icon: UserRound,
  },
];

const storeItems = [
  {
    name: 'Products',
    href: '/super_admin/products',
    icon: Package,
  },
  {
    name: 'Categories',
    href: '/super_admin/categories',
    icon: Tags,
  },
  {
    name: 'Orders',
    href: '/super_admin/orders',
    icon: ShoppingBag,
  },
];

export default function Sidebar({
  isOpen,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();

  const isOnStoreRoute = storeItems.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  const [storeOpen, setStoreOpen] = useState(true);

  const renderNavLink = (item: (typeof managementItems)[number]) => {
    const Icon = item.icon;
    const isActive =
      item.href === '/super_admin'
        ? pathname === item.href
        : pathname === item.href || pathname.startsWith(`${item.href}/`);

    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onClose}
        aria-current={isActive ? 'page' : undefined}
        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition-all duration-200 ${
          isActive
            ? 'bg-brand-teal text-white shadow-sm'
            : 'text-text-secondary hover:bg-soft-aqua hover:text-brand-teal'
        }`}
      >
        <Icon size={19} />
        <span>{item.name}</span>
      </Link>
    );
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        id="super-admin-sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto border-r border-border-subtle bg-card-surface p-5 shadow-lg transition-transform duration-300 lg:static lg:z-auto lg:w-64 lg:shrink-0 lg:translate-x-0 lg:rounded-3xl lg:border lg:shadow-sm ${
          isOpen
            ? 'visible translate-x-0'
            : 'invisible -translate-x-full lg:visible'
        }`}
      >
        {/* Sidebar Heading */}
        <div className="mb-7 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
              <ShieldCheck size={24} />
            </div>

            <div>
              <h2 className="text-lg font-black tracking-tight text-text-heading">
                FreshMart BD
              </h2>

              <p className="text-xs font-semibold text-brand-teal">
                Super Admin Panel
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Main Navigation */}
        <nav aria-label="Super Admin navigation" className="space-y-6">
          <div>
            <p className="mb-3 px-3 text-xs font-bold uppercase tracking-widest text-text-secondary">
              Management
            </p>

            <div className="space-y-1.5">
              {managementItems.map(renderNavLink)}
            </div>
          </div>

          {/* Collapsible Store Management Section */}
          <div className="border-t border-border-subtle pt-5">
            <button
              type="button"
              onClick={() => setStoreOpen((prev) => !prev)}
              aria-expanded={storeOpen || isOnStoreRoute}
              aria-controls="store-management-links"
              className="mb-2 flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-text-secondary transition hover:text-brand-teal"
            >
              <span>Store Management</span>
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${
                  storeOpen || isOnStoreRoute ? 'rotate-180' : ''
                }`}
              />
            </button>

            {(storeOpen || isOnStoreRoute) && (
              <div id="store-management-links" className="mt-1 space-y-1.5">
                {storeItems.map(renderNavLink)}
              </div>
            )}
          </div>
        </nav>
      </aside>
    </>
  );
}
