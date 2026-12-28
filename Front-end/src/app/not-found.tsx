'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Home, Leaf, ShoppingBasket } from 'lucide-react';

export default function NotFound() {
  const prefersReduced = useReducedMotion();

  const fadeUp = (delay = 0) => ({
    initial: prefersReduced ? false : { opacity: 0, y: 18 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <main className="relative flex min-h-[78vh] w-full items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#FFFFFF_0%,#F5F8F2_100%)] px-4 py-16 sm:px-6 lg:px-8">
      {/* Subtle organic background shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#A9D58D]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-8 h-80 w-80 rounded-full bg-[#245B3C]/10 blur-3xl"
      />

      <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center text-center">
        {/* Floating grocery-inspired 404 illustration */}
        <motion.div
          {...fadeUp(0)}
          className="relative mb-6 flex items-center justify-center"
        >
          {/* Floating leaf accents */}
          <motion.span
            aria-hidden="true"
            animate={
              prefersReduced ? undefined : { y: [0, -8, 0], rotate: [-8, 4, -8] }
            }
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -left-6 -top-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFFFFF] text-[#245B3C] shadow-[0_10px_24px_rgba(25,63,45,0.1)] ring-1 ring-[#193F2D]/8 sm:-left-10"
          >
            <Leaf size={18} strokeWidth={2.2} />
          </motion.span>

          <motion.span
            aria-hidden="true"
            animate={
              prefersReduced ? undefined : { y: [0, 7, 0], rotate: [8, -6, 8] }
            }
            transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -right-5 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-[#A9D58D]/40 text-[#193F2D] shadow-sm sm:-right-9"
          >
            <ShoppingBasket size={16} strokeWidth={2.2} />
          </motion.span>

          {/* 404 typography with central basket illustration */}
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="select-none text-[clamp(4.5rem,14vw,7.5rem)] font-black leading-none tracking-tighter text-[#193F2D]">
              4
            </span>

            <motion.div
              animate={prefersReduced ? undefined : { y: [0, -6, 0] }}
              transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
              className="relative flex h-24 w-24 items-center justify-center rounded-[2rem] bg-[#FFFFFF] shadow-[0_20px_44px_rgba(25,63,45,0.14)] ring-1 ring-[#193F2D]/10 sm:h-32 sm:w-32 sm:rounded-[2.5rem]"
            >
              <svg
                viewBox="0 0 96 96"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="h-16 w-16 sm:h-22 sm:w-22"
                aria-hidden="true"
              >
                {/* Soft circle backdrop */}
                <circle cx="48" cy="48" r="40" fill="#F5F8F2" />
                {/* Sprouting leaf */}
                <path
                  d="M48 39C48 27 56 18 68 17C67 29 59 38 48 39Z"
                  fill="#A9D58D"
                  stroke="#245B3C"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M48 39C48 30 42 23 33 22C34 31 40 38 48 39Z"
                  fill="#245B3C"
                />
                {/* Basket handle */}
                <path
                  d="M32 45L40 30M64 45L56 30"
                  stroke="#193F2D"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                {/* Basket rim */}
                <rect
                  x="18"
                  y="44"
                  width="60"
                  height="9"
                  rx="4.5"
                  fill="#245B3C"
                />
                {/* Basket body */}
                <path
                  d="M23 53H73L68 74C67.4 76.5 65.2 78.2 62.6 78.2H33.4C30.8 78.2 28.6 76.5 28 74L23 53Z"
                  fill="#193F2D"
                />
                {/* Basket woven highlights */}
                <path
                  d="M36 60V71M48 60V71M60 60V71"
                  stroke="#A9D58D"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeOpacity="0.85"
                />
              </svg>
            </motion.div>

            <span className="select-none text-[clamp(4.5rem,14vw,7.5rem)] font-black leading-none tracking-tighter text-[#193F2D]">
              4
            </span>
          </div>
        </motion.div>

        {/* Pill label */}
        <motion.span
          {...fadeUp(0.08)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#A9D58D]/30 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[#245B3C]"
        >
          <Leaf size={13} strokeWidth={2.4} aria-hidden="true" />
          Page Not Found
        </motion.span>

        {/* Heading & friendly copy */}
        <motion.h1
          {...fadeUp(0.14)}
          className="mt-5 text-[clamp(2rem,4.5vw,3rem)] font-black tracking-tight text-[#193F2D]"
        >
          Oops! Page not found.
        </motion.h1>

        <motion.p
          {...fadeUp(0.2)}
          className="mt-3 max-w-md text-base leading-relaxed text-[#829084]"
        >
          Looks like this aisle is empty. The page you&apos;re looking for may
          have been moved, removed, or the link might be mistyped.
        </motion.p>

        {/* Actions */}
        <motion.div
          {...fadeUp(0.26)}
          className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
        >
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#193F2D] px-7 py-3.5 text-sm font-bold text-[#FFFFFF] shadow-[0_12px_28px_rgba(25,63,45,0.2)] transition hover:-translate-y-0.5 hover:bg-[#245B3C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B3C] sm:w-auto"
          >
            <Home size={16} strokeWidth={2.3} aria-hidden="true" />
            Back to Home
          </Link>

          <Link
            href="/products"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#193F2D]/20 bg-[#FFFFFF] px-7 py-3.5 text-sm font-bold text-[#193F2D] shadow-[0_6px_20px_rgba(25,63,45,0.06)] transition hover:-translate-y-0.5 hover:border-[#245B3C] hover:bg-[#F5F8F2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#245B3C] sm:w-auto"
          >
            Explore Products
            <ArrowRight size={16} strokeWidth={2.3} aria-hidden="true" />
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
