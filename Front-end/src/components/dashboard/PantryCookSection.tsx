'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChefHat,
  Clock,
  Eye,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  addMatchedProductToCart,
  findRecipesByPantry,
  getIngredientSubstitutions,
  getRecipeDetail,
  isIngredientAvailableAtHome,
  matchIngredientToProduct,
  type RecipeDetail,
  type RecipeSummary,
  type StoreProduct,
  type SubstitutionResult,
} from '@/lib/tiny-plates';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';
import RecipeDetailModal from '@/components/dashboard/RecipeDetailModal';

const DIET_OPTIONS = [
  { value: '', label: 'Any diet' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'gluten-free', label: 'Gluten-Free' },
  { value: 'dairy-free', label: 'Dairy-Free' },
];

const MAX_TIME_OPTIONS = [
  { value: '', label: 'Any time' },
  { value: '15', label: 'Under 15 min' },
  { value: '30', label: 'Under 30 min' },
  { value: '45', label: 'Under 45 min' },
  { value: '60', label: 'Under 60 min' },
];

function formatPrice(value: number | string) {
  const num = Number(value);
  if (Number.isNaN(num)) return `৳${value}`;
  return `৳${num.toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const lower = text.toLowerCase();
  const idx = lower.indexOf(trimmed.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[#A9D58D]/45 px-0.5 text-[#193F2D]">
        {text.slice(idx, idx + trimmed.length)}
      </mark>
      {text.slice(idx + trimmed.length)}
    </>
  );
}

export default function PantryCookSection({
  storeProducts,
}: {
  storeProducts: StoreProduct[];
}) {
  // Ingredient entry & autocomplete state
  const [input, setInput] = useState('');
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const inputWrapperRef = useRef<HTMLDivElement>(null);

  // Supported optional Tiny Plates /pantry filters
  const [diet, setDiet] = useState('');
  const [maxTime, setMaxTime] = useState('');

  // Recipe search & cached recipe details (avoids duplicate API calls)
  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [detailCache, setDetailCache] = useState<Record<string, RecipeDetail>>(
    {},
  );
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState('');
  const [detailRecipeId, setDetailRecipeId] = useState<string | null>(null);

  // Cart states
  const [addingProductKey, setAddingProductKey] = useState<string | null>(null);
  const [addingAllRecipeId, setAddingAllRecipeId] = useState<string | null>(
    null,
  );

  // Substitutions lookup
  const [subInput, setSubInput] = useState('');
  const [subResults, setSubResults] = useState<SubstitutionResult[]>([]);
  const [subLoading, setSubLoading] = useState(false);
  const [subError, setSubError] = useState('');

  // Close autocomplete on outside click
  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        inputWrapperRef.current &&
        !inputWrapperRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
        setHighlightIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Build deduplicated autocomplete pool from real PostgreSQL FreshMart products
  const suggestionPool = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const product of storeProducts) {
      const name = product.name?.trim();
      if (!name) continue;
      const lower = name.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      names.push(name);
    }
    return names.sort((a, b) => a.localeCompare(b));
  }, [storeProducts]);

  const suggestions = useMemo(() => {
    const q = input.trim().toLowerCase();
    const ownedSet = new Set(ingredients.map((i) => i.toLowerCase()));
    return suggestionPool
      .filter((name) => !ownedSet.has(name.toLowerCase()))
      .filter((name) => !q || name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [input, ingredients, suggestionPool]);

  const addIngredientsFromValues = (rawValues: string[]) => {
    const cleaned = rawValues.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) return ingredients;

    const existingLower = new Set(ingredients.map((i) => i.toLowerCase()));
    const additions: string[] = [];
    let skippedDupes = 0;

    for (const value of cleaned) {
      const lower = value.toLowerCase();
      if (existingLower.has(lower)) {
        skippedDupes += 1;
      } else {
        existingLower.add(lower);
        additions.push(value);
      }
    }

    if (additions.length === 0 && skippedDupes > 0) {
      notify.info('That ingredient is already in your list.');
      return ingredients;
    }

    const next = [...ingredients, ...additions];
    setIngredients(next);
    setInput('');
    setDropdownOpen(false);
    setHighlightIndex(-1);
    return next;
  };

  const handleAddButton = () => {
    const parts = input
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    addIngredientsFromValues(parts);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (suggestions.length === 0) return;
      event.preventDefault();
      setDropdownOpen(true);
      setHighlightIndex((prev) => (prev + 1) % suggestions.length);
      return;
    }

    if (event.key === 'ArrowUp') {
      if (suggestions.length === 0) return;
      event.preventDefault();
      setDropdownOpen(true);
      setHighlightIndex((prev) =>
        prev <= 0 ? suggestions.length - 1 : prev - 1,
      );
      return;
    }

    if (event.key === 'Escape') {
      setDropdownOpen(false);
      setHighlightIndex(-1);
      return;
    }

    if (event.key === 'Enter' && dropdownOpen && highlightIndex >= 0) {
      const chosen = suggestions[highlightIndex];
      if (chosen) {
        event.preventDefault();
        addIngredientsFromValues([chosen]);
      }
    }
  };

  const removeIngredient = (target: string) => {
    setIngredients((prev) => prev.filter((item) => item !== target));
  };

  const clearAllIngredients = () => {
    setIngredients([]);
    setInput('');
    setDropdownOpen(false);
    setHighlightIndex(-1);
  };

  const handleDetailLoaded = useCallback((detail: RecipeDetail) => {
    setDetailCache((prev) =>
      prev[detail.id] ? prev : { ...prev, [detail.id]: detail },
    );
  }, []);

  const handleFindRecipes = async (event?: FormEvent) => {
    event?.preventDefault();
    let list = ingredients;
    if (input.trim()) {
      const extra = input
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      list = addIngredientsFromValues(extra);
    }

    if (list.length === 0) {
      notify.warning('Add at least one ingredient you have at home.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setHasSearched(true);
      const found = await findRecipesByPantry(list, 12, {
        diet: diet || undefined,
        max_time: maxTime || undefined,
      });
      setRecipes(found);

      // Hydrate recipe details in parallel (reusing cache) for accurate ingredient checklists
      const uncachedIds = found
        .map((r) => r.id)
        .filter((id) => !detailCache[id]);

      if (uncachedIds.length > 0) {
        setDetailsLoading(true);
        const settled = await Promise.allSettled(
          uncachedIds.map((id) => getRecipeDetail(id)),
        );
        const additions: Record<string, RecipeDetail> = {};
        for (const result of settled) {
          if (result.status === 'fulfilled') {
            additions[result.value.id] = result.value;
          }
        }
        if (Object.keys(additions).length > 0) {
          setDetailCache((prev) => ({ ...prev, ...additions }));
        }
        setDetailsLoading(false);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to find matching recipes right now.',
      );
      setRecipes([]);
    } finally {
      setLoading(false);
      setDetailsLoading(false);
    }
  };

  const handleAddSingleProduct = async (
    product: StoreProduct,
    recipeId: string,
  ) => {
    const key = `${recipeId}:${product.id}`;
    if (addingProductKey || addingAllRecipeId) return;
    try {
      setAddingProductKey(key);
      await addMatchedProductToCart(product.id, 1);
      notify.success(`Added ${product.name} to your cart.`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to add product to cart.',
      );
    } finally {
      setAddingProductKey(null);
    }
  };

  const handleAddAllForRecipe = async (
    recipeId: string,
    products: StoreProduct[],
  ) => {
    if (addingAllRecipeId || addingProductKey || products.length === 0) return;
    try {
      setAddingAllRecipeId(recipeId);
      let added = 0;
      for (const product of products) {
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
      setAddingAllRecipeId(null);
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

  return (
    <section className="space-y-6">
      {/* Ingredient Entry & Autocomplete */}
      <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#245B3C]">
          <Sparkles size={13} />
          Cook With What You Have
        </p>
        <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#193F2D] sm:text-2xl">
          Find Recipes From Your Kitchen
        </h2>
        <p className="mt-1 text-[13px] text-[#829084]">
          Add the ingredients you already have at home, discover real Tiny
          Plates recipes, and shop only what is missing from FreshMartBD.
        </p>

        <form onSubmit={handleFindRecipes} className="mt-5 space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            {/* Autocomplete Input Wrapper */}
            <div ref={inputWrapperRef} className="relative flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#829084]"
              />
              <input
                type="text"
                role="combobox"
                aria-expanded={dropdownOpen && suggestions.length > 0}
                aria-autocomplete="list"
                aria-controls="pantry-ingredient-suggestions"
                value={input}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setInput(e.target.value);
                  setDropdownOpen(true);
                  setHighlightIndex(-1);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Type an ingredient (e.g. chicken, tomato, onion)..."
                className="h-11 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 pl-10 pr-4 text-[13px] text-[#193F2D] outline-none transition-colors placeholder:text-[#829084] focus:border-[#245B3C] focus:bg-white"
              />

              {dropdownOpen &&
                (suggestions.length > 0 || input.trim().length > 0) && (
                  <ul
                    id="pantry-ingredient-suggestions"
                    role="listbox"
                    className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-64 overflow-y-auto rounded-xl border border-[#E5EBE2] bg-white p-1.5 shadow-lg"
                  >
                    {suggestions.map((suggestion, idx) => (
                      <li key={suggestion} role="option" aria-selected={idx === highlightIndex}>
                        <button
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            addIngredientsFromValues([suggestion]);
                          }}
                          onMouseEnter={() => setHighlightIndex(idx)}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                            idx === highlightIndex
                              ? 'bg-[#EEF5E9] text-[#193F2D]'
                              : 'text-[#3E5245] hover:bg-[#F5F8F2]'
                          }`}
                        >
                          <span className="truncate">
                            <HighlightMatch text={suggestion} query={input} />
                          </span>
                          <span className="ml-2 shrink-0 text-[10px] font-medium text-[#829084]">
                            Store catalog
                          </span>
                        </button>
                      </li>
                    ))}

                    {input.trim() &&
                      !suggestions.some(
                        (s) => s.toLowerCase() === input.trim().toLowerCase(),
                      ) && (
                        <li>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleAddButton();
                            }}
                            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[#245B3C] hover:bg-[#EEF5E9]"
                          >
                            <Plus size={13} />
                            Add custom ingredient &ldquo;{input.trim()}&rdquo;
                          </button>
                        </li>
                      )}
                  </ul>
                )}
            </div>

            <button
              type="button"
              onClick={handleAddButton}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#E5EBE2] bg-white px-4 text-[13px] font-semibold text-[#193F2D] transition-colors hover:bg-[#F5F8F2]"
            >
              <Plus size={14} />
              Add
            </button>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#193F2D] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ChefHat size={15} />
              {loading ? 'Searching...' : 'Find Recipes'}
            </button>
          </div>

          {/* Selected Ingredient Chips */}
          {ingredients.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E5EBE2] bg-[#F5F8F2]/40 px-4 py-3 text-xs text-[#829084]">
              No ingredients selected yet. Pick suggestions from the dropdown or
              type custom items separated by commas.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {ingredients.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9DEC0] bg-[#EEF5E9] px-2.5 py-1 text-xs font-semibold text-[#193F2D]"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeIngredient(item)}
                    aria-label={`Remove ${item}`}
                    className="cursor-pointer rounded-full text-[#245B3C] hover:text-[#B42318]"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={clearAllIngredients}
                className="ml-1 inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#829084] transition-colors hover:text-[#B42318]"
              >
                <Trash2 size={12} />
                Clear all
              </button>
            </div>
          )}

          {/* Secondary Optional Filters (only supported /pantry API params) */}
          <div className="flex flex-wrap items-center gap-3 border-t border-[#E5EBE2] pt-4">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#829084]">
              <SlidersHorizontal size={12} />
              Optional filters
            </span>
            <select
              value={diet}
              onChange={(e) => setDiet(e.target.value)}
              aria-label="Filter by dietary preference"
              className="h-9 rounded-lg border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-xs font-medium text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
            >
              {DIET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={maxTime}
              onChange={(e) => setMaxTime(e.target.value)}
              aria-label="Filter by maximum cooking time"
              className="h-9 rounded-lg border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-xs font-medium text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
            >
              {MAX_TIME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </form>
      </div>

      {/* Matching Recipe Results */}
      <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EBE2] pb-4">
          <div>
            <h3 className="text-[15px] font-bold text-[#193F2D]">
              Recipe Matches
              {hasSearched && !loading && recipes.length > 0
                ? ` (${recipes.length})`
                : ''}
            </h3>
            <p className="text-xs text-[#829084]">
              Compares each recipe&apos;s required ingredients against what you
              selected at home.
            </p>
          </div>
          {detailsLoading && (
            <span className="text-xs font-medium text-[#245B3C]">
              Checking ingredient availability...
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-14">
            <GlobalLoader
              variant="inline"
              message="Finding recipes from your ingredients..."
            />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#F3D1CE] bg-[#FDF2F2] px-4 py-3 text-xs font-medium text-[#B42318]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : !hasSearched ? (
          <p className="py-12 text-center text-[13px] text-[#829084]">
            Add your available ingredients above and click{' '}
            <strong className="text-[#193F2D]">Find Recipes</strong> to see what
            you can cook.
          </p>
        ) : recipes.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-[#829084]">
            No recipes matched those ingredients and filters. Try removing a
            filter or adding broader ingredients.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {recipes.map((recipe) => {
              const cached = detailCache[recipe.id];
              const requiredList = cached?.ingredients || [];

              // Compare against what the customer explicitly owns
              const classified = requiredList.map((req) => {
                const owned = isIngredientAvailableAtHome(req, ingredients);
                const match = owned
                  ? null
                  : matchIngredientToProduct(req, storeProducts);
                return { req, owned, match };
              });

              const ownedItems = classified.filter((c) => c.owned);
              const missingItems = classified.filter((c) => !c.owned);
              const fallbackMissing =
                requiredList.length === 0
                  ? recipe.missingIngredients || []
                  : [];

              const uniqueMatchedProducts = Array.from(
                new Map(
                  (requiredList.length > 0
                    ? missingItems
                        .filter((m) => m.match)
                        .map((m) => m.match!)
                    : fallbackMissing
                        .map((m) => matchIngredientToProduct(m, storeProducts))
                        .filter((p): p is StoreProduct => Boolean(p))
                  ).map((p) => [p.id, p]),
                ).values(),
              );

              const isAddingAll = addingAllRecipeId === recipe.id;

              return (
                <article
                  key={recipe.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5EBE2] bg-[#F5F8F2]/35 transition-colors hover:border-[#C9DEC0]"
                >
                  <div>
                    <div className="flex flex-col sm:flex-row">
                      <div className="aspect-[16/10] w-full shrink-0 overflow-hidden bg-[#F5F8F2] sm:aspect-square sm:w-36">
                        {recipe.image ? (
                          <img
                            src={recipe.image}
                            alt={recipe.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <ChefHat
                              size={24}
                              strokeWidth={1.5}
                              className="text-[#829084]"
                            />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 p-4">
                        <h4 className="line-clamp-2 text-[15px] font-bold leading-snug text-[#193F2D]">
                          {recipe.title}
                        </h4>
                        {recipe.description && (
                          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#829084]">
                            {recipe.description}
                          </p>
                        )}
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                          {recipe.totalTime && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#E5EBE2] bg-white px-2 py-0.5 font-medium text-[#526056]">
                              <Clock size={11} className="text-[#245B3C]" />
                              {recipe.totalTime}
                            </span>
                          )}
                          {requiredList.length > 0 && (
                            <>
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#EEF5E9] px-2 py-0.5 font-semibold text-[#245B3C] tabular-nums">
                                <CheckCircle2 size={11} />
                                {ownedItems.length} at home
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#FCF7E8] px-2 py-0.5 font-semibold text-[#8A5A12] tabular-nums">
                                <ShoppingBag size={11} />
                                {missingItems.length} missing
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Ingredient Availability & FreshMart Missing Matches */}
                    {requiredList.length > 0 && (
                      <div className="space-y-3 border-t border-[#E5EBE2] bg-white p-4">
                        {uniqueMatchedProducts.length > 0 && (
                          <div>
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#245B3C]">
                                Missing — Available on FreshMartBD (
                                {uniqueMatchedProducts.length})
                              </p>
                              {uniqueMatchedProducts.length > 1 && (
                                <button
                                  type="button"
                                  disabled={
                                    isAddingAll || Boolean(addingProductKey)
                                  }
                                  onClick={() =>
                                    handleAddAllForRecipe(
                                      recipe.id,
                                      uniqueMatchedProducts,
                                    )
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#193F2D] px-2.5 py-1 text-[10px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
                                >
                                  <ShoppingCart size={10} />
                                  {isAddingAll
                                    ? 'Adding...'
                                    : 'Add All Available'}
                                </button>
                              )}
                            </div>

                            <div className="space-y-1.5">
                              {uniqueMatchedProducts.slice(0, 4).map((prod) => {
                                const busy =
                                  addingProductKey ===
                                    `${recipe.id}:${prod.id}` || isAddingAll;
                                return (
                                  <div
                                    key={prod.id}
                                    className="flex items-center justify-between gap-2.5 rounded-lg border border-[#E5EBE2] bg-[#F5F8F2]/55 px-2.5 py-2"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      {prod.image_url ? (
                                        <img
                                          src={prod.image_url}
                                          alt={prod.name}
                                          className="h-8 w-8 shrink-0 rounded-md border border-[#E5EBE2] bg-white object-cover"
                                        />
                                      ) : (
                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#E5EBE2] bg-white">
                                          <ShoppingBag
                                            size={13}
                                            className="text-[#829084]"
                                          />
                                        </div>
                                      )}
                                      <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold text-[#193F2D]">
                                          {prod.name}
                                        </p>
                                        <p className="text-[10px] font-medium text-[#245B3C] tabular-nums">
                                          {formatPrice(prod.price)} ·{' '}
                                          {prod.stock} in stock
                                        </p>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() =>
                                        handleAddSingleProduct(prod, recipe.id)
                                      }
                                      className="shrink-0 cursor-pointer rounded-md bg-[#193F2D] px-2.5 py-1 text-[10px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
                                    >
                                      {busy ? '...' : 'Add'}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {missingItems.some((m) => !m.match) && (
                          <p className="text-[11px] text-[#829084]">
                            No store match for:{' '}
                            <span className="font-medium text-[#8A5A12]">
                              {missingItems
                                .filter((m) => !m.match)
                                .slice(0, 3)
                                .map((m) => m.req)
                                .join(', ')}
                              {missingItems.filter((m) => !m.match).length > 3
                                ? ` +${missingItems.filter((m) => !m.match).length - 3} more`
                                : ''}
                            </span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="border-t border-[#E5EBE2] bg-white px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setDetailRecipeId(recipe.id)}
                      className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#193F2D] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#245B3C]"
                    >
                      <Eye size={13} />
                      View Full Recipe & Checklist
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Ingredient Substitutions Lookup */}
      <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
        <div className="flex items-center gap-2">
          <RefreshCw size={16} className="text-[#245B3C]" />
          <h3 className="text-[15px] font-bold text-[#193F2D]">
            Ingredient Substitutions
          </h3>
        </div>
        <p className="mt-1 text-xs text-[#829084]">
          Missing an ingredient? Find practical replacements instantly.
        </p>

        <form
          onSubmit={handleFindSubstitutions}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={subInput}
            onChange={(e) => setSubInput(e.target.value)}
            placeholder="e.g. butter, heavy cream"
            className="h-10 flex-1 rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3.5 text-[13px] text-[#193F2D] outline-none transition-colors focus:border-[#245B3C] focus:bg-white"
          />
          <button
            type="submit"
            disabled={subLoading}
            className="h-10 cursor-pointer rounded-xl bg-[#245B3C] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#193F2D] disabled:opacity-60"
          >
            {subLoading ? 'Looking up...' : 'Find Substitutes'}
          </button>
        </form>

        {subError && (
          <p className="mt-3 text-xs font-medium text-red-600">{subError}</p>
        )}

        {subResults.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {subResults.map((res) => (
              <div
                key={res.ingredient}
                className="rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 p-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#245B3C]">
                  {res.ingredient}
                </p>
                {res.options.length === 0 ? (
                  <p className="mt-1.5 text-xs text-[#829084]">
                    No direct substitutes found.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1 text-[13px] text-[#193F2D]">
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
        availableIngredients={ingredients}
        cachedDetail={detailRecipeId ? detailCache[detailRecipeId] || null : null}
        onDetailLoaded={handleDetailLoaded}
        onClose={() => setDetailRecipeId(null)}
      />
    </section>
  );
}
