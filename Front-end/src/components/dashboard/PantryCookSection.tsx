'use client';

import { useState, type FormEvent } from 'react';
import {
  ChefHat,
  Clock,
  Eye,
  Plus,
  RefreshCw,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react';
import {
  addMatchedProductToCart,
  findRecipesByPantry,
  getIngredientSubstitutions,
  matchIngredientToProduct,
  type RecipeSummary,
  type StoreProduct,
  type SubstitutionResult,
} from '@/lib/tiny-plates';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';
import RecipeDetailModal from '@/components/dashboard/RecipeDetailModal';

export default function PantryCookSection({
  storeProducts,
}: {
  storeProducts: StoreProduct[];
}) {
  const [input, setInput] = useState('');
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState('');
  const [detailRecipeId, setDetailRecipeId] = useState<string | null>(null);
  const [addingId, setAddingId] = useState<string | null>(null);

  // Substitutions lookup
  const [subInput, setSubInput] = useState('');
  const [subResults, setSubResults] = useState<SubstitutionResult[]>([]);
  const [subLoading, setSubLoading] = useState(false);
  const [subError, setSubError] = useState('');

  const addIngredient = () => {
    const parts = input
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const merged = Array.from(
      new Set([...ingredients, ...parts.map((p) => p.toLowerCase())]),
    );
    setIngredients(merged);
    setInput('');
  };

  const removeIngredient = (target: string) => {
    setIngredients((prev) => prev.filter((item) => item !== target));
  };

  const handleFindRecipes = async (event?: FormEvent) => {
    event?.preventDefault();
    let list = ingredients;
    if (input.trim()) {
      const extra = input
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      list = Array.from(new Set([...ingredients, ...extra]));
      setIngredients(list);
      setInput('');
    }

    if (list.length === 0) {
      notify.warning('Add at least one ingredient you have at home.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setHasSearched(true);
      const res = await findRecipesByPantry(list, 12);
      setRecipes(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to find matching recipes.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleFindSubstitutions = async (event: FormEvent) => {
    event.preventDefault();
    const parts = subInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) {
      notify.warning('Enter an ingredient to find substitutions.');
      return;
    }

    try {
      setSubLoading(true);
      setSubError('');
      const res = await getIngredientSubstitutions(parts);
      setSubResults(res);
    } catch (err) {
      setSubError(
        err instanceof Error ? err.message : 'Unable to fetch substitutions.',
      );
    } finally {
      setSubLoading(false);
    }
  };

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
    <section className="space-y-6">
      {/* Pantry Input Card */}
      <div className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A9D58D]/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#245B3C]">
          <Sparkles size={12} />
          Cook With What You Have
        </span>
        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-[#193F2D]">
          Find Recipes From Your Kitchen
        </h1>
        <p className="mt-1 text-sm text-[#829084]">
          Enter ingredients you already have (comma-separated or one at a time)
          to discover matching recipes and shop missing FreshMart items.
        </p>

        <form
          onSubmit={handleFindRecipes}
          className="mt-5 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. chicken, rice, tomato, garlic"
            className="h-12 flex-1 rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
          />
          <button
            type="button"
            onClick={addIngredient}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#193F2D]/20 bg-white px-4 text-sm font-bold text-[#193F2D] transition hover:bg-[#F5F8F2]"
          >
            <Plus size={15} />
            Add
          </button>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#193F2D] px-6 text-sm font-bold text-white transition hover:bg-[#245B3C] disabled:opacity-60"
          >
            <ChefHat size={16} />
            {loading ? 'Searching...' : 'Find Recipes'}
          </button>
        </form>

        {ingredients.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {ingredients.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#A9D58D]/30 px-3 py-1 text-xs font-bold capitalize text-[#193F2D]"
              >
                {item}
                <button
                  type="button"
                  onClick={() => removeIngredient(item)}
                  aria-label={`Remove ${item}`}
                  className="cursor-pointer rounded-full hover:text-red-600"
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Matching Recipe Results */}
      <div className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)]">
        <h2 className="text-lg font-extrabold text-[#193F2D]">
          Matching Recipes
        </h2>

        {loading ? (
          <div className="flex justify-center py-14">
            <GlobalLoader
              variant="inline"
              message="Finding recipes from your ingredients..."
            />
          </div>
        ) : error ? (
          <p className="py-10 text-center text-sm font-medium text-red-600">
            {error}
          </p>
        ) : !hasSearched ? (
          <p className="py-10 text-center text-sm text-[#829084]">
            Add your available ingredients above and click Find Recipes.
          </p>
        ) : recipes.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#829084]">
            No recipes matched those ingredients. Try fewer or broader items.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((recipe) => {
              const missing = recipe.missingIngredients || [];
              return (
                <article
                  key={recipe.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#193F2D]/10 bg-[#F5F8F2]"
                >
                  <div>
                    {recipe.image ? (
                      <img
                        src={recipe.image}
                        alt={recipe.title}
                        className="h-40 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-40 w-full items-center justify-center bg-white">
                        <ChefHat size={30} className="text-[#A9D58D]" />
                      </div>
                    )}

                    <div className="p-4">
                      <h3 className="line-clamp-2 text-base font-bold text-[#193F2D]">
                        {recipe.title}
                      </h3>

                      {recipe.totalTime && (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#829084]">
                          <Clock size={12} className="text-[#245B3C]" />
                          {recipe.totalTime}
                        </p>
                      )}

                      {missing.length > 0 && (
                        <div className="mt-3">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                            Missing ({missing.length})
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {missing.slice(0, 4).map((m) => {
                              const match = matchIngredientToProduct(
                                m,
                                storeProducts,
                              );
                              return match ? (
                                <button
                                  key={m}
                                  type="button"
                                  disabled={addingId === match.id}
                                  onClick={() => handleAddMatched(match)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#193F2D] ring-1 ring-[#245B3C]/20 hover:bg-[#A9D58D]/30"
                                >
                                  <ShoppingCart size={10} />
                                  {match.name}
                                </button>
                              ) : (
                                <span
                                  key={m}
                                  className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-semibold text-[#92400E]"
                                >
                                  {m}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => setDetailRecipeId(recipe.id)}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#193F2D] py-2 text-xs font-bold text-white transition hover:bg-[#245B3C]"
                    >
                      <Eye size={13} />
                      View Recipe Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Ingredient Substitutions Lookup */}
      <div className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)]">
        <div className="flex items-center gap-2">
          <RefreshCw size={18} className="text-[#245B3C]" />
          <h2 className="text-lg font-extrabold text-[#193F2D]">
            Ingredient Substitutions
          </h2>
        </div>
        <p className="mt-1 text-sm text-[#829084]">
          Missing an ingredient? Find practical replacements instantly.
        </p>

        <form
          onSubmit={handleFindSubstitutions}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={subInput}
            onChange={(e) => setSubInput(e.target.value)}
            placeholder="e.g. butter, heavy cream"
            className="h-11 flex-1 rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
          />
          <button
            type="submit"
            disabled={subLoading}
            className="h-11 cursor-pointer rounded-xl bg-[#245B3C] px-5 text-sm font-bold text-white transition hover:bg-[#193F2D] disabled:opacity-60"
          >
            {subLoading ? 'Looking up...' : 'Find Substitutes'}
          </button>
        </form>

        {subError && (
          <p className="mt-3 text-sm font-medium text-red-600">{subError}</p>
        )}

        {subResults.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {subResults.map((res) => (
              <div
                key={res.ingredient}
                className="rounded-2xl border border-[#193F2D]/10 bg-[#F5F8F2] p-4"
              >
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#245B3C]">
                  {res.ingredient}
                </p>
                {res.options.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#829084]">
                    No direct substitutes found.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1 text-sm text-[#193F2D]">
                    {res.options.map((opt, idx) => (
                      <li key={idx}>
                        <span className="font-semibold">{opt.name}</span>
                        {opt.note && (
                          <span className="text-xs text-[#829084]">
                            {' '}
                            — {opt.note}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <RecipeDetailModal
        recipeId={detailRecipeId}
        storeProducts={storeProducts}
        onClose={() => setDetailRecipeId(null)}
      />
    </section>
  );
}
