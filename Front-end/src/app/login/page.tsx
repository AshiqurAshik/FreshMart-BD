'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, CheckCircle2, Eye, EyeOff, RefreshCw } from 'lucide-react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { notify } from '@/components/ui/ToastProvider';

export default function LoginPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verifiedNoticeEmail, setVerifiedNoticeEmail] = useState<string | null>(null);
  const [dismissedVerifiedNotice, setDismissedVerifiedNotice] = useState(false);

  // Detect a user returning to /login after clicking the Firebase verification link.
  // Relies strictly on Firebase's refreshed emailVerified state, never URL params.
  useEffect(() => {
    if (dismissedVerifiedNotice) return;

    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active || !fbUser) return;

      const isPasswordUser = fbUser.providerData.some(
        (p) => p.providerId === 'password',
      );
      if (!isPasswordUser) return;

      try {
        await reload(fbUser);
        if (active && fbUser.emailVerified && fbUser.email) {
          setVerifiedNoticeEmail(fbUser.email);
        }
      } catch {
        // Ignore transient reload errors on page load.
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [dismissedVerifiedNotice]);

  const handleContinueToLogin = async () => {
    const confirmedEmail = verifiedNoticeEmail;
    setDismissedVerifiedNotice(true);
    setVerifiedNoticeEmail(null);
    if (confirmedEmail) {
      setEmail(confirmedEmail);
    }
    // Ensure user logs in manually with their password (no auto-login after verification).
    await signOut(auth).catch(() => null);
  };

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const getSafeRedirect = () => {
    if (typeof window === 'undefined') return null;
    const value = new URLSearchParams(window.location.search).get('redirect');
    if (value && value.startsWith('/') && !value.startsWith('//')) {
      return value;
    }
    return null;
  };

  // ROLE-BASED REDIRECTION
  const redirectByRole = (role: string) => {
    const intended = getSafeRedirect();
    if (intended && role === 'customer') {
      router.replace(intended);
      router.refresh();
      return;
    }

    if (role === 'super_admin') {
      router.replace('/super_admin');
    } else if (role === 'admin') {
      router.replace('/admin');
    } else if (role === 'customer') {
      router.replace(intended || '/');
    } else {
      setError('Your account has an unrecognized role.');
      return;
    }

    router.refresh();
  };

  // EMAIL/PASSWORD LOGIN WITH FIREBASE + NESTJS + POSTGRESQL
  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError('');
    setNeedsVerification(false);
    setLoading(true);

    try {
      // STEP 1: Firebase email/password authentication
      const result = await signInWithEmailAndPassword(auth, email, password);

      // Refresh Firebase user state so newly clicked verification links are reflected immediately
      await reload(result.user);

      if (!result.user.emailVerified) {
        await signOut(auth).catch(() => null);
        setNeedsVerification(true);
        setError(
          'Your email is not verified yet. Please check your inbox and click the verification link before logging in.',
        );
        return;
      }

      // STEP 2: Force-refresh Firebase ID token so email_verified=true reaches NestJS
      const idToken = await result.user.getIdToken(true);

      // STEP 3: Send token to NestJS (with credentials so HTTP-only cookies persist)
      const response = await fetch('/api/auth/firebase', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({}),
      });

      const data = await response.json();

      // STEP 4: Handle backend response
      if (!response.ok) {
        if (response.status === 401 && /verify your email/i.test(data.message || '')) {
          await signOut(auth).catch(() => null);
          setNeedsVerification(true);
          setError(
            'Your email is not verified yet. Please check your inbox and click the verification link before logging in.',
          );
          return;
        }
        setError(data.message || 'Unable to sign in. Please try again.');
        return;
      }

      // STEP 5: Check role and redirect
      if (!data.user?.role) {
        setError('Unable to retrieve your account role.');
        return;
      }

      redirectByRole(data.user.role);
    } catch (error: unknown) {
      console.error('Email/password login error:', error);

      const firebaseError = error as { code?: string };

      switch (firebaseError.code) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
        case 'auth/invalid-credential':
          setError('Invalid email or password.');
          break;

        case 'auth/invalid-email':
          setError('Please enter a valid email address.');
          break;

        case 'auth/user-disabled':
          setError('This account has been disabled.');
          break;

        case 'auth/too-many-requests':
          setError('Too many attempts. Please try again later.');
          break;

        case 'auth/network-request-failed':
          setError('Network error. Please check your connection.');
          break;

        default:
          setError('Unable to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // RESEND VERIFICATION EMAIL (signs out immediately so no unverified session remains)
  const handleResendVerification = async () => {
    if (resending || resendCooldown > 0 || !email || !password) return;

    try {
      setResending(true);
      const result = await signInWithEmailAndPassword(auth, email, password);
      await reload(result.user);

      if (result.user.emailVerified) {
        notify.success('Your email is already verified! Click Sign in to continue.');
        setNeedsVerification(false);
        setError('');
        return;
      }

      await sendEmailVerification(result.user);
      await signOut(auth).catch(() => null);
      setResendCooldown(60);
      notify.success('Verification email resent! Please check your inbox and spam folder.');
    } catch (err: unknown) {
      await signOut(auth).catch(() => null);
      const code = (err as { code?: string })?.code;
      if (code === 'auth/too-many-requests') {
        notify.warning('Too many requests. Please wait a minute before trying again.');
      } else {
        notify.error('Unable to resend verification email. Check your email and password.');
      }
    } finally {
      setResending(false);
    }
  };

  // GOOGLE LOGIN WITH FIREBASE + NESTJS + POSTGRESQL
  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);

    try {
      // STEP 1: Firebase Google authentication
      const provider = new GoogleAuthProvider();

      const result = await signInWithPopup(auth, provider);

      // STEP 2: Get Firebase ID token
      const idToken = await result.user.getIdToken();

      // STEP 3: Send token to NestJS
      const response = await fetch('/api/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });

      const data = await response.json();

      // STEP 4: Handle backend response
      if (!response.ok) {
        setError(
          typeof data.message === 'string'
            ? data.message
            : 'Google sign-in failed. Please try again.',
        );
        return;
      }

      // STEP 5: Check role and redirect
      if (!data.user?.role) {
        setError('Unable to retrieve your account role.');
        return;
      }

      console.log('Google login successful:', data.user);

      redirectByRole(data.user.role);
    } catch (error: unknown) {
      console.error('Google sign-in error:', error);

      const firebaseError = error as { code?: string };

      if (firebaseError.code === 'auth/popup-closed-by-user') {
        return;
      }

      if (firebaseError.code === 'auth/popup-blocked') {
        setError('Your browser blocked the Google sign-in popup.');
      } else {
        setError('Google sign-in failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative isolate h-dvh w-full overflow-hidden bg-page-bg">
      {/* Full viewport background split */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-0 hidden w-1/2 bg-text-heading lg:block" />

      <div className="relative z-10 mx-auto grid h-full max-w-7xl grid-cols-1 px-3.5 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* LEFT SIDE */}
        <section className="relative hidden h-full flex-col justify-between overflow-hidden py-10 pr-10 text-white lg:flex">
          <Link
            href="/"
            aria-label="FreshMartBD Home"
            className="relative z-10 inline-flex items-center gap-3"
          >
            <img
              src="/images/freshmart-logo.png"
              alt="FreshMartBD"
              className="h-14 w-14 object-contain"
            />
            <span className="text-2xl font-black tracking-tight">
              <span className="text-white">FreshMart</span>
              <span className="text-[#A9D58D]">BD</span>
            </span>
          </Link>

          <div className="relative z-10 max-w-lg">
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.25em] text-soft-aqua">
              Welcome back
            </p>

            <h1 className="text-5xl font-black leading-tight tracking-tight text-white xl:text-6xl">
              Fresh choices.
              <br />
              <span className="text-brand-aqua">Better living.</span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-white/85">
              Your everyday essentials are just a few clicks away. Sign in and
              enjoy a simpler shopping experience.
            </p>

            <div className="mt-10 flex items-center gap-3">
              <div className="h-2 w-10 rounded-full bg-brand-aqua" />
              <div className="h-2 w-2 rounded-full bg-white/30" />
              <div className="h-2 w-2 rounded-full bg-white/30" />
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-sm font-medium text-soft-aqua">
            <span>© 2026 FreshMart BD</span>
            <span>Freshness delivered.</span>
          </div>

          <div className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full border-[50px] border-brand-aqua/15" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full border-[60px] border-brand-aqua/15" />
        </section>

        {/* RIGHT SIDE */}
        <section className="flex h-full items-center justify-center bg-page-bg py-6 lg:py-0">
          <div className="ml-auto w-full max-w-md">
            {/* Mobile Logo */}
            <Link
              href="/"
              aria-label="FreshMartBD Home"
              className="mb-10 flex items-center justify-center gap-2.5 lg:hidden"
            >
              <img
                src="/images/freshmart-logo.png"
                alt="FreshMartBD"
                className="h-14 w-14 object-contain"
              />
              <span className="text-2xl font-black tracking-tight">
                <span className="text-[#193F2D]">FreshMart</span>
                <span className="text-[#3E9A54]">BD</span>
              </span>
            </Link>

            {/* Verification Success Screen (shown only when Firebase confirms emailVerified === true) */}
            {verifiedNoticeEmail ? (
              <div className="rounded-3xl border border-border-subtle bg-card-surface p-7 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
                  <CheckCircle2 size={34} strokeWidth={2.2} />
                </div>

                <h2 className="mt-5 text-2xl font-black tracking-tight text-text-heading">
                  Email Verified Successfully!
                </h2>

                <p className="mt-3 text-sm leading-6 text-text-secondary">
                  Your email address{' '}
                  <span className="font-bold text-text-heading">
                    {verifiedNoticeEmail}
                  </span>{' '}
                  has been verified. You can now log in to your FreshMart
                  account.
                </p>

                <button
                  type="button"
                  onClick={handleContinueToLogin}
                  className="mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-teal text-sm font-bold text-white shadow-lg shadow-[0_10px_24px_var(--shadow-teal)] transition hover:bg-brand-teal-hover"
                >
                  Continue to Login
                  <ArrowRight size={17} />
                </button>
              </div>
            ) : (
              <>
            {/* Heading */}
            <div className="mb-8">
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.2em] text-brand-teal">
                Welcome back
              </p>

              <h2 className="text-3xl font-extrabold tracking-tight text-text-heading">
                Sign in to your account
              </h2>

              <p className="mt-3 text-sm leading-6 text-text-secondary">
                Enter your details below to access your account.
              </p>
            </div>

            {/* Login Form */}
            <form onSubmit={handleLogin} className="space-y-5">
              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-semibold text-text-heading"
                >
                  Email address
                </label>

                <input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="email"
                  className="h-12 w-full rounded-xl border border-border-subtle bg-card-surface px-4 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/15"
                />
              </div>

              {/* Password */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-sm font-semibold text-text-heading"
                  >
                    Password
                  </label>

                  <button
                    type="button"
                    className="text-xs font-semibold text-brand-teal transition hover:text-brand-teal-hover"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    autoComplete="current-password"
                    className="h-12 w-full rounded-xl border border-border-subtle bg-card-surface px-4 pr-12 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/15"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary transition hover:text-brand-teal"
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div>
                <label className="flex cursor-pointer items-center gap-2 text-sm text-text-secondary">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand-teal"
                  />
                  Remember me
                </label>
              </div>

              {/* Error Message */}
              {error && (
<<<<<<< HEAD
                <div role="alert" className="space-y-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                  <p>{error}</p>
                  {needsVerification && (
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resending || resendCooldown > 0}
                      className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-brand-teal underline underline-offset-2 transition hover:text-brand-teal-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <RefreshCw
                        size={14}
                        className={resending ? 'animate-spin' : ''}
                      />
                      {resending
                        ? 'Sending...'
                        : resendCooldown > 0
                          ? `Resend Verification Email (${resendCooldown}s)`
                          : 'Resend Verification Email'}
                    </button>
                  )}
                </div>
=======
                <p
                  role="alert"
                  className="whitespace-pre-line rounded-xl border border-error-border bg-error-soft px-4 py-3 text-sm leading-6 text-error"
                >
                  {error}
                </p>
>>>>>>> origin/test
              )}

              {/* Sign In */}
              <button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-xl bg-brand-teal text-sm font-bold text-white shadow-lg shadow-[0_10px_24px_var(--shadow-teal)] transition hover:bg-brand-teal-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-border-subtle" />
              <span className="text-xs font-medium text-text-secondary">
                OR CONTINUE WITH
              </span>
              <div className="h-px flex-1 bg-border-subtle" />
            </div>

            {/* Google Login */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-border-subtle bg-card-surface text-sm font-semibold text-text-heading transition hover:border-brand-teal hover:bg-soft-aqua/40 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 48 48"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 37.9 46.98 31.7 46.98 24.55z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59A14.5 14.5 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>

              {loading ? 'Please wait...' : 'Continue with Google'}
            </button>

            {/* Register */}
            <p className="mt-8 text-center text-sm text-text-secondary">
              Don't have an account?{' '}
              <Link
                href="/register"
                className="font-bold text-brand-teal transition hover:text-brand-teal-hover"
              >
                Create account
              </Link>
            </p>

            {/* Footer */}
            <div className="mt-8 flex items-center gap-4">
              <div className="h-px flex-1 bg-border-subtle" />
              <span className="text-xs font-semibold tracking-widest text-text-secondary">
                FRESHMART BD
              </span>
              <div className="h-px flex-1 bg-border-subtle" />
            </div>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
