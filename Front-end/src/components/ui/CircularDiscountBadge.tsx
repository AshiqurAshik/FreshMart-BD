'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { clampDiscountPercentage, formatDiscountPercent } from '@/lib/discount';

export type CircularDiscountBadgeSize = 'sm' | 'md' | 'lg';

type CircularDiscountBadgeProps = {
  discountPercentage: number | string | null | undefined;
  size?: CircularDiscountBadgeSize;
  className?: string;
  position?: 'corner' | 'inline';
};

const SIZE_CLASSES: Record<
  CircularDiscountBadgeSize,
  {
    circle: string;
    percent: string;
    off: string;
    offset: string;
  }
> = {
  sm: {
    circle: 'h-[36px] w-[36px] sm:h-[40px] sm:w-[40px]',
    percent: 'text-[10px] leading-[1] font-black tracking-tight',
    off: 'text-[7px] leading-[1.05] font-extrabold tracking-[0.06em]',
    offset: '-left-1.5 -top-1.5',
  },
  md: {
    circle: 'h-[52px] w-[52px] sm:h-[62px] sm:w-[62px] lg:h-[66px] lg:w-[66px]',
    percent: 'text-[13px] sm:text-[15px] lg:text-[16px] leading-[1] font-black tracking-tight',
    off: 'text-[8px] sm:text-[9px] lg:text-[10px] leading-[1.1] font-extrabold tracking-[0.08em]',
    offset: '-left-2 -top-2 sm:-left-2.5 sm:-top-2.5',
  },
  lg: {
    circle: 'h-[58px] w-[58px] sm:h-[68px] sm:w-[68px] lg:h-[76px] lg:w-[76px]',
    percent: 'text-[15px] sm:text-[17px] lg:text-[19px] leading-[1] font-black tracking-tight',
    off: 'text-[9px] sm:text-[10px] lg:text-[11px] leading-[1.1] font-extrabold tracking-[0.08em]',
    offset: '-left-2 -top-2 sm:-left-3 sm:-top-3',
  },
};

export default function CircularDiscountBadge({
  discountPercentage,
  size = 'md',
  position = 'corner',
  className = '',
}: CircularDiscountBadgeProps) {
  const reduced = useReducedMotion();
  const pct = clampDiscountPercentage(discountPercentage);

  if (pct <= 0) return null;

  const formatted = formatDiscountPercent(pct);
  const styles = SIZE_CLASSES[size];

  return (
    <motion.span
      initial={reduced ? false : { opacity: 0, scale: 0.72 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      aria-label={`${formatted}% off`}
      className={`pointer-events-none select-none inline-flex aspect-square flex-col items-center justify-center rounded-full bg-[#e11d48] text-center text-white shadow-[0_6px_16px_rgba(225,29,72,0.34)] ring-2 ring-white ${styles.circle} ${
        position === 'corner' ? `absolute z-20 ${styles.offset}` : 'relative shrink-0'
      } ${className}`}
    >
      <span className={styles.percent}>{formatted}%</span>
      <span className={`${styles.off} mt-0.5 uppercase opacity-95`}>OFF</span>
    </motion.span>
  );
}
