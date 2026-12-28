'use client';

import { motion, useReducedMotion } from 'framer-motion';

export interface GlobalLoaderProps {
  /** 'full' fills the viewport for route transitions; 'inline' fits neatly inside cards or sections. */
  variant?: 'full' | 'inline';
  /** Primary status message shown beneath or beside the emblem. */
  message?: string;
  /** Optional secondary hint shown in full-page mode. */
  subtitle?: string;
  className?: string;
}

const particles = [
  { top: '14%', left: '16%', size: 8, delay: 0, duration: 4.2 },
  { top: '20%', left: '82%', size: 10, delay: 0.4, duration: 4.8 },
  { top: '72%', left: '20%', size: 7, delay: 0.85, duration: 4.5 },
  { top: '76%', left: '78%', size: 9, delay: 1.2, duration: 5.0 },
  { top: '42%', left: '10%', size: 6, delay: 0.6, duration: 3.9 },
  { top: '48%', left: '88%', size: 6, delay: 1.0, duration: 4.3 },
  { top: '30%', left: '34%', size: 4, delay: 1.5, duration: 3.6 },
  { top: '66%', left: '64%', size: 5, delay: 0.3, duration: 4.1 },
];

function BotanicalLeafEmblem({
  size,
  prefersReduced,
}: {
  size: number;
  prefersReduced: boolean | null;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="fm-living-leaf-grad"
          x1="14"
          y1="52"
          x2="52"
          y2="10"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#193F2D" />
          <stop offset="55%" stopColor="#245B3C" />
          <stop offset="100%" stopColor="#A9D58D" />
        </linearGradient>
        <linearGradient
          id="fm-living-leaf-highlight"
          x1="20"
          y1="44"
          x2="48"
          y2="16"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#A9D58D" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#A9D58D" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      {/* Main botanical leaf silhouette */}
      <path
        d="M16 49C16 26 30 12 52 12C52 34 38 49 16 49Z"
        fill="url(#fm-living-leaf-grad)"
      />
      {/* Secondary sculpted leaf accent */}
      <path
        d="M16 49C19 36 27 25 40 19C34 32 25 42 16 49Z"
        fill="url(#fm-living-leaf-highlight)"
      />
      {/* Central midrib vein */}
      <motion.path
        d="M13 52C20 44 33 31 48 16"
        stroke="#FFFFFF"
        strokeOpacity="0.85"
        strokeWidth="2.1"
        strokeLinecap="round"
        initial={prefersReduced ? false : { pathLength: 0.2, opacity: 0.5 }}
        animate={{ pathLength: 1, opacity: [0.65, 1, 0.65] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* Delicate lateral veins */}
      <path
        d="M27 38L24 30M34 31L31 24M33 32L41 34M26 39L33 41"
        stroke="#A9D58D"
        strokeOpacity="0.7"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function GlobalLoader({
  variant = 'full',
  message = 'Preparing fresh essentials...',
  subtitle = 'FreshMart BD — Quality groceries, delivered.',
  className = '',
}: GlobalLoaderProps) {
  const prefersReduced = useReducedMotion();

  if (variant === 'inline') {
    return (
      <motion.div
        role="status"
        aria-live="polite"
        initial={prefersReduced ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className={`inline-flex items-center gap-3 rounded-full border border-[#193F2D]/12 bg-[#FFFFFF] px-4 py-2.5 shadow-[0_10px_28px_rgba(25,63,45,0.08)] ${className}`}
      >
        <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F8F2]">
          {/* Organic outer orbit ring */}
          <motion.svg
            aria-hidden="true"
            viewBox="0 0 36 36"
            className="absolute inset-0 h-full w-full"
            animate={prefersReduced ? undefined : { rotate: 360 }}
            transition={{ duration: 2.4, repeat: Infinity, ease: 'linear' }}
          >
            <circle
              cx="18"
              cy="18"
              r="16"
              fill="none"
              stroke="#A9D58D"
              strokeOpacity="0.4"
              strokeWidth="2"
            />
            <path
              d="M18 2 A16 16 0 0 1 34 18"
              fill="none"
              stroke="#245B3C"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="34" cy="18" r="2.2" fill="#193F2D" />
          </motion.svg>

          {/* Compact floating botanical leaf */}
          <motion.span
            animate={prefersReduced ? undefined : { scale: [1, 1.08, 1] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
            className="relative flex items-center justify-center"
          >
            <BotanicalLeafEmblem size={18} prefersReduced={prefersReduced} />
          </motion.span>
        </span>

        <span className="text-sm font-semibold tracking-tight text-[#193F2D]">
          {message}
        </span>
      </motion.div>
    );
  }

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={message}
      initial={prefersReduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={prefersReduced ? undefined : { opacity: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={`relative flex min-h-[72vh] w-full flex-col items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#FFFFFF_0%,#F5F8F2_100%)] px-6 py-20 ${className}`}
    >
      {/* Soft breathing radial emerald illumination */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReduced
            ? undefined
            : { scale: [0.94, 1.08, 0.94], opacity: [0.7, 1, 0.7] }
        }
        transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(169,213,141,0.32)_0%,rgba(36,91,60,0.06)_42%,rgba(245,248,242,0)_72%)]"
      />

      {/* Subtle floating green particles */}
      {!prefersReduced &&
        particles.map((p, index) => (
          <motion.span
            key={index}
            aria-hidden="true"
            animate={{
              y: [0, -14, 0],
              x: [0, index % 2 === 0 ? 5 : -5, 0],
              opacity: [0.25, 0.78, 0.25],
              scale: [0.85, 1.12, 0.85],
            }}
            transition={{
              duration: p.duration,
              repeat: Infinity,
              delay: p.delay,
              ease: 'easeInOut',
            }}
            style={{
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
            }}
            className="pointer-events-none absolute rounded-full bg-[radial-gradient(circle,#A9D58D_0%,#245B3C_100%)]"
          />
        ))}

      {/* Living Emerald emblem stage */}
      <div className="relative z-10 flex h-40 w-40 items-center justify-center">
        {/* Outer organic orbiting ring with dew-drop node */}
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 160 160"
          className="absolute inset-0 h-full w-full"
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'linear' }}
        >
          <circle
            cx="80"
            cy="80"
            r="72"
            fill="none"
            stroke="#A9D58D"
            strokeOpacity="0.32"
            strokeWidth="1.5"
            strokeDasharray="6 8"
          />
          <path
            d="M80 8 A72 72 0 0 1 144 48"
            fill="none"
            stroke="#245B3C"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="144" cy="48" r="4.5" fill="#A9D58D" />
          <circle cx="144" cy="48" r="2.2" fill="#193F2D" />
        </motion.svg>

        {/* Middle counter-rotating organic ring */}
        <motion.div
          aria-hidden="true"
          animate={prefersReduced ? undefined : { rotate: -360 }}
          transition={{ duration: 6.6, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-5 rounded-[47%_53%_52%_48%/54%_46%_54%_46%] border border-[#245B3C]/25 bg-[#FFFFFF]/40"
        />

        {/* Inner floating botanical leaf card with cinematic light sweep */}
        <motion.div
          animate={
            prefersReduced
              ? undefined
              : { y: [0, -7, 0], rotate: [-1.5, 1.5, -1.5] }
          }
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[2rem] border border-[#193F2D]/10 bg-[#FFFFFF] shadow-[0_22px_50px_rgba(25,63,45,0.16)]"
        >
          {/* Soft internal emerald aura */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(169,213,141,0.3),transparent_68%)]"
          />

          {/* Cinematic diagonal light sweep */}
          {!prefersReduced && (
            <motion.span
              aria-hidden="true"
              initial={{ x: '-140%' }}
              animate={{ x: '240%' }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                repeatDelay: 0.7,
                ease: [0.4, 0, 0.2, 1],
              }}
              className="pointer-events-none absolute inset-y-0 w-10 -skew-x-12 bg-[linear-gradient(90deg,transparent_0%,rgba(255,255,255,0.85)_50%,transparent_100%)]"
            />
          )}

          <div className="relative z-10">
            <BotanicalLeafEmblem size={54} prefersReduced={prefersReduced} />
          </div>
        </motion.div>
      </div>

      {/* Elegant logo & text reveal */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 mt-6 text-center"
      >
        <div className="inline-flex items-center gap-2">
          <span className="text-2xl font-black tracking-tight text-[#193F2D]">
            FreshMart
          </span>
          <span className="rounded-md bg-[#A9D58D]/35 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#245B3C]">
            BD
          </span>
        </div>

        <motion.p
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.26 }}
          className="mt-2.5 text-sm font-semibold text-[#245B3C]"
        >
          {message}
        </motion.p>

        {subtitle && (
          <motion.p
            initial={prefersReduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.36 }}
            className="mt-1 text-xs text-[#829084]"
          >
            {subtitle}
          </motion.p>
        )}

        {/* Slim animated emerald light rail */}
        <div className="mx-auto mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-[#193F2D]/10">
          <motion.div
            aria-hidden="true"
            initial={prefersReduced ? { x: '0%' } : { x: '-100%' }}
            animate={prefersReduced ? { x: '0%' } : { x: '220%' }}
            transition={{
              duration: 1.7,
              repeat: Infinity,
              ease: [0.45, 0, 0.55, 1],
            }}
            className="h-full w-2/5 rounded-full bg-[linear-gradient(90deg,rgba(169,213,141,0.3)_0%,#245B3C_55%,#193F2D_100%)]"
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
