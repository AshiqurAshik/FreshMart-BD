'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  XCircle,
} from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  /** Optional bold heading shown above the message. */
  title?: string;
  /** Auto-dismiss delay in milliseconds. Set to 0 to keep open until manually closed. */
  duration?: number;
}

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
  title?: string;
  duration: number;
}

type ToastListener = (toast: ToastItem) => void;

const DEFAULT_DURATION = 4000;
const MAX_VISIBLE_TOASTS = 5;

const listeners = new Set<ToastListener>();
let toastSequence = 0;

function emitToast(type: ToastType, message: string, options?: ToastOptions) {
  const item: ToastItem = {
    id: `fm-toast-${++toastSequence}-${Date.now()}`,
    type,
    message,
    title: options?.title,
    duration: options?.duration ?? DEFAULT_DURATION,
  };

  listeners.forEach((listener) => listener(item));
  return item.id;
}

/**
 * Global FreshMart BD notification API.
 * Callable from any client component without prop drilling or hooks.
 *
 * Example:
 *   notify.success("Product added to cart!");
 *   notify.error("Something went wrong.");
 *   notify.warning("Please check your information.");
 *   notify.info("Your profile has been updated.");
 */
export const notify = {
  success: (message: string, options?: ToastOptions) =>
    emitToast('success', message, options),
  error: (message: string, options?: ToastOptions) =>
    emitToast('error', message, options),
  warning: (message: string, options?: ToastOptions) =>
    emitToast('warning', message, options),
  info: (message: string, options?: ToastOptions) =>
    emitToast('info', message, options),
};

const toastStyles: Record<
  ToastType,
  {
    icon: typeof CheckCircle2;
    accentBar: string;
    iconBg: string;
    iconColor: string;
    progressBar: string;
    role: 'status' | 'alert';
    ariaLive: 'polite' | 'assertive';
    defaultTitle: string;
  }
> = {
  success: {
    icon: CheckCircle2,
    accentBar: 'bg-[#245B3C]',
    iconBg: 'bg-[#A9D58D]/30',
    iconColor: 'text-[#245B3C]',
    progressBar: 'bg-[#245B3C]',
    role: 'status',
    ariaLive: 'polite',
    defaultTitle: 'Success',
  },
  error: {
    icon: XCircle,
    accentBar: 'bg-[#DC2626]',
    iconBg: 'bg-[#FEF2F2]',
    iconColor: 'text-[#DC2626]',
    progressBar: 'bg-[#DC2626]',
    role: 'alert',
    ariaLive: 'assertive',
    defaultTitle: 'Error',
  },
  warning: {
    icon: AlertTriangle,
    accentBar: 'bg-[#B45309]',
    iconBg: 'bg-[#FEF3C7]',
    iconColor: 'text-[#B45309]',
    progressBar: 'bg-[#B45309]',
    role: 'alert',
    ariaLive: 'assertive',
    defaultTitle: 'Warning',
  },
  info: {
    icon: Info,
    accentBar: 'bg-[#193F2D]',
    iconBg: 'bg-[#F5F8F2]',
    iconColor: 'text-[#193F2D]',
    progressBar: 'bg-[#193F2D]',
    role: 'status',
    ariaLive: 'polite',
    defaultTitle: 'Info',
  },
};

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const prefersReduced = useReducedMotion();
  const style = toastStyles[toast.type];
  const Icon = style.icon;

  useEffect(() => {
    if (toast.duration <= 0) return;

    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, toast.duration);

    return () => window.clearTimeout(timer);
  }, [toast.id, toast.duration, onDismiss]);

  return (
    <motion.div
      layout
      role={style.role}
      aria-live={style.ariaLive}
      initial={prefersReduced ? false : { opacity: 0, x: 36, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={
        prefersReduced
          ? { opacity: 0 }
          : { opacity: 0, x: 28, scale: 0.96, transition: { duration: 0.2 } }
      }
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-2xl border border-[#193F2D]/10 bg-[#FFFFFF] p-4 shadow-[0_14px_38px_rgba(25,63,45,0.12)]"
    >
      {/* Left accent stripe */}
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 w-1 ${style.accentBar}`}
      />

      {/* Icon badge */}
      <span
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${style.iconBg} ${style.iconColor}`}
      >
        <Icon size={18} strokeWidth={2.3} aria-hidden="true" />
      </span>

      {/* Content */}
      <div className="min-w-0 flex-1 pr-1">
        <p className="text-xs font-extrabold uppercase tracking-[0.08em] text-[#193F2D]">
          {toast.title ?? style.defaultTitle}
        </p>
        <p className="mt-0.5 text-sm leading-snug text-[#475569]">
          {toast.message}
        </p>
      </div>

      {/* Manual close button */}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Close notification"
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#829084] transition hover:bg-[#F5F8F2] hover:text-[#193F2D] focus-visible:outline-2 focus-visible:outline-[#245B3C]"
      >
        <X size={15} strokeWidth={2.3} aria-hidden="true" />
      </button>

      {/* Auto-dismiss progress bar */}
      {toast.duration > 0 && !prefersReduced && (
        <motion.span
          aria-hidden="true"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: toast.duration / 1000, ease: 'linear' }}
          className={`absolute bottom-0 left-0 right-0 h-[2.5px] origin-left opacity-40 ${style.progressBar}`}
        />
      )}
    </motion.div>
  );
}

export default function ToastProvider() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handleAdd: ToastListener = (toast) => {
      setToasts((prev) => [toast, ...prev].slice(0, MAX_VISIBLE_TOASTS));
    };

    listeners.add(handleAdd);
    return () => {
      listeners.delete(handleAdd);
    };
  }, []);

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed inset-x-4 top-4 z-[120] flex flex-col gap-3 sm:left-auto sm:right-5 sm:top-5 sm:w-full sm:max-w-[380px]"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
}
