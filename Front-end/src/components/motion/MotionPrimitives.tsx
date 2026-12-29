'use client';

import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  Check,
  ChevronRight,
  Heart,
  Loader2,
  Minus,
  Plus,
} from 'lucide-react';
import {
  EASE_LUXE,
  EASE_SMOOTH,
  SPRING_FLUID,
  SPRING_SNAPPY,
  SPRING_TACTILE,
  VIEWPORT_ONCE,
  isTouchDevice,
} from '@/lib/motion';

/* -------------------------------------------------------------------------- */
/* 1. MagneticElement — Magnetic Button / Magnetic CTA / Magnetic Navigation  */
/* -------------------------------------------------------------------------- */

export function MagneticElement({
  children,
  strength = 0.24,
  maxOffset = 8,
  className = '',
}: {
  children: ReactNode;
  strength?: number;
  maxOffset?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.6 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.6 });

  const handleMove = (event: MouseEvent<HTMLDivElement>) => {
    if (reduced || isTouchDevice() || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (event.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (event.clientY - (rect.top + rect.height / 2)) * strength;
    rawX.set(Math.max(-maxOffset, Math.min(maxOffset, dx)));
    rawY.set(Math.max(-maxOffset, Math.min(maxOffset, dy)));
  };

  const reset = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{ x, y }}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      className={`inline-flex ${className}`}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. TiltCard — 3D Product Tilt + Controlled Velocity Tilt                   */
/* -------------------------------------------------------------------------- */

export function TiltCard({
  children,
  className = '',
  maxTilt = 6,
  glare = true,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const lastPos = useRef<{ x: number; y: number; t: number } | null>(null);

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useMotionValue(0);

  const smoothRotateX = useSpring(rotateX, { stiffness: 260, damping: 24, mass: 0.7 });
  const smoothRotateY = useSpring(rotateY, { stiffness: 260, damping: 24, mass: 0.7 });
  const glareBackground = useTransform(
    [glareX, glareY],
    ([gx, gy]) =>
      `radial-gradient(240px circle at ${gx}% ${gy}%, rgba(255,255,255,0.28), transparent 65%)`,
  );

  const handleMove = (event: MouseEvent<HTMLDivElement>) => {
    if (reduced || isTouchDevice() || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    const now = performance.now();
    let velocityBoost = 1;
    if (lastPos.current) {
      const dt = Math.max(8, now - lastPos.current.t);
      const dist = Math.hypot(
        event.clientX - lastPos.current.x,
        event.clientY - lastPos.current.y,
      );
      const speed = dist / dt;
      velocityBoost = Math.min(1.45, 1 + speed * 0.25);
    }
    lastPos.current = { x: event.clientX, y: event.clientY, t: now };

    const clampedTilt = Math.min(maxTilt * 1.4, maxTilt * velocityBoost);
    rotateY.set((px - 0.5) * 2 * clampedTilt);
    rotateX.set((0.5 - py) * 2 * clampedTilt);
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacity.set(0.9);
  };

  const handleLeave = () => {
    lastPos.current = null;
    rotateX.set(0);
    rotateY.set(0);
    glareOpacity.set(0);
  };

  return (
    <div style={{ perspective: '900px' }} className="h-full">
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={
          reduced
            ? undefined
            : {
                rotateX: smoothRotateX,
                rotateY: smoothRotateY,
                transformStyle: 'preserve-3d',
              }
        }
        className={`relative h-full will-change-transform ${className}`}
      >
        {children}
        {glare && !reduced && (
          <motion.div
            aria-hidden="true"
            style={{
              opacity: glareOpacity,
              background: glareBackground,
            }}
            className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] transition-opacity duration-300"
          />
        )}
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. PriceFlip — Smooth Currency Value Transition                            */
/* -------------------------------------------------------------------------- */

export function PriceFlip({
  value,
  prefix = '৳',
  className = '',
}: {
  value: number | string;
  prefix?: string;
  className?: string;
}) {
  const numeric = Number(value);
  const formatted = Number.isNaN(numeric)
    ? `${prefix}${value}`
    : `${prefix}${numeric.toLocaleString('en-BD')}`;
  const reduced = useReducedMotion();

  if (reduced) {
    return <span className={className}>{formatted}</span>;
  }

  return (
    <span className={`inline-flex overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={formatted}
          initial={{ y: '75%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-75%', opacity: 0 }}
          transition={SPRING_SNAPPY}
          className="inline-block tabular-nums"
        >
          {formatted}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. LiquidHeartButton — Liquid Heart + Wishlist Pulse                       */
/* -------------------------------------------------------------------------- */

export function LiquidHeartButton({
  active,
  onToggle,
  label,
  size = 'md',
  className = '',
}: {
  active: boolean;
  onToggle: (event: MouseEvent<HTMLButtonElement>) => void;
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [pulseKey, setPulseKey] = useState(0);

  const dims = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const iconSize = size === 'sm' ? 15 : 17;

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!active) {
      setPulseKey((k) => k + 1);
    }
    onToggle(event);
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      aria-label={label}
      aria-pressed={active}
      whileTap={reduced ? undefined : { scale: 0.84 }}
      className={`relative flex ${dims} cursor-pointer items-center justify-center overflow-visible rounded-full border bg-card-surface/95 shadow-sm backdrop-blur-md transition-colors duration-200 ${
        active
          ? 'border-rose-200 text-rose-500 shadow-[0_6px_16px_rgba(244,63,94,0.22)]'
          : 'border-border-subtle text-text-secondary hover:border-rose-200 hover:text-rose-500'
      } ${className}`}
    >
      {/* Wishlist Pulse ring on activation */}
      {!reduced && pulseKey > 0 && (
        <motion.span
          key={pulseKey}
          aria-hidden="true"
          initial={{ scale: 0.7, opacity: 0.75 }}
          animate={{ scale: 1.9, opacity: 0 }}
          transition={{ duration: 0.52, ease: EASE_SMOOTH }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-rose-400"
        />
      )}

      {/* Liquid fill heart */}
      <motion.span
        animate={
          reduced
            ? undefined
            : active
              ? { scale: [1, 1.32, 0.94, 1.08, 1] }
              : { scale: 1 }
        }
        transition={{ duration: 0.42, ease: EASE_LUXE }}
        className="relative flex items-center justify-center"
      >
        <Heart
          size={iconSize}
          strokeWidth={2.1}
          fill={active ? 'currentColor' : 'none'}
          className="transition-[fill,transform] duration-250"
        />
      </motion.span>
    </motion.button>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. QuantitySpring — Tactile Quantity Stepper                               */
/* -------------------------------------------------------------------------- */

export function QuantitySpring({
  value,
  min = 1,
  max,
  disabled = false,
  onDecrement,
  onIncrement,
  className = '',
  compact = false,
}: {
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  onDecrement: () => void;
  onIncrement: () => void;
  className?: string;
  compact?: boolean;
}) {
  const reduced = useReducedMotion();
  const [dir, setDir] = useState<1 | -1>(1);
  const canDec = !disabled && value > min;
  const canInc = !disabled && (max === undefined || value < max);

  const btnSize = compact ? 'h-8 w-8' : 'h-11 w-11';

  return (
    <div
      className={`inline-flex items-center overflow-hidden rounded-xl border border-border-subtle bg-card-surface ${className}`}
    >
      <motion.button
        type="button"
        whileTap={reduced || !canDec ? undefined : { scale: 0.86 }}
        disabled={!canDec}
        onClick={() => {
          setDir(-1);
          onDecrement();
        }}
        aria-label="Decrease quantity"
        className={`flex ${btnSize} cursor-pointer items-center justify-center text-text-heading transition hover:bg-soft-aqua hover:text-brand-teal disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <Minus size={compact ? 14 : 16} />
      </motion.button>

      <span className="relative flex min-w-9 items-center justify-center overflow-hidden px-1 text-center text-sm font-bold text-text-heading tabular-nums">
        {reduced ? (
          <span>{value}</span>
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={value}
              initial={{ y: dir * 12, opacity: 0, scale: 0.88 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -dir * 12, opacity: 0, scale: 0.88 }}
              transition={SPRING_TACTILE}
              className="inline-block"
            >
              {value}
            </motion.span>
          </AnimatePresence>
        )}
      </span>

      <motion.button
        type="button"
        whileTap={reduced || !canInc ? undefined : { scale: 0.86 }}
        disabled={!canInc}
        onClick={() => {
          setDir(1);
          onIncrement();
        }}
        aria-label="Increase quantity"
        className={`flex ${btnSize} cursor-pointer items-center justify-center text-text-heading transition hover:bg-soft-aqua hover:text-brand-teal disabled:cursor-not-allowed disabled:opacity-40`}
      >
        <Plus size={compact ? 14 : 16} />
      </motion.button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. ToggleSquash — Spring-Squashed Switch                                   */
/* -------------------------------------------------------------------------- */

export function ToggleSquash({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  const reduced = useReducedMotion();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-250 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-teal disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-brand-teal' : 'bg-border-subtle'
      }`}
    >
      <motion.span
        layout
        transition={reduced ? { duration: 0 } : SPRING_TACTILE}
        whileTap={reduced ? undefined : { scaleX: 1.28, scaleY: 0.85 }}
        className={`h-5 w-5 rounded-full bg-white shadow-sm ${
          checked ? 'ml-auto' : 'mr-auto'
        }`}
      />
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. HoldToConfirmButton — Press-and-Hold Destructive Confirmation           */
/* -------------------------------------------------------------------------- */

export function HoldToConfirmButton({
  onConfirm,
  children,
  holdDurationMs = 1100,
  className = '',
  disabled = false,
  ariaLabel,
}: {
  onConfirm: () => void | Promise<void>;
  children: ReactNode;
  holdDurationMs?: number;
  className?: string;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  const cancel = () => {
    if (timerRef.current !== null) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  };

  useEffect(() => cancel, []);

  const begin = () => {
    if (disabled || holding) return;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      setProgress(pct);
      if (pct >= 1) {
        cancel();
        onConfirm();
        return;
      }
      timerRef.current = requestAnimationFrame(tick);
    };

    timerRef.current = requestAnimationFrame(tick);
  };

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel || 'Hold to confirm action'}
      onPointerDown={begin}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          cancel();
        }
      }}
      onBlur={cancel}
      className={`relative isolate select-none overflow-hidden transition-transform active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      <span
        aria-hidden="true"
        style={{ transform: `scaleX(${progress})` }}
        className="pointer-events-none absolute inset-0 -z-10 origin-left bg-red-600/90 transition-transform duration-75"
      />
      <span className={`relative z-10 inline-flex items-center gap-1.5 ${holding && progress > 0.45 ? 'text-white' : ''}`}>
        {holding ? 'Keep holding…' : children}
      </span>
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. ProgressButton — Button to Progress                                     */
/* -------------------------------------------------------------------------- */

export function ProgressButton({
  state = 'idle',
  idleContent,
  loadingLabel = 'Working...',
  successLabel = 'Done',
  className = '',
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  state?: 'idle' | 'loading' | 'success';
  idleContent: ReactNode;
  loadingLabel?: string;
  successLabel?: string;
}) {
  const reduced = useReducedMotion();
  const isBusy = state === 'loading';

  return (
    <motion.button
      whileTap={reduced || disabled || isBusy ? undefined : { scale: 0.97 }}
      disabled={disabled || isBusy}
      className={`relative inline-flex items-center justify-center overflow-hidden ${className}`}
      {...(props as Record<string, unknown>)}
    >
      <AnimatePresence mode="wait" initial={false}>
        {state === 'loading' ? (
          <motion.span
            key="loading"
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-2"
          >
            <Loader2 size={16} className="animate-spin" />
            <span>{loadingLabel}</span>
          </motion.span>
        ) : state === 'success' ? (
          <motion.span
            key="success"
            initial={reduced ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={SPRING_SNAPPY}
            className="inline-flex items-center gap-2"
          >
            <Check size={16} strokeWidth={2.75} />
            <span>{successLabel}</span>
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="inline-flex items-center gap-2"
          >
            {idleContent}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. ScrollReveal — Scroll Storytelling                                      */
/* -------------------------------------------------------------------------- */

export function ScrollReveal({
  children,
  delay = 0,
  y = 20,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.55, delay, ease: EASE_LUXE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. ImageReveal — Masked Image Reveal with Error Handling                  */
/* -------------------------------------------------------------------------- */

export function ImageReveal({
  src,
  alt,
  className = '',
  containerClassName = '',
  fallback,
  loading = 'lazy',
}: {
  src?: string | null;
  alt: string;
  className?: string;
  containerClassName?: string;
  fallback?: ReactNode;
  loading?: 'lazy' | 'eager';
}) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [erroredSrc, setErroredSrc] = useState<string | null>(null);
  const reduced = useReducedMotion();

  const loaded = Boolean(src) && loadedSrc === src;
  const errored = Boolean(src) && erroredSrc === src;

  if (!src || errored) {
    return (
      <div
        className={`flex h-full w-full items-center justify-center bg-page-bg ${containerClassName}`}
      >
        {fallback ?? <span className="text-xs text-text-secondary">No image</span>}
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full overflow-hidden ${containerClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 animate-pulse bg-gradient-to-br from-page-bg via-soft-aqua/40 to-page-bg"
        />
      )}
      <motion.img
        src={src}
        alt={alt}
        loading={loading}
        onLoad={() => setLoadedSrc(src)}
        onError={() => setErroredSrc(src)}
        initial={reduced ? false : { opacity: 0, scale: 1.06 }}
        animate={
          loaded
            ? { opacity: 1, scale: 1 }
            : reduced
              ? { opacity: 1 }
              : { opacity: 0, scale: 1.06 }
        }
        transition={{ duration: 0.52, ease: EASE_SMOOTH }}
        className={className}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. FloatingBreadcrumb — Refined Breadcrumb Pill                           */
/* -------------------------------------------------------------------------- */

export function FloatingBreadcrumb({
  items,
  className = '',
}: {
  items: Array<{ label: string; href?: string }>;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.nav
      aria-label="Breadcrumb"
      initial={reduced ? false : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: EASE_SMOOTH }}
      className={`inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-border-subtle bg-card-surface/90 px-3.5 py-2 text-xs font-semibold text-text-secondary shadow-[0_6px_18px_var(--shadow-brand)] backdrop-blur-md sm:text-[13px] ${className}`}
    >
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex min-w-0 items-center gap-1">
            {idx > 0 && <ChevronRight size={13} className="shrink-0 opacity-50" />}
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="truncate transition-colors hover:text-brand-teal"
              >
                {item.label}
              </Link>
            ) : (
              <span
                aria-current={isLast ? 'page' : undefined}
                className="max-w-[200px] truncate font-bold text-brand-teal sm:max-w-xs"
              >
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </motion.nav>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. InteractiveEmptyState — Expressive Animated Empty State                */
/* -------------------------------------------------------------------------- */

export function InteractiveEmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={SPRING_FLUID}
      className={`flex flex-col items-center justify-center rounded-3xl border border-border-subtle bg-card-surface px-6 py-16 text-center shadow-[0_6px_24px_var(--shadow-brand)] ${className}`}
    >
      <motion.div
        animate={reduced ? undefined : { y: [0, -6, 0] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-soft-aqua/80 text-brand-teal ring-8 ring-soft-aqua/30"
      >
        {icon}
      </motion.div>
      <h3 className="text-xl font-black tracking-tight text-text-heading">
        {title}
      </h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-text-secondary">
        {description}
      </p>
      {action && <div className="mt-6">{action}</div>}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* 13. SkeletonHandoff — Smooth Cross-Fade from Skeleton to Content           */
/* -------------------------------------------------------------------------- */

export function SkeletonHandoff({
  loading,
  skeleton,
  children,
  className = '',
}: {
  loading: boolean;
  skeleton: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{loading ? skeleton : children}</div>;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {loading ? (
        <motion.div
          key="skeleton"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.99 }}
          transition={{ duration: 0.22, ease: EASE_SMOOTH }}
          className={className}
        >
          {skeleton}
        </motion.div>
      ) : (
        <motion.div
          key="content"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: EASE_LUXE }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
