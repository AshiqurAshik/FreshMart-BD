'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { EASE_SMOOTH, SPRING_SNAPPY } from '@/lib/motion';

type MegaCategory = {
  id: string;
  name: string;
  description?: string | null;
  image_url?: string | null;
};

export default function LiquidMegaMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const [categories, setCategories] = useState<MegaCategory[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || categories.length > 0) return;

    const controller = new AbortController();

    const load = async () => {
      try {
        setLoading(true);
        const res = await fetch('/api/categories', {
          signal: controller.signal,
          cache: 'no-store',
        });
        const data = res.ok ? await res.json() : [];
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.data)
            ? data.data
            : [];
        if (!controller.signal.aborted) {
          setCategories(list.slice(0, 8));
        }
      } catch {
        // Ignore abort / network errors
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void load();

    return () => controller.abort();
  }, [open, categories.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="menu"
          aria-label="Product categories menu"
          initial={reduced ? false : { opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
          transition={SPRING_SNAPPY}
          className="absolute left-1/2 top-[calc(100%+12px)] z-[65] w-[min(92vw,720px)] origin-top -translate-x-1/2 overflow-hidden rounded-3xl border border-border-subtle bg-card-surface/98 p-5 shadow-[0_24px_60px_var(--shadow-brand-lg)] backdrop-blur-xl"
        >
          <div className="mb-4 flex items-center justify-between border-b border-border-subtle pb-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-teal">
                Fresh Aisles
              </p>
              <h3 className="text-base font-black text-text-heading">
                Browse Categories
              </h3>
            </div>

            <Link
              href="/categories"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full bg-soft-aqua px-3.5 py-1.5 text-xs font-bold text-brand-teal transition hover:bg-brand-teal hover:text-white"
            >
              <span>All Categories</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2 rounded-2xl border border-border-subtle p-2.5">
                  <div className="aspect-[4/3] animate-pulse rounded-xl bg-page-bg" />
                  <div className="h-3 w-3/4 animate-pulse rounded bg-page-bg" />
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-text-secondary">
              <LayoutGrid size={18} className="text-brand-teal" />
              <span>Explore all fresh products in our catalog.</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {categories.map((cat, idx) => (
                <motion.div
                  key={cat.id}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.24,
                    delay: idx * 0.03,
                    ease: EASE_SMOOTH,
                  }}
                >
                  <Link
                    href={`/categories/${encodeURIComponent(cat.id)}`}
                    role="menuitem"
                    onClick={onClose}
                    className="group block overflow-hidden rounded-2xl border border-border-subtle bg-page-bg/60 p-2 transition-all duration-250 hover:-translate-y-0.5 hover:border-brand-teal hover:bg-soft-aqua/35 hover:shadow-[0_10px_22px_var(--shadow-brand)]"
                  >
                    <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-card-surface">
                      {cat.image_url ? (
                        <img
                          src={cat.image_url}
                          alt={cat.name}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                        />
                      ) : (
                        <LayoutGrid size={22} className="text-brand-teal/55" />
                      )}
                    </div>
                    <p className="mt-2 truncate px-0.5 text-xs font-extrabold text-text-heading transition-colors group-hover:text-brand-teal">
                      {cat.name}
                    </p>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
