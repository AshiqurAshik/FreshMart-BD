'use client';

import Link from 'next/link';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

import { signOut } from 'firebase/auth';

import {
  Menu,
  LogOut,
  UserRound,
  LoaderCircle,
} from 'lucide-react';

import { auth } from '@/lib/firebase';

type HeaderProps = {
  onMenuClick: () => void;
  isOpen: boolean;
};

const pageTitles: Record<string, string> = {
  '/super_admin': 'Dashboard',
  '/super_admin/users': 'Manage Users',
  '/super_admin/vip-customers': 'VIP Customers',
  '/super_admin/products': 'Products',
  '/super_admin/categories': 'Categories',
  '/super_admin/orders': 'Orders',
  '/super_admin/create-admin': 'Create Admin',
  '/super_admin/profile': 'My Profile',
};

export default function Header({
  onMenuClick,
  isOpen,
}: HeaderProps) {
  const pathname = usePathname();

  const [logoutLoading, setLogoutLoading] =
    useState(false);

  const [error, setError] = useState('');
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('');

  useEffect(() => {
    let active = true;

    async function loadCurrentUser() {
      try {
        const response = await fetch('/api/users/me', {
          method: 'GET',
          credentials: 'include',
          cache: 'no-store',
        });

        if (!response.ok || !active) return;

        const data = (await response.json()) as {
          name?: unknown;
          role?: unknown;
        };

        if (!active) return;

        if (typeof data.name === 'string' && data.name.trim() !== '') {
          setUserName(data.name.trim());
        }

        if (data.role === 'super_admin') {
          setUserRole('Super Admin');
        } else if (data.role === 'admin') {
          setUserRole('Admin');
        } else if (data.role === 'customer') {
          setUserRole('Customer');
        }
      } catch {
        // Keep neutral header label if profile request fails
      }
    }

    loadCurrentUser();

    const handleProfileUpdated = () => {
      loadCurrentUser();
    };

    window.addEventListener(
      'freshmart-profile-updated',
      handleProfileUpdated,
    );

    return () => {
      active = false;
      window.removeEventListener(
        'freshmart-profile-updated',
        handleProfileUpdated,
      );
    };
  }, []);

  const currentPage =
    pageTitles[pathname] || 'Super Admin';

  const handleLogout = async () => {
    if (logoutLoading) return;

    try {
      setLogoutLoading(true);
      setError('');

      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Unable to log out.');
      }

      await signOut(auth);

      window.dispatchEvent(
        new Event('freshmart-cart-updated')
      );

      window.location.replace('/login');
    } catch (error) {
      console.error('Logout failed:', error);

      setError('Logout failed. Please try again.');
    } finally {
      setLogoutLoading(false);
    }
  };

  return (
    <header className="rounded-3xl border border-border-subtle bg-card-surface px-4 py-4 shadow-sm sm:px-6">
      <div className="flex items-center justify-between gap-3">
        {/* Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open sidebar"
            aria-expanded={isOpen}
            aria-controls="super-admin-sidebar"
            className="rounded-xl bg-page-bg p-2.5 text-text-heading transition hover:bg-soft-aqua lg:hidden"
          >
            <Menu size={21} />
          </button>

          <h1 className="truncate text-lg font-black tracking-tight text-text-heading sm:text-xl">
            {currentPage}
          </h1>
        </div>

        {/* Profile and Logout */}
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <Link
            href="/super_admin/profile"
            aria-label="View profile"
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-soft-aqua text-brand-teal transition hover:bg-brand-teal hover:text-white">
              <UserRound size={20} />
            </div>

            <div className="hidden sm:block">
              <p className="max-w-[160px] truncate text-sm font-bold text-text-heading">
                {userName || 'My Account'}
              </p>

              <p className="text-xs text-text-secondary">
                {userRole || 'My Profile'}
              </p>
            </div>
          </Link>

          <div className="h-8 w-px bg-border-subtle" />

          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutLoading}
            aria-label="Logout"
            className="flex items-center gap-2 rounded-xl bg-error-soft px-3 py-2.5 text-sm font-bold text-error transition hover:bg-error hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {logoutLoading ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <LogOut size={18} />
            )}

            <span className="hidden md:inline">
              {logoutLoading ? 'Logging out...' : 'Logout'}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 text-sm font-semibold text-error"
        >
          {error}
        </p>
      )}
    </header>
  );
}