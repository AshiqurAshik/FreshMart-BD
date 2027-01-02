'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Clock, Package, Search, X } from 'lucide-react';
import { EASE_SMOOTH, SPRING_SNAPPY } from '@/lib/motion';
import { formatBDT, getProductDiscountInfo } from '@/lib/discount';
import CircularDiscountBadge from '@/components/ui/CircularDiscountBadge';

const emptySubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

type SearchProduct = {
  id: string;
  name: string;
  brand?: string | null;
  price: number | string;
  discount_percentage?: number | string;
  unit?: string;
  image_url?: string | null;
  category?: { id: string; name: string } | null;
};

const RECENT_KEY = 'freshmart_recent_searches';

function loadRecent(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, 5)
      : [];
  } catch {
    return [];
  }
}

function saveRecent(query: string): void {
  const trimmed = query.trim();
  if (!trimmed || typeof window === 'undefined') return;
  try {
    const next = [trimmed, ...loadRecent().filter((q) => q.toLowerCase() !== trimmed.toLowerCase())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export default function SpotlightSearch({
  open,
  onClose,
  initialQuery = '',
}: {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
}) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);

  const mounted = useIsClient();
  const [query, setQuery] = useState(initialQuery);
  const [products, setProducts] = useState<SearchProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setQuery(initialQuery);
      setRecent(loadRecent());
      setActiveIndex(0);
    }
  }

  useEffect(() => {
    if (!open) return;

    const frame = requestAnimationFrame(() => inputRef.current?.focus());

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const controller = new AbortController();
    if (products.length === 0) {
      const fetchItems = async () => {
        try {
          setLoading(true);
          const res = await fetch('/api/products', {
            cache: 'no-store',
            signal: controller.signal,
          });
          const data = res.ok ? await res.json() : [];
          const list = Array.isArray(data)
            ? data
            : Array.isArray(data?.data)
              ? data.data
              : [];
          if (!controller.signal.aborted) setProducts(list);
        } catch {
          // Ignore abort / network error
        } finally {
          setLoading(false);
        }
      };
      void fetchItems();
    }

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      controller.abort();
      cancelAnimationFrame(frame);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose, products.length]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter((product) => {
        const name = product.name?.toLowerCase() || '';
        const brand = product.brand?.toLowerCase() || '';
        const category = product.category?.name?.toLowerCase() || '';
        return name.includes(q) || brand.includes(q) || category.includes(q);
      })
      .slice(0, 8);
  }, [products, query]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, matches.length - 1));

  const goToProduct = (product: SearchProduct) => {
    if (query.trim()) saveRecent(query);
    onClose();
    router.push(`/products/${product.id}`);
  };

  const submitSearch = (value?: string) => {
    const term = (value ?? query).trim();
    if (term) {
      saveRecent(term);
      onClose();
      router.push(`/products?search=${encodeURIComponent(term)}`);
    } else {
      onClose();
      router.push('/products');
    }
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Spotlight product search"
          className="fixed inset-0 z-[110] flex items-start justify-center px-4 pt-[10vh] sm:pt-[12vh]"
        >
          {/* Backdrop */}
          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-text-heading/45 backdrop-blur-sm"
          />

          {/* Panel */}
          <motion.div
            initial={reduced ? false : { opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: -12, scale: 0.97 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 w-full max-w-2xl overflow-hidden rounded-3xl border border-border-subtle bg-card-surface shadow-[0_28px_80px_var(--shadow-brand-lg)]"
          >
            {/* Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (query.trim() && matches[safeActiveIndex] && safeActiveIndex < matches.length) {
                  goToProduct(matches[safeActiveIndex]);
                } else {
                  submitSearch();
                }
              }}
              className="flex items-center gap-3 border-b border-border-subtle px-5 py-4"
            >
              <Search size={20} className="shrink-0 text-brand-teal" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((prev) =>
                      Math.min(Math.max(0, matches.length - 1), prev + 1),
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((prev) => Math.max(0, prev - 1));
                  }
                }}
                placeholder="Search fresh fruits, vegetables, dairy, rice..."
                className="w-full bg-transparent text-base font-medium text-text-heading outline-none placeholder:text-text-secondary/70 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search query"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-text-secondary transition hover:bg-soft-aqua/60 hover:text-brand-teal"
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="hidden cursor-pointer rounded-lg border border-border-subtle bg-page-bg px-2 py-1 text-[11px] font-bold text-text-secondary transition hover:border-brand-teal hover:text-brand-teal sm:inline-block"
              >
                ESC
              </button>
            </form>

            {/* Body */}
            <div className="max-h-[60vh] overflow-y-auto p-3 sm:p-4">
              {/* Recent searches */}
              {!query.trim() && recent.length > 0 && (
                <div className="mb-4">
                  <p className="mb-2 px-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-secondary">
                    Recent Searches
                  </p>
                  <div className="flex flex-wrap gap-2 px-2">
                    {recent.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setQuery(term)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle bg-page-bg px-3 py-1.5 text-xs font-semibold text-text-heading transition hover:border-brand-teal hover:bg-soft-aqua/50 hover:text-brand-teal"
                      >
                        <Clock size={12} className="text-brand-teal" />
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Results */}
              <p className="mb-2 px-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-secondary">
                {query.trim() ? 'Matching Products' : 'Popular Right Now'}
              </p>

              {loading ? (
                <div className="space-y-2 px-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-2xl p-2"
                    >
                      <div className="h-12 w-12 animate-pulse rounded-xl bg-page-bg" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-1/2 animate-pulse rounded bg-page-bg" />
                        <div className="h-2.5 w-1/4 animate-pulse rounded bg-page-bg" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : matches.length === 0 ? (
                <motion.div
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center justify-center py-10 text-center"
                >
                  <Package size={30} className="text-brand-teal/50" />
                  <p className="mt-2.5 text-sm font-bold text-text-heading">
                    No matching products found
                  </p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Try another keyword or browse all products.
                  </p>
                </motion.div>
              ) : (
                <ul className="space-y-1">
                  {matches.map((product, idx) => {
                    const active = idx === safeActiveIndex;
                    const discountInfo = getProductDiscountInfo(
                      product.price,
                      product.discount_percentage,
                    );
                    return (
                      <motion.li
                        key={product.id}
                        initial={reduced ? false : { opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: 0.2,
                          delay: Math.min(idx * 0.025, 0.15),
                          ease: EASE_SMOOTH,
                        }}
                      >
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => goToProduct(product)}
                          className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl p-2.5 text-left transition-colors ${
                            active
                              ? 'bg-soft-aqua/65 text-text-heading'
                              : 'hover:bg-page-bg'
                          }`}
                        >
                          <div className="relative shrink-0">
                            <CircularDiscountBadge
                              discountPercentage={discountInfo.discountPercentage}
                              size="sm"
                            />
                            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-page-bg ring-1 ring-border-subtle">
                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Package size={18} className="text-text-secondary" />
                              )}
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-text-heading">
                              {product.name}
                            </p>
                            <p className="truncate text-xs text-text-secondary">
                              {product.category?.name || product.brand || 'FreshMart'}
                              {product.unit ? ` · ${product.unit}` : ''}
                            </p>
                          </div>

                          <div className="shrink-0 text-right tabular-nums">
                            <span className="block text-sm font-black text-brand-teal">
                              ৳{formatBDT(discountInfo.discountedPrice)}
                            </span>
                            {discountInfo.hasDiscount && (
                              <span className="block text-[10px] text-text-secondary line-through">
                                ৳{formatBDT(discountInfo.originalPrice)}
                              </span>
                            )}
                          </div>
                          <ArrowRight
                            size={15}
                            className={`shrink-0 transition-transform ${
                              active
                                ? 'translate-x-0.5 text-brand-teal'
                                : 'text-text-secondary/40'
                            }`}
                          />
                        </button>
                      </motion.li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-border-subtle bg-page-bg/80 px-5 py-3 text-xs text-text-secondary">
              <div className="hidden items-center gap-3 sm:flex">
                <span>
                  <kbd className="rounded border border-border-subtle bg-card-surface px-1.5 py-0.5 font-bold text-text-heading">
                    ↑↓
                  </kbd>{' '}
                  Navigate
                </span>
                <span>
                  <kbd className="rounded border border-border-subtle bg-card-surface px-1.5 py-0.5 font-bold text-text-heading">
                    ↵
                  </kbd>{' '}
                  Open
                </span>
              </div>

              <button
                type="button"
                onClick={() => submitSearch()}
                className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-brand-teal transition hover:text-brand-teal-hover"
              >
                <span>View all results</span>
                <ArrowRight size={13} />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
