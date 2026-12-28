'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, ChefHat, ShoppingCart, Users, X } from 'lucide-react';
import {
  addMatchedProductToCart,
  getRecipeDetail,
  matchIngredientToProduct,
  type RecipeDetail,
  type StoreProduct,
} from '@/lib/tiny-plates';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';

export default function RecipeDetailModal({
  recipeId,
  storeProducts,
  onClose,
}: {
  recipeId: string | null;
  storeProducts: StoreProduct[];
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<RecipeDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [addingId, setAddingId] = useState<string | null>(null);

  useEffect(() => {
    if (!recipeId) {
      setDetail(null);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');
    setDetail(null);

    getRecipeDetail(recipeId)
      .then((res) => {
        if (active) setDetail(res);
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
  }, [recipeId]);

  const handleAddMatched = async (product: StoreProduct) => {
    if (addingId) return;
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

  return (
    <AnimatePresence>
      {recipeId && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#193F2D]/45 backdrop-blur-xs"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={detail?.title || 'Recipe details'}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            className="relative z-10 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close recipe details"
              className="absolute right-5 top-5 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#193F2D]/15 bg-white text-[#193F2D] hover:bg-[#F5F8F2]"
            >
              <X size={17} />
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
                    <span className="inline-flex rounded-full bg-[#A9D58D]/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#245B3C]">
                      Recipe Details
                    </span>
                    <h2 className="mt-2.5 text-2xl font-black tracking-tight text-[#193F2D]">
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

                {/* Ingredients with real FreshMart product matching */}
                {detail.ingredients.length > 0 && (
                  <div>
                    <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-[#193F2D]">
                      Ingredients ({detail.ingredients.length})
                    </h3>
                    <ul className="divide-y divide-[#193F2D]/8 rounded-2xl border border-[#193F2D]/10">
                      {detail.ingredients.map((ing, idx) => {
                        const match = matchIngredientToProduct(
                          ing,
                          storeProducts,
                        );
                        return (
                          <li
                            key={`${idx}-${ing.slice(0, 12)}`}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                          >
                            <span className="text-[#193F2D]">{ing}</span>
                            {match && (
                              <button
                                type="button"
                                disabled={addingId === match.id}
                                onClick={() => handleAddMatched(match)}
                                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#A9D58D]/30 px-3 py-1 text-[11px] font-bold text-[#193F2D] transition hover:bg-[#A9D58D]/55 disabled:opacity-50"
                              >
                                <ShoppingCart size={12} />
                                {addingId === match.id
                                  ? 'Adding...'
                                  : `Add ${match.name}`}
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Instructions */}
                {detail.instructions.length > 0 && (
                  <div>
                    <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-[#193F2D]">
                      Instructions
                    </h3>
                    <ol className="space-y-2.5">
                      {detail.instructions.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex gap-3 rounded-xl bg-[#F5F8F2] p-3.5 text-sm leading-relaxed text-[#475569]"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#193F2D] text-[11px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            ) : null}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
