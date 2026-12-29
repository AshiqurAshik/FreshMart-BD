'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  ShoppingBag,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import {
  addMatchedProductToCart,
  getRecipeDetail,
  isIngredientAvailableAtHome,
  matchIngredientToProduct,
  type RecipeDetail,
  type StoreProduct,
} from '@/lib/tiny-plates';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';

export default function RecipeDetailModal({
  recipeId,
  storeProducts,
  availableIngredients,
  cachedDetail,
  onDetailLoaded,
  onClose,
}: {
  recipeId: string | null;
  storeProducts: StoreProduct[];
  availableIngredients?: string[];
  cachedDetail?: RecipeDetail | null;
  onDetailLoaded?: (detail: RecipeDetail) => void;
  onClose: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [detail, setDetail] = useState<RecipeDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addingAll, setAddingAll] = useState(false);

  useEffect(() => {
    if (!recipeId) {
      setDetail(null);
      return;
    }

    if (cachedDetail && cachedDetail.id === recipeId) {
      setDetail(cachedDetail);
      setLoading(false);
      setError('');
      return;
    }

    let active = true;
    setLoading(true);
    setError('');
    setDetail(null);

    getRecipeDetail(recipeId)
      .then((res) => {
        if (active) {
          setDetail(res);
          onDetailLoaded?.(res);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load recipe details.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [recipeId, cachedDetail, onDetailLoaded]);

  const handleAddMatched = async (product: StoreProduct) => {
    if (addingId || addingAll) return;
    try {
      setAddingId(product.id);
      await addMatchedProductToCart(product.id, 1);
      notify.success(`Added ${product.name} to your cart.`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to add product to cart.',
      );
    } finally {
      setAddingId(null);
    }
  };

  const hasPantryContext = Array.isArray(availableIngredients);
  const classifiedIngredients = (detail?.ingredients || []).map((ing) => {
    const owned = hasPantryContext
      ? isIngredientAvailableAtHome(ing, availableIngredients!)
      : false;
    const match = owned ? null : matchIngredientToProduct(ing, storeProducts);
    return { ing, owned, match };
  });

  const missingMatches = Array.from(
    new Map(
      classifiedIngredients
        .filter((item) => !item.owned && item.match)
        .map((item) => [item.match!.id, item.match!]),
    ).values(),
  );

  const ownedCount = classifiedIngredients.filter((c) => c.owned).length;
  const missingCount = classifiedIngredients.filter((c) => !c.owned).length;

  const handleAddAllMissing = async () => {
    if (addingAll || missingMatches.length === 0) return;
    try {
      setAddingAll(true);
      let added = 0;
      for (const product of missingMatches) {
        await addMatchedProductToCart(product.id, 1);
        added += 1;
      }
      notify.success(`Added ${added} missing product(s) to your cart.`);
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : 'Some products could not be added to cart.',
      );
    } finally {
      setAddingAll(false);
    }
  };

  return (
    <AnimatePresence>
      {recipeId && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#193F2D]/35 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={detail?.title || 'Recipe details'}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.98 }
            }
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-xl sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close recipe details"
              className="absolute right-5 top-5 z-20 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5EBE2] bg-white text-[#193F2D] hover:bg-[#F5F8F2]"
            >
              <X size={16} />
            </button>

            {loading ? (
              <div className="flex justify-center py-20">
                <GlobalLoader
                  variant="inline"
                  message="Loading recipe details..."
                />
              </div>
            ) : error ? (
              <div className="py-16 text-center">
                <p className="text-sm font-medium text-red-600">{error}</p>
              </div>
            ) : detail ? (
              <div className="space-y-6">
                <div className="flex flex-col gap-5 sm:flex-row">
                  {detail.image ? (
                    <img
                      src={detail.image}
                      alt={detail.title}
                      className="h-48 w-full shrink-0 rounded-2xl bg-[#F5F8F2] object-cover sm:w-56"
                    />
                  ) : (
                    <div className="flex h-48 w-full shrink-0 items-center justify-center rounded-2xl bg-[#F5F8F2] sm:w-56">
                      <ChefHat size={36} className="text-[#A9D58D]" />
                    </div>
                  )}

                  <div className="min-w-0 pr-8">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#245B3C]">
                      Recipe Details
                    </p>
                    <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#193F2D] sm:text-2xl">
                      {detail.title}
                    </h2>
                    {detail.author && (
                      <p className="mt-1 text-xs font-semibold text-[#829084]">
                        By {detail.author}
                      </p>
                    )}
                    {detail.description && (
                      <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                        {detail.description}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold text-[#193F2D]">
                      {detail.totalTime && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F8F2] px-3 py-1">
                          <Clock size={13} className="text-[#245B3C]" />
                          {detail.totalTime}
                        </span>
                      )}
                      {detail.servings && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F8F2] px-3 py-1">
                          <Users size={13} className="text-[#245B3C]" />
                          {detail.servings} servings
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Ingredients with availability check & real FreshMart product matching */}
                {classifiedIngredients.length > 0 && (
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#193F2D]">
                          Ingredients ({classifiedIngredients.length})
                        </h3>
                        {hasPantryContext && (
                          <p className="mt-0.5 text-[11px] text-[#829084]">
                            <span className="font-semibold text-[#245B3C]">
                              {ownedCount} available at home
                            </span>{' '}
                            ·{' '}
                            <span className="font-semibold text-[#8A5A12]">
                              {missingCount} missing
                            </span>
                          </p>
                        )}
                      </div>

                      {missingMatches.length > 1 && (
                        <button
                          type="button"
                          disabled={addingAll || Boolean(addingId)}
                          onClick={handleAddAllMissing}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#193F2D] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
                        >
                          <ShoppingCart size={11} />
                          {addingAll
                            ? 'Adding...'
                            : `Add All Available (${missingMatches.length})`}
                        </button>
                      )}
                    </div>

                    <ul className="divide-y divide-[#E5EBE2] rounded-xl border border-[#E5EBE2]">
                      {classifiedIngredients.map(({ ing, owned, match }, idx) => (
                        <li
                          key={`${idx}-${ing.slice(0, 12)}`}
                          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[13px]"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2">
                            {hasPantryContext &&
                              (owned ? (
                                <CheckCircle2
                                  size={14}
                                  className="shrink-0 text-[#245B3C]"
                                />
                              ) : (
                                <ShoppingBag
                                  size={13}
                                  className="shrink-0 text-[#8A5A12]"
                                />
                              ))}
                            <span
                              className={
                                owned ? 'text-[#245B3C]' : 'text-[#193F2D]'
                              }
                            >
                              {ing}
                            </span>
                          </div>

                          {owned ? (
                            <span className="rounded-md bg-[#EEF5E9] px-2 py-0.5 text-[10px] font-semibold text-[#245B3C]">
                              At home
                            </span>
                          ) : match ? (
                            <button
                              type="button"
                              disabled={addingId === match.id || addingAll}
                              onClick={() => handleAddMatched(match)}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C9DEC0] bg-[#EEF5E9] px-2.5 py-1 text-[11px] font-semibold text-[#193F2D] transition-colors hover:bg-[#DFECD6] disabled:opacity-50"
                            >
                              <ShoppingCart size={11} />
                              {addingId === match.id
                                ? 'Adding...'
                                : `Add ${match.name}`}
                            </button>
                          ) : hasPantryContext ? (
                            <span className="rounded-md border border-[#EEDBB0] bg-[#FCF7E8] px-2 py-0.5 text-[10px] font-medium text-[#8A5A12]">
                              No store match
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Instructions */}
                {detail.instructions.length > 0 && (
                  <div>
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-[#193F2D]">
                      Instructions
                    </h3>
                    <ol className="space-y-2">
                      {detail.instructions.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex gap-3 rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 p-3.5 text-[13px] leading-relaxed text-[#3E5245]"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#193F2D] text-[11px] font-bold text-white tabular-nums">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="flex justify-end border-t border-[#E5EBE2] pt-4">
                  <button
                    type="button"
                    onClick={onClose}
                    className="cursor-pointer rounded-xl border border-[#E5EBE2] bg-white px-4 py-2 text-xs font-semibold text-[#193F2D] transition-colors hover:bg-[#F5F8F2]"
                  >
                    Back to Recipes
                  </button>
                </div>
              </div>
            ) : null}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
