'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronRight, LayoutGrid } from 'lucide-react';
import {
  ImageReveal,
  InteractiveEmptyState,
  MagneticElement,
  SkeletonHandoff,
} from '@/components/motion/MotionPrimitives';

type Category = {
  id: string;
  name: string;
  description?: string | null;
  image_url?: string | null;
};

const smoothEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function Categories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchCategories = async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch('/api/categories', {
        signal,
        cache: 'no-store',
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to load categories.');
      }

      const list: Category[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : [];

      setCategories(list.slice(0, 6));
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal);
    return () => controller.abort();
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.75, ease: smoothEase }}
        className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"
      >
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-teal">
            Daily Groceries
          </p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            Shop by Category
          </h2>
        </div>

        {/* Unhurried Sweep Button */}
        <MagneticElement strength={0.18} maxOffset={5}>
          <Link
            href="/categories"
            className="group relative isolate inline-flex items-center gap-2 self-start overflow-hidden rounded-full border border-border-subtle bg-soft-aqua/50 px-5 py-2.5 text-sm font-bold text-brand-teal transition-[border-color,color,transform,box-shadow] duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-brand-teal-hover hover:text-white hover:shadow-[0_10px_24px_var(--shadow-teal)] active:scale-[0.98] sm:self-auto"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gradient-to-r from-brand-teal to-brand-teal-hover transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
            />
            <span>View All Categories</span>
            <ArrowRight
              size={15}
              className="transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1"
            />
          </Link>
        </MagneticElement>
      </motion.div>

      {/* Skeleton Handoff -> Error / Empty / Category Cards */}
      <SkeletonHandoff
        loading={loading}
        skeleton={
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-4 rounded-2xl border border-border-subtle bg-card-surface p-3.5"
              >
                <div className="h-20 w-20 shrink-0 animate-pulse rounded-xl bg-page-bg sm:h-24 sm:w-24" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-page-bg" />
                  <div className="h-3 w-4/5 animate-pulse rounded bg-page-bg" />
                </div>
                <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-page-bg" />
              </div>
            ))}
          </div>
        }
      >
        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-red-100 bg-card-surface px-6 py-12 text-center">
            <p className="text-sm font-semibold text-error">{error}</p>
            <button
              type="button"
              onClick={() => fetchCategories()}
              className="mt-4 cursor-pointer rounded-full bg-brand-teal px-5 py-2 text-xs font-bold text-white transition hover:bg-brand-teal-hover"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty */}
        {!error && categories.length === 0 && (
          <InteractiveEmptyState
            icon={<LayoutGrid size={32} />}
            title="No categories available"
            description="Categories will appear here as soon as our fresh aisles are updated."
          />
        )}

        {/* Category Cards (max 6 from PostgreSQL) */}
        {!error && categories.length > 0 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                whileTap={{ scale: 0.985 }}
                transition={{
                  duration: 0.7,
                  delay: index * 0.08,
                  ease: smoothEase,
                }}
              >
                <Link
                  href={`/products?category=${encodeURIComponent(item.id)}`}
                  className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-border-subtle bg-card-surface p-3.5 shadow-[0_2px_10px_var(--shadow-brand)] transition-[transform,border-color,box-shadow,background-color,border-radius] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:rounded-[1.6rem] hover:border-brand-teal hover:bg-soft-aqua/30 hover:shadow-[0_16px_32px_var(--shadow-brand-md)]"
                >
                  {/* Left Accent Bar */}
                  <span className="absolute inset-y-0 left-0 w-1 origin-center scale-y-0 bg-gradient-to-b from-brand-teal to-brand-aqua transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100" />

                  {/* Thumbnail */}
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-page-bg ring-1 ring-border-subtle transition-[border-radius] duration-500 group-hover:rounded-2xl sm:h-24 sm:w-24">
                    <ImageReveal
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-108"
                      fallback={<LayoutGrid size={26} className="text-brand-teal/60" />}
                    />
                  </div>

                  {/* Text */}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-extrabold text-text-heading transition-colors duration-500 group-hover:text-brand-teal sm:text-lg">
                      {item.name}
                    </h3>
                    {item.description && (
                      <p className="mt-1 truncate text-xs font-medium text-text-secondary sm:text-sm">
                        {item.description}
                      </p>
                    )}
                  </div>

                  {/* Arrow Pill */}
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-brand-teal transition-[background-color,color,transform] duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:bg-brand-teal group-hover:text-white">
                    <ChevronRight
                      size={18}
                      className="transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </SkeletonHandoff>
    </section>
  );
}
