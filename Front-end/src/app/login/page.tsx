'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="relative isolate h-dvh w-full overflow-hidden bg-[#f5fbfc]">
      {/* Full viewport background split */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-0 hidden w-1/2 bg-[#0b6fd0] lg:block" />

      <div className="relative z-10 mx-auto grid h-full max-w-7xl grid-cols-1 px-3.5 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* LEFT SIDE */}
        <section className="relative hidden h-full flex-col justify-between overflow-hidden py-10 pr-10 text-[#041d4d] lg:flex">
          {/* Logo */}
          <Link
            href="/"
            className="relative z-10 inline-flex items-center gap-3"
          >
            <span className="text-3xl">🛒</span>
            <span className="text-2xl font-extrabold tracking-tight text-[#A3B18A]">
              FreshMart BD
            </span>
          </Link>

          {/* Main Content */}
          <div className="relative z-10 max-w-lg">
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.25em] text-[#A3B18A]">
              Welcome back
            </p>

            <h1 className="text-5xl font-black leading-tight tracking-tight text-[#A3B18A] xl:text-6xl">
              Fresh choices.
              <br />
              Better living.
            </h1>

            <p className="mt-6 max-w-md text-base leading-7 text-[#062867]">
              Your everyday essentials are just a few clicks away. Sign in and
              enjoy a simpler shopping experience.
            </p>

            <div className="mt-10 flex items-center gap-3">
              <div className="h-2 w-10 rounded-full bg-[#041d4d]" />
              <div className="h-2 w-2 rounded-full bg-[#041d4d]/30" />
              <div className="h-2 w-2 rounded-full bg-[#041d4d]/30" />
            </div>
          </div>

          {/* Footer */}
          <div className="relative z-10 flex items-center justify-between text-sm font-medium text-[#062867]">
            <span>© 2026 FreshMart BD</span>
            <span>Freshness delivered.</span>
          </div>

          {/* Decorative Circles */}
          <div className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full border-[50px] border-[#041d4d]/10" />
          <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full border-[60px] border-[#041d4d]/10" />
        </section>

        {/* RIGHT SIDE */}
        <section className="flex h-full items-center justify-center bg-[#f5fbfc] py-6 lg:py-0">
          <div className="ml-auto w-full max-w-md">
            {/* Mobile Logo */}
            <Link
              href="/"
              className="mb-10 flex items-center justify-center gap-2 lg:hidden"
            >
              <span className="text-3xl">🛒</span>
              <span className="text-2xl font-extrabold text-[#062867]">
                FreshMart BD
              </span>
            </Link>

            {/* Heading */}
            <div className="mb-8">
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.2em] text-[#0b6fd0]">
                Welcome back
              </p>

              <h2 className="text-3xl font-extrabold tracking-tight text-[#041d4d]">
                Sign in to your account
              </h2>

              <p className="mt-3 text-sm leading-6 text-[#8ca5b8]">
                Enter your details below to access your account.
              </p>
            </div>

            {/* Login Form */}
            <form className="space-y-5">
              {/* Email */}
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
                  required
                  className="h-12 w-full rounded-xl border border-[#d4ecfa] bg-white px-4 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:ring-4 focus:ring-[#0b6fd0]/10"
                />
              </div>

              {/* Password */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-sm font-semibold text-[#062867]"
                  >
                    Password
                  </label>

                  <button
                    type="button"
                    className="text-xs font-semibold text-[#0b6fd0] transition hover:text-[#062867]"
                  >
                    Forgot password?
                  </button>
                </div>

                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    required
                    className="h-12 w-full rounded-xl border border-[#d4ecfa] bg-white px-4 pr-12 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:ring-4 focus:ring-[#0b6fd0]/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8ca5b8] transition hover:text-[#0b6fd0]"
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
                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#64728b]">
                  <input type="checkbox" className="h-4 w-4 accent-[#0b6fd0]" />
                  Remember me
                </label>
              </div>

              {/* Sign In */}
              <button
                type="submit"
                className="h-12 w-full rounded-xl bg-[#0b6fd0] text-sm font-bold text-[#041d4d] shadow-lg shadow-[#0b6fd0]/20 transition hover:bg-[#1a86eb] active:scale-[0.99]"
              >
                Sign in
              </button>
            </form>

            {/* Divider */}
            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-[#d4ecfa]" />
              <span className="text-xs font-medium text-[#8ca5b8]">
                OR CONTINUE WITH
              </span>
              <div className="h-px flex-1 bg-[#d4ecfa]" />
            </div>

            {/* Google Login */}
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

            {/* Register */}
            <p className="mt-8 text-center text-sm text-[#8ca5b8]">
              Don't have an account?{' '}
              <Link
                href="/register"
                className="font-bold text-[#0b6fd0] transition hover:text-[#062867]"
              >
                Create account
              </Link>
            </p>

            {/* Footer */}
            <div className="mt-8 flex items-center gap-4">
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
