'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Check,
  MailCheck,
  RefreshCw,
} from 'lucide-react';

import {
  createUserWithEmailAndPassword,
  reload,
  sendEmailVerification,
  signOut,
  updateProfile,
} from 'firebase/auth';

import { auth } from '@/lib/firebase';
import {
  PASSWORD_VALIDATION_MESSAGE,
  isValidPassword,
} from '@/lib/auth-schema';
import { notify } from '@/components/ui/ToastProvider';

export default function RegisterPage() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [registeredEmail, setRegisteredEmail] = useState('');

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const [formData, setFormData] = useState({
    firstName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    address: '',
  });

  const updateField = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'password') {
        setPasswordError(
          value && !isValidPassword(value) ? PASSWORD_VALIDATION_MESSAGE : '',
        );
        if (next.confirmPassword) {
          setConfirmPasswordError(
            value !== next.confirmPassword ? 'Passwords do not match.' : '',
          );
        } else {
          setConfirmPasswordError('');
        }
      } else if (field === 'confirmPassword') {
        setConfirmPasswordError(
          value && next.password !== value ? 'Passwords do not match.' : '',
        );
      }
      return next;
    });
    setError('');
  };

  const handleNext = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setStep(2);
  };

  const handleBack = () => {
    setError('');
    setStep(1);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!isValidPassword(formData.password)) {
      setPasswordError(PASSWORD_VALIDATION_MESSAGE);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setConfirmPasswordError('Passwords do not match.');
      setError('Passwords do not match.');
      return;
    }

    setPasswordError('');
    setConfirmPasswordError('');
    setLoading(true);

    try {
      const normalizedEmail = formData.email.trim().toLowerCase();
      let firebaseUser =
        auth.currentUser &&
        auth.currentUser.email?.trim().toLowerCase() === normalizedEmail
          ? auth.currentUser
          : null;

      // 1. Create Firebase account only if not already created during a previous partial attempt
      if (!firebaseUser) {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          normalizedEmail,
          formData.password,
        );
        firebaseUser = userCredential.user;

        // 2. Set user's display name
        await updateProfile(firebaseUser, {
          displayName: formData.firstName.trim(),
        });

        // 3. Automatically send Firebase email verification (email/password signup only)
        await sendEmailVerification(firebaseUser);
      }

      // 4. Get fresh Firebase ID token and register/sync the PostgreSQL user record.
      // Backend intentionally returns 401 (no cookies/session) until the email is verified.
      const idToken = await firebaseUser.getIdToken(true);

      const response = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          name: formData.firstName.trim(),
          phone: formData.phone.trim(),
        }),
      });

      // 401 with verification message is expected here for newly created unverified accounts.
      if (!response.ok && response.status !== 401) {
        const result = await response.json().catch(() => ({}));
        throw new Error(
          result.message ||
            'Your Firebase account was created and verification email was sent, but syncing with FreshMart failed. Click Create account again to retry syncing.',
        );
      }

      // 5. Show verification confirmation screen with resend cooldown
      setRegisteredEmail(normalizedEmail);
      setVerificationSent(true);
      setResendCooldown(60);
      notify.success('Verification email sent! Please check your inbox.');
    } catch (err: unknown) {
      console.error('Registration error:', err);

      const errorCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? String(err.code)
          : '';

      const errorMessage = err instanceof Error ? err.message : '';

      const firebaseErrors: Record<string, string> = {
        'auth/email-already-in-use': 'This email is already registered.',
        'auth/invalid-email': 'Please enter a valid email address.',
        'auth/weak-password': 'Please choose a stronger password.',
        'auth/network-request-failed':
          'Network error. Please check your connection.',
      };

      setError(
        firebaseErrors[errorCode] ||
          errorMessage ||
          'Unable to register. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (resending || resendCooldown > 0) return;

    try {
      setResending(true);
      const currentUser = auth.currentUser;

      if (!currentUser) {
        notify.info('Please log in with your email and password to resend the verification email.');
        router.push('/login');
        return;
      }

      await reload(currentUser);

      if (currentUser.emailVerified) {
        notify.success('Your email is already verified! You can sign in now.');
        router.push('/login');
        return;
      }

      await sendEmailVerification(currentUser);
      setResendCooldown(60);
      notify.success('Verification email resent! Check your inbox and spam folder.');
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String(err.code)
          : '';
      if (code === 'auth/too-many-requests') {
        notify.warning('Too many requests. Please wait a minute before trying again.');
      } else {
        notify.error('Unable to resend verification email. Please try again.');
      }
    } finally {
      setResending(false);
    }
  };

  const handleGoToLogin = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await signOut(auth).catch(() => null);
    }
    router.push('/login');
  };

  return (
    <main className="relative isolate min-h-dvh w-full overflow-hidden bg-page-bg">
      {/* Background */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-0 hidden w-1/2 bg-text-heading lg:block" />

      <div className="relative z-10 mx-auto grid min-h-dvh max-w-7xl grid-cols-1 px-3.5 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* LEFT SIDE */}
        <section className="relative hidden min-h-dvh flex-col justify-between overflow-hidden py-10 pr-10 text-white lg:flex">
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
              Join FreshMart BD
            </p>

            <h1 className="text-5xl font-black leading-tight tracking-tight text-white xl:text-6xl">
              Start fresh.
              <br />
              <span className="text-brand-aqua">Shop better.</span>
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-white/85">
              Create your account and discover a simpler way to shop for your
              everyday essentials. Fresh choices are just a few clicks away.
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
        <section className="flex min-h-dvh items-center justify-center bg-page-bg py-8 lg:py-10">
          <div className="ml-auto w-full max-w-md">
            {/* Mobile Logo */}
            <Link
              href="/"
              aria-label="FreshMartBD Home"
              className="mb-8 flex items-center justify-center gap-2.5 lg:hidden"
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

            {/* Verification Sent Confirmation Screen */}
            {verificationSent ? (
              <div className="rounded-3xl border border-border-subtle bg-card-surface p-7 text-center shadow-sm">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
                  <MailCheck size={32} />
                </div>

                <h2 className="mt-5 text-2xl font-black tracking-tight text-text-heading">
                  Check Your Email
                </h2>

                <p className="mt-3 text-sm leading-6 text-text-secondary">
                  We&apos;ve sent a verification link to{' '}
                  <span className="font-bold text-text-heading">
                    {registeredEmail}
                  </span>
                  . Please check your inbox and click the link to verify your
                  account.
                </p>

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resending || resendCooldown > 0}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-brand-teal/30 bg-soft-aqua/40 text-sm font-bold text-brand-teal transition hover:bg-soft-aqua/70 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <RefreshCw
                      size={16}
                      className={resending ? 'animate-spin' : ''}
                    />
                    {resending
                      ? 'Sending...'
                      : resendCooldown > 0
                        ? `Resend Verification Email (${resendCooldown}s)`
                        : 'Resend Verification Email'}
                  </button>

                  <button
                    type="button"
                    onClick={handleGoToLogin}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-teal text-sm font-bold text-white shadow-lg shadow-[0_10px_24px_var(--shadow-teal)] transition hover:bg-brand-teal-hover"
                  >
                    <ArrowLeft size={17} />
                    Back to Login
                  </button>
                </div>
              </div>
            ) : (
              <>
            {/* Heading */}
            <div className="mb-7">
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.2em] text-brand-teal">
                Get started
              </p>

              <h2 className="text-3xl font-extrabold tracking-tight text-text-heading">
                Create your account
              </h2>

              <p className="mt-3 text-sm leading-6 text-text-secondary">
                Complete these two simple steps to join FreshMart BD.
              </p>
            </div>

            {/* Step Progress */}
            <div className="mb-8">
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={`text-sm font-bold ${step === 1 ? 'text-brand-teal' : 'text-text-secondary'}`}
                >
                  Step 1 · Personal Information
                </span>

                <span
                  className={`text-sm font-bold ${step === 2 ? 'text-brand-teal' : 'text-text-secondary'}`}
                >
                  Step 2 · Account Details
                </span>
              </div>

              <div className="flex gap-2">
                <div
                  className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-brand-teal' : 'bg-border-subtle'}`}
                />
                <div
                  className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-brand-teal' : 'bg-border-subtle'}`}
                />
              </div>
            </div>

            {/* STEP 1 */}
            {step === 1 && (
              <form onSubmit={handleNext} className="space-y-5">
                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-2 block text-sm font-semibold text-text-heading"
                  >
                    First name
                  </label>

                  <input
                    id="firstName"
                    type="text"
                    placeholder="Enter your first name"
                    autoComplete="given-name"
                    required
                    value={formData.firstName}
                    onChange={(e) => updateField('firstName', e.target.value)}
                    className="h-12 w-full rounded-xl border border-border-subtle bg-card-surface px-4 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/15"
                  />
                </div>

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
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    className="h-12 w-full rounded-xl border border-border-subtle bg-card-surface px-4 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-semibold text-text-heading"
                  >
                    Phone number
                  </label>

                  <input
                    id="phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    autoComplete="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className="h-12 w-full rounded-xl border border-border-subtle bg-card-surface px-4 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/15"
                  />
                </div>

                <button
                  type="submit"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-teal text-sm font-bold text-white shadow-lg shadow-[0_10px_24px_var(--shadow-teal)] transition hover:bg-brand-teal-hover active:scale-[0.99]"
                >
                  Continue
                  <ArrowRight size={18} />
                </button>
              </form>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-semibold text-text-heading"
                  >
                    Password
                  </label>

                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Create a password"
                      autoComplete="new-password"
                      required
                      value={formData.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={
                        passwordError ? 'register-password-error' : undefined
                      }
                      className={`h-12 w-full rounded-xl border bg-card-surface px-4 pr-12 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:ring-4 ${
                        passwordError
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                          : 'border-border-subtle focus:border-brand-teal focus:ring-brand-teal/15'
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-brand-teal"
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>

                  {passwordError && (
                    <p
                      id="register-password-error"
                      role="alert"
                      className="mt-2 text-xs font-semibold text-red-600"
                    >
                      {passwordError}
                    </p>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-sm font-semibold text-text-heading"
                  >
                    Confirm password
                  </label>

                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Confirm your password"
                      autoComplete="new-password"
                      required
                      value={formData.confirmPassword}
                      onChange={(e) =>
                        updateField('confirmPassword', e.target.value)
                      }
                      aria-invalid={Boolean(confirmPasswordError)}
                      aria-describedby={
                        confirmPasswordError
                          ? 'register-confirm-password-error'
                          : undefined
                      }
                      className={`h-12 w-full rounded-xl border bg-card-surface px-4 pr-12 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:ring-4 ${
                        confirmPasswordError
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                          : 'border-border-subtle focus:border-brand-teal focus:ring-brand-teal/15'
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary hover:text-brand-teal"
                      aria-label={
                        showConfirmPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>
                  </div>

                  {confirmPasswordError && (
                    <p
                      id="register-confirm-password-error"
                      role="alert"
                      className="mt-2 text-xs font-semibold text-red-600"
                    >
                      {confirmPasswordError}
                    </p>
                  )}
                </div>

                {/* Address */}
                <div>
                  <label
                    htmlFor="address"
                    className="mb-2 block text-sm font-semibold text-text-heading"
                  >
                    Delivery address
                  </label>

                  <textarea
                    id="address"
                    placeholder="Enter your full delivery address"
                    autoComplete="street-address"
                    required
                    rows={3}
                    value={formData.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    className="w-full resize-none rounded-xl border border-border-subtle bg-card-surface px-4 py-3 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/15"
                  />
                </div>

                {/* API Error */}
                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
                  >
                    {error}
                  </p>
                )}

                {/* Terms */}
                <label className="flex cursor-pointer items-start gap-2 text-sm leading-5 text-text-secondary">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand-teal"
                  />
                  <span>
                    I agree to the{' '}
                    <Link
                      href="/terms"
                      className="font-semibold text-brand-teal hover:text-brand-teal-hover"
                    >
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link
                      href="/privacy"
                      className="font-semibold text-brand-teal hover:text-brand-teal-hover"
                    >
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>

                {/* Navigation Buttons */}
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleBack}
                    disabled={loading}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-border-subtle bg-card-surface text-sm font-bold text-text-heading transition hover:bg-soft-aqua/40 disabled:opacity-60"
                  >
                    <ArrowLeft size={18} />
                    Back
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex h-12 flex-[2] items-center justify-center gap-2 rounded-xl bg-brand-teal text-sm font-bold text-white shadow-lg shadow-[0_10px_24px_var(--shadow-teal)] transition hover:bg-brand-teal-hover active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? 'Creating account...' : 'Create account'}
                    {!loading && <Check size={18} />}
                  </button>
                </div>
              </form>
            )}

            {/* Google Sign Up */}
            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-border-subtle" />
              <span className="text-xs font-medium text-text-secondary">
                OR SIGN UP WITH
              </span>
              <div className="h-px flex-1 bg-border-subtle" />
            </div>

            <button
              type="button"
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-border-subtle bg-card-surface text-sm font-semibold text-text-heading transition hover:border-brand-teal hover:bg-soft-aqua/40 active:scale-[0.99]"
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
              Continue with Google
            </button>

            {/* Login Link */}
            <p className="mt-6 text-center text-sm text-text-secondary">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-bold text-brand-teal transition hover:text-brand-teal-hover"
              >
                Sign in
              </Link>
            </p>
              </>
            )}

            {/* Footer */}
            <div className="mt-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-border-subtle" />
              <span className="text-xs font-semibold tracking-widest text-text-secondary">
                FRESHMART BD
              </span>
              <div className="h-px flex-1 bg-border-subtle" />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
