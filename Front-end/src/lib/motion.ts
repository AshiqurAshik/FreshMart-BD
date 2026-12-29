import type { Transition } from 'framer-motion';

/**
 * FreshMart BD — Unified Motion Design System
 * Consistent easing curves, spring physics, and durations across the storefront.
 */

export const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_LUXE: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_EXIT: [number, number, number, number] = [0.4, 0, 1, 1];

export const DURATION = {
  micro: 0.16,
  fast: 0.24,
  base: 0.36,
  medium: 0.5,
  slow: 0.7,
} as const;

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 420,
  damping: 30,
  mass: 0.75,
};

export const SPRING_FLUID: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 28,
  mass: 0.85,
};

export const SPRING_SOFT: Transition = {
  type: 'spring',
  stiffness: 240,
  damping: 26,
  mass: 1,
};

export const SPRING_TACTILE: Transition = {
  type: 'spring',
  stiffness: 500,
  damping: 24,
  mass: 0.6,
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 'some' as const,
};

export const isTouchDevice = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false
  );
};
