'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Eye, EyeOff, ArrowLeft, ArrowRight, Check } from 'lucide-react';

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '',
    email: '',
    password: '',
    confirmPassword: '',
    address: '',
  });

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStep(2);
  };

  const handleBack = () => setStep(1);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match.');
      return;
    }

    console.log(formData);
  };

  return (
    <main className="relative isolate min-h-dvh w-full overflow-hidden bg-[#f5fbfc]">
      {/* Background */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-0 hidden w-1/2 bg-[#0b6fd0] lg:block" />

      <div className="relative z-10 mx-auto grid min-h-dvh max-w-7xl grid-cols-1 px-3.5 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* LEFT SIDE */}
        <section className="relative hidden min-h-dvh flex-col justify-between overflow-hidden py-10 pr-10 text-[#041d4d] lg:flex">
          <Link
            href="/"
            className="relative z-10 inline-flex items-center gap-3"
          >
            <span className="text-3xl">🛒</span>
            <span className="text-2xl font-extrabold tracking-tight text-[#A3B18A]">
              FreshMart BD
            </span>
          </Link>

          <div className="relative z-10 max-w-lg">
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.25em] text-[#A3B18A]">
              Join FreshMart BD
            </p>

            <h1 className="text-5xl font-black leading-tight tracking-tight text-[#A3B18A] xl:text-6xl">
              Start fresh.
              <br />
              Shop better.
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-[#062867]">
              Create your account and discover a simpler way to shop for your
              everyday essentials. Fresh choices are just a few clicks away.
            </p>

            <div className="mt-10 flex items-center gap-3">
              <div className="h-2 w-10 rounded-full bg-[#041d4d]" />
              <div className="h-2 w-2 rounded-full bg-[#041d4d]/30" />
              <div className="h-2 w-2 rounded-full bg-[#041d4d]/30" />
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-between text-sm font-medium text-[#062867]">
            <span>© 2026 FreshMart BD</span>
            <span>Freshness delivered.</span>
          </div>

          <div className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full border-[50px] border-[#041d4d]/10" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full border-[60px] border-[#041d4d]/10" />
        </section>

        {/* RIGHT SIDE */}
        <section className="flex min-h-dvh items-center justify-center bg-[#f5fbfc] py-8 lg:py-10">
          <div className="ml-auto w-full max-w-md">
            {/* Mobile Logo */}
            <Link
              href="/"
              className="mb-8 flex items-center justify-center gap-2 lg:hidden"
            >
              <span className="text-3xl">🛒</span>
              <span className="text-2xl font-extrabold text-[#062867]">
                FreshMart BD
              </span>
            </Link>

            {/* Heading */}
            <div className="mb-7">
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.2em] text-[#0b6fd0]">
                Get started
              </p>

              <h2 className="text-3xl font-extrabold tracking-tight text-[#041d4d]">
                Create your account
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#8ca5b8]">
                Complete these two simple steps to join FreshMart BD.
              </p>
            </div>

            {/* Step Progress */}
            <div className="mb-8">
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={`text-sm font-bold ${step === 1 ? 'text-[#0b6fd0]' : 'text-[#8ca5b8]'}`}
                >
                  Step 1 · Personal Information
                </span>

                <span
                  className={`text-sm font-bold ${step === 2 ? 'text-[#0b6fd0]' : 'text-[#8ca5b8]'}`}
                >
                  Step 2 · Account Details
                </span>
              </div>

              <div className="flex gap-2">
                <div
                  className={`h-1.5 flex-1 rounded-full ${step >= 1 ? 'bg-[#0b6fd0]' : 'bg-[#d4ecfa]'}`}
                />
                <div
                  className={`h-1.5 flex-1 rounded-full ${step >= 2 ? 'bg-[#0b6fd0]' : 'bg-[#d4ecfa]'}`}
                />
              </div>
            </div>

            {/* STEP 1 */}
            {step === 1 && (
              <form onSubmit={handleNext} className="space-y-5">
                <div>
                  <label
                    htmlFor="firstName"
                    className="mb-2 block text-sm font-semibold text-[#062867]"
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
                    className="h-12 w-full rounded-xl border border-[#d4ecfa] bg-white px-4 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:ring-4 focus:ring-[#0b6fd0]/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-semibold text-[#062867]"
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
                    className="h-12 w-full rounded-xl border border-[#d4ecfa] bg-white px-4 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:ring-4 focus:ring-[#0b6fd0]/10"
                  />
                </div>

                <button
                  type="submit"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0b6fd0] text-sm font-bold text-[#041d4d] shadow-lg shadow-[#0b6fd0]/20 transition hover:bg-[#1a86eb] active:scale-[0.99]"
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
                    className="mb-2 block text-sm font-semibold text-[#062867]"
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
                      className="h-12 w-full rounded-xl border border-[#d4ecfa] bg-white px-4 pr-12 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:ring-4 focus:ring-[#0b6fd0]/10"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8ca5b8] hover:text-[#0b6fd0]"
                      aria-label={
                        showPassword ? 'Hide password' : 'Show password'
                      }
                    >
                      {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="mb-2 block text-sm font-semibold text-[#062867]"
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
                      className="h-12 w-full rounded-xl border border-[#d4ecfa] bg-white px-4 pr-12 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:ring-4 focus:ring-[#0b6fd0]/10"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8ca5b8] hover:text-[#0b6fd0]"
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
                </div>

                {/* Address */}
                <div>
                  <label
                    htmlFor="address"
                    className="mb-2 block text-sm font-semibold text-[#062867]"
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
                    className="w-full resize-none rounded-xl border border-[#d4ecfa] bg-white px-4 py-3 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:ring-4 focus:ring-[#0b6fd0]/10"
                  />
                </div>

                {/* Terms */}
                <label className="flex cursor-pointer items-start gap-2 text-sm leading-5 text-[#64728b]">
                  <input
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#0b6fd0]"
                  />
                  <span>
                    I agree to the{' '}
                    <Link
                      href="/terms"
                      className="font-semibold text-[#0b6fd0] hover:text-[#062867]"
                    >
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link
                      href="/privacy"
                      className="font-semibold text-[#0b6fd0] hover:text-[#062867]"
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
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#d4ecfa] bg-white text-sm font-bold text-[#062867] transition hover:bg-[#edf7fd]"
                  >
                    <ArrowLeft size={18} />
                    Back
                  </button>

                  <button
                    type="submit"
                    className="flex h-12 flex-[2] items-center justify-center gap-2 rounded-xl bg-[#0b6fd0] text-sm font-bold text-[#041d4d] shadow-lg shadow-[#0b6fd0]/20 transition hover:bg-[#1a86eb] active:scale-[0.99]"
                  >
                    Create account
                    <Check size={18} />
                  </button>
                </div>
              </form>
            )}

            {/* Google Sign Up */}
            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#d4ecfa]" />
              <span className="text-xs font-medium text-[#8ca5b8]">
                OR SIGN UP WITH
              </span>
              <div className="h-px flex-1 bg-[#d4ecfa]" />
            </div>

            <button
              type="button"
              className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#d4ecfa] bg-white text-sm font-semibold text-[#041d4d] transition hover:border-[#0b6fd0] hover:bg-[#edf7fd] active:scale-[0.99]"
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
            <p className="mt-6 text-center text-sm text-[#8ca5b8]">
              Already have an account?{' '}
              <Link
                href="/login"
                className="font-bold text-[#0b6fd0] transition hover:text-[#062867]"
              >
                Sign in
              </Link>
            </p>

            {/* Footer */}
            <div className="mt-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#d4ecfa]" />
              <span className="text-xs font-semibold tracking-widest text-[#8ca5b8]">
                FRESHMART BD
              </span>
              <div className="h-px flex-1 bg-[#d4ecfa]" />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
