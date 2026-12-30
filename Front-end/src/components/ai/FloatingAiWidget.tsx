'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Maximize2, RotateCcw, Sparkles, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useFreshMartAi } from '@/components/ai/FreshMartAiProvider';
import AiChatView from '@/components/ai/AiChatView';
import { SPRING_FLUID } from '@/lib/motion';

export default function FloatingAiWidget() {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const { open, setOpen, clearConversation } = useFreshMartAi();
  const isDedicatedPage = pathname === '/ai-assistant';

  useEffect(() => {
    if (!open || isDedicatedPage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, isDedicatedPage, setOpen]);

  if (isDedicatedPage) return null;

  return (
    <div className="no-print fixed bottom-5 right-5 z-[85] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="FreshMart AI Assistant"
            initial={reduced ? false : { opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 14, scale: 0.95 }}
            transition={SPRING_FLUID}
            className="flex h-[min(76vh,580px)] w-[min(calc(100vw-2rem),390px)] flex-col overflow-hidden rounded-3xl border border-border-subtle bg-page-bg shadow-[0_28px_80px_var(--shadow-brand-lg)]"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-2 bg-gradient-to-r from-text-heading via-brand-teal-hover to-brand-teal px-4 py-3.5 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-soft-aqua">
                  <Sparkles size={18} />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-black tracking-tight">
                    FreshMart AI
                  </h2>
                  <p className="truncate text-[11px] text-soft-aqua">
                    Your Personal Grocery Assistant
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={clearConversation}
                  aria-label="Reset conversation"
                  title="New chat"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw size={15} />
                </button>
                <Link
                  href="/ai-assistant"
                  onClick={() => setOpen(false)}
                  aria-label="Open full FreshMart AI workspace"
                  title="Expand workspace"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <Maximize2 size={15} />
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close FreshMart AI"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <X size={17} />
                </button>
              </div>
            </header>

            <div className="flex min-h-0 flex-1 flex-col bg-page-bg">
              <AiChatView compact />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Launcher Button */}
      <motion.button
        type="button"
        whileHover={reduced ? undefined : { scale: 1.04, y: -2 }}
        whileTap={reduced ? undefined : { scale: 0.94 }}
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close FreshMart AI' : 'Open FreshMart AI'}
        className="group flex h-14 cursor-pointer items-center gap-2.5 rounded-full bg-gradient-to-r from-brand-teal to-brand-teal-hover px-5 text-sm font-extrabold text-white shadow-[0_14px_34px_var(--shadow-teal-lg)] ring-2 ring-white/80 transition hover:shadow-[0_18px_40px_var(--shadow-teal-lg)]"
      >
        <Sparkles size={19} className="text-soft-aqua" />
        <span className="hidden sm:inline">
          {open ? 'Close AI' : 'FreshMart AI'}
        </span>
      </motion.button>
    </div>
  );
}
