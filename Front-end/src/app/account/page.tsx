'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  LogOut,
  ArrowLeft,
  ShoppingBag,
} from 'lucide-react';

import { auth } from '@/lib/firebase';

export default function AccountPage() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        router.replace('/login');
        return;
      }

      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut(auth);
      router.replace('/');
    } catch (error) {
      console.error('Logout failed:', error);
      setLoggingOut(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-teal border-t-transparent" />
      </div>
    );
  }

  const initials = user.displayName
    ? user.displayName
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  return (
    <main className="min-h-screen bg-page-bg px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* Back Navigation */}
        <button
          onClick={() => router.push('/')}
          className="mb-6 flex items-center gap-2 text-sm font-semibold text-text-secondary transition hover:text-brand-teal"
        >
          <ArrowLeft size={17} />
          Back to Home
        </button>

        {/* Page Heading */}
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-teal">
            FreshMart BD
          </p>

          <h1 className="mt-2 text-3xl font-black text-text-heading sm:text-4xl">
            My Account
          </h1>

          <p className="mt-2 text-sm text-text-secondary">
            Manage your personal information and account details.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* Profile Card */}
          <section className="rounded-3xl border border-border-subtle bg-card-surface p-6 shadow-sm">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-soft-aqua text-3xl font-black text-brand-teal ring-4 ring-white shadow-md">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt="Profile"
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <h2 className="mt-5 text-xl font-black text-text-heading">
                {user.displayName || 'FreshMart Customer'}
              </h2>

              <p className="mt-1 break-all text-sm text-text-secondary">
                {user.email}
              </p>

              <span className="mt-4 rounded-full bg-soft-aqua px-4 py-1.5 text-xs font-bold text-brand-teal">
                Customer Account
              </span>
            </div>

            <div className="mt-7 border-t border-border-subtle pt-5">
              <button
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-500 transition hover:bg-red-100 disabled:opacity-50"
              >
                <LogOut size={17} />
                {loggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </div>
          </section>

          {/* Account Information */}
          <section className="rounded-3xl border border-border-subtle bg-card-surface p-6 shadow-sm sm:p-8">
            <div className="mb-7">
              <h2 className="text-xl font-black text-text-heading">
                Personal Information
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Your account details registered with FreshMart BD.
              </p>
            </div>

            <div className="space-y-5">
              {/* Full Name */}
              <div className="flex items-center gap-4 rounded-2xl bg-page-bg p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft-aqua text-brand-teal">
                  <UserRound size={20} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-secondary">
                    Full Name
                  </p>
                  <p className="mt-1 truncate text-sm font-bold text-text-heading">
                    {user.displayName || 'Not provided'}
                  </p>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center gap-4 rounded-2xl bg-page-bg p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft-aqua text-brand-teal">
                  <Mail size={20} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-text-secondary">
                    Email Address
                  </p>
                  <p className="mt-1 break-all text-sm font-bold text-text-heading">
                    {user.email || 'Not provided'}
                  </p>
                </div>

                {user.emailVerified && (
                  <ShieldCheck size={20} className="shrink-0 text-brand-teal" />
                )}
              </div>

              {/* Phone */}
              <div className="flex items-center gap-4 rounded-2xl bg-page-bg p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft-aqua text-brand-teal">
                  <Phone size={20} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-secondary">
                    Phone Number
                  </p>
                  <p className="mt-1 text-sm font-bold text-text-heading">
                    {user.phoneNumber || 'Not provided'}
                  </p>
                </div>
              </div>

              {/* Sign-in Method */}
              <div className="flex items-center gap-4 rounded-2xl bg-page-bg p-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-soft-aqua text-brand-teal">
                  <ShoppingBag size={20} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-semibold text-text-secondary">
                    Sign-in Method
                  </p>
                  <p className="mt-1 text-sm font-bold text-text-heading">
                    {user.providerData
                      .map((provider) =>
                        provider.providerId === 'google.com'
                          ? 'Google'
                          : provider.providerId === 'password'
                            ? 'Email & Password'
                            : provider.providerId,
                      )
                      .join(', ') || 'Firebase'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
