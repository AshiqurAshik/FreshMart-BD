'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { EASE_SMOOTH, isTouchDevice } from '@/lib/motion';

const emptySubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

export const CART_FLIGHT_EVENT = 'freshmart-cart-flight';
export const CART_BOUNCE_EVENT = 'freshmart-cart-bounce';

type FlightPayload = {
  fromX: number;
  fromY: number;
  imageUrl?: string | null;
};

type ActiveFlight = FlightPayload & {
  id: number;
  toX: number;
  toY: number;
};

export function triggerCartBounce(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CART_BOUNCE_EVENT));
}

export function triggerCartFlight(
  sourceElement?: HTMLElement | null,
  imageUrl?: string | null,
): void {
  if (typeof window === 'undefined') return;

  triggerCartBounce();

  // Simplified feedback on touch devices
  if (isTouchDevice() || !sourceElement) return;

  const rect = sourceElement.getBoundingClientRect();
  const detail: FlightPayload = {
    fromX: rect.left + rect.width / 2,
    fromY: rect.top + rect.height / 2,
    imageUrl,
  };

  window.dispatchEvent(new CustomEvent(CART_FLIGHT_EVENT, { detail }));
}

export default function CartFlightProvider() {
  const mounted = useIsClient();
  const [flights, setFlights] = useState<ActiveFlight[]>([]);
  const reduced = useReducedMotion();
  const timersRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (reduced) return;

    const handleFlight = (event: Event) => {
      const custom = event as CustomEvent<FlightPayload>;
      const detail = custom.detail;
      if (!detail) return;

      const target = document.querySelector<HTMLElement>('[data-cart-target="true"]');
      if (!target) return;

      const targetRect = target.getBoundingClientRect();
      const id = Date.now() + Math.random();

      const flight: ActiveFlight = {
        id,
        fromX: detail.fromX,
        fromY: detail.fromY,
        toX: targetRect.left + targetRect.width / 2,
        toY: targetRect.top + targetRect.height / 2,
        imageUrl: detail.imageUrl,
      };

      setFlights((prev) => [...prev.slice(-3), flight]);

      const timer = window.setTimeout(() => {
        timersRef.current.delete(timer);
        setFlights((prev) => prev.filter((item) => item.id !== id));
      }, 760);
      timersRef.current.add(timer);
    };

    const timers = timersRef.current;
    window.addEventListener(CART_FLIGHT_EVENT, handleFlight);
    return () => {
      window.removeEventListener(CART_FLIGHT_EVENT, handleFlight);
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    };
  }, [reduced]);

  if (!mounted || reduced) return null;

  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[120] overflow-hidden"
    >
      <AnimatePresence>
        {flights.map((flight) => {
          const midX = (flight.fromX + flight.toX) / 2;
          const midY = Math.min(flight.fromY, flight.toY) - 110;

          return (
            <motion.div
              key={flight.id}
              initial={{
                x: flight.fromX - 24,
                y: flight.fromY - 24,
                scale: 1,
                opacity: 1,
              }}
              animate={{
                x: [flight.fromX - 24, midX - 20, flight.toX - 14],
                y: [flight.fromY - 24, midY, flight.toY - 14],
                scale: [1, 0.85, 0.3],
                opacity: [1, 1, 0.2],
              }}
              exit={{ opacity: 0, scale: 0.1 }}
              transition={{
                duration: 0.68,
                times: [0, 0.45, 1],
                ease: EASE_SMOOTH,
              }}
              className="fixed left-0 top-0 flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border-2 border-brand-aqua bg-card-surface shadow-[0_12px_28px_var(--shadow-teal-lg)]"
            >
              {flight.imageUrl ? (
                <img
                  src={flight.imageUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <ShoppingBag size={18} className="text-brand-teal" />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
