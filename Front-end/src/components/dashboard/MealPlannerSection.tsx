'use client';

import { useState, type FormEvent } from 'react';
import {
  CalendarDays,
  ChefHat,
  Eye,
  ListChecks,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  generateShoppingList,
  searchRecipes,
  type GeneratedShoppingItem,
  type RecipeSummary,
  type StoreProduct,
} from '@/lib/tiny-plates';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';
import RecipeDetailModal from '@/components/dashboard/RecipeDetailModal';

const DAYS = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
] as const;

const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner'] as const;

export type MealPlanMap = Record<string, RecipeSummary>;

function slotKey(day: string, meal: string) {
  return `${day}:${meal}`;
}

export default function MealPlannerSection({
  plan,
  onChangePlan,
  storeProducts,
  onCreateShoppingListFromPlan,
}: {
  plan: MealPlanMap;
  onChangePlan: (next: MealPlanMap) => void;
  storeProducts: StoreProduct[];
  onCreateShoppingListFromPlan: (
    title: string,
    items: GeneratedShoppingItem[],
  ) => void;
}) {
  const [pickerSlot, setPickerSlot] = useState<{
    day: string;
    meal: string;
  } | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RecipeSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [generating, setGenerating] = useState(false);
  const [detailRecipeId, setDetailRecipeId] = useState<string | null>(null);

  const plannedEntries = Object.values(plan);

  const handleSearch = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    try {
      setSearching(true);
      setSearchError('');
      const list = await searchRecipes(trimmed, 8);
      setResults(list);
      if (list.length === 0) {
        setSearchError('No matching recipes found. Try another keyword.');
      }
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to search recipes.',
      );
    } finally {
      setSearching(false);
    }
  };

  const assignRecipe = (recipe: RecipeSummary) => {
    if (!pickerSlot) return;
    const key = slotKey(pickerSlot.day, pickerSlot.meal);
    onChangePlan({ ...plan, [key]: recipe });
    notify.success(`Assigned "${recipe.title}" to ${pickerSlot.day} ${pickerSlot.meal}.`);
    setPickerSlot(null);
  };

  const removeRecipe = (day: string, meal: string) => {
    const next = { ...plan };
    delete next[slotKey(day, meal)];
    onChangePlan(next);
  };

  const handleGenerateList = async () => {
    const uniqueIds = Array.from(new Set(plannedEntries.map((r) => r.id)));
    if (uniqueIds.length === 0) {
      notify.warning('Add at least one meal to your weekly plan first.');
      return;
    }

    try {
      setGenerating(true);
      const items = await generateShoppingList(uniqueIds);
      if (items.length === 0) {
        notify.warning('No ingredients returned for the selected recipes.');
        return;
      }
      onCreateShoppingListFromPlan('Weekly Meal Plan List', items);
      notify.success(
        `Generated shopping list with ${items.length} ingredients in My Shopping Lists.`,
      );
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : 'Unable to generate shopping list.',
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)] sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A9D58D]/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#245B3C]">
            <CalendarDays size={12} />
            Food & Meal Tools
          </span>
          <h1 className="mt-2.5 text-2xl font-black tracking-tight text-[#193F2D]">
            Weekly Meal Planner
          </h1>
          <p className="mt-1 text-sm text-[#829084]">
            Plan Breakfast, Lunch, and Dinner across the week and generate a
            combined shopping list. ({plannedEntries.length} meals planned)
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateList}
          disabled={generating || plannedEntries.length === 0}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#193F2D] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#245B3C] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ListChecks size={16} />
          {generating ? 'Generating...' : 'Generate Shopping List'}
        </button>
      </div>

      {/* Honest persistence notice */}
      <p className="rounded-2xl border border-[#245B3C]/15 bg-[#EEF5E9] px-4 py-3 text-xs font-medium text-[#245B3C]">
        Note: Weekly meal plans are currently kept in your active session.
        PostgreSQL persistence requires adding a backend meal-plans endpoint
        (not yet present in the NestJS server).
      </p>

      {/* 7-day Calendar Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DAYS.map((day) => (
          <div
            key={day}
            className="rounded-2xl border border-[#193F2D]/10 bg-white p-4 shadow-[0_8px_24px_rgba(25,63,45,0.04)]"
          >
            <h2 className="mb-3 border-b border-[#193F2D]/10 pb-2 text-sm font-extrabold uppercase tracking-wider text-[#193F2D]">
              {day}
            </h2>

            <div className="space-y-2.5">
              {MEAL_SLOTS.map((meal) => {
                const assigned = plan[slotKey(day, meal)];
                return (
                  <div
                    key={meal}
                    className="rounded-xl border border-[#193F2D]/10 bg-[#F5F8F2] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#245B3C]">
                        {meal}
                      </span>
                      {assigned ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailRecipeId(assigned.id)}
                            aria-label={`View ${assigned.title}`}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-[#193F2D] hover:bg-white"
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeRecipe(day, meal)}
                            aria-label={`Remove ${day} ${meal}`}
                            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-red-500 hover:bg-red-50"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ) : null}
                    </div>

                    {assigned ? (
                      <div className="mt-2 flex items-center gap-2.5">
                        {assigned.image ? (
                          <img
                            src={assigned.image}
                            alt={assigned.title}
                            className="h-10 w-10 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white">
                            <ChefHat size={16} className="text-[#A9D58D]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[#193F2D]">
                            {assigned.title}
                          </p>
                          <button
                            type="button"
                            onClick={() => setPickerSlot({ day, meal })}
                            className="mt-0.5 cursor-pointer text-[11px] font-semibold text-[#245B3C] hover:underline"
                          >
                            Replace recipe
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPickerSlot({ day, meal })}
                        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#245B3C]/30 bg-white py-2 text-xs font-bold text-[#245B3C] transition hover:border-[#245B3C] hover:bg-[#A9D58D]/20"
                      >
                        <Plus size={13} />
                        Add Recipe
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Recipe Picker Modal */}
      {pickerSlot && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center p-4">
          <div
            onClick={() => setPickerSlot(null)}
            className="fixed inset-0 bg-[#193F2D]/45 backdrop-blur-xs"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search and assign recipe"
            className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#193F2D]/10 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#245B3C]">
                  Assign Recipe
                </p>
                <h3 className="text-lg font-black text-[#193F2D]">
                  {pickerSlot.day} — {pickerSlot.meal}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                aria-label="Close recipe picker"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#193F2D]/15 text-[#193F2D]"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSearch} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#829084]"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search recipes (e.g. chicken pasta, salad)..."
                  className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] pl-10 pr-4 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="cursor-pointer rounded-xl bg-[#193F2D] px-5 text-sm font-bold text-white transition hover:bg-[#245B3C] disabled:opacity-60"
              >
                {searching ? 'Searching...' : 'Search'}
              </button>
            </form>

            <div className="mt-5">
              {searching ? (
                <div className="flex justify-center py-10">
                  <GlobalLoader
                    variant="inline"
                    message="Searching Tiny Plates recipes..."
                  />
                </div>
              ) : searchError ? (
                <p className="py-8 text-center text-sm text-[#829084]">
                  {searchError}
                </p>
              ) : results.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#829084]">
                  Search above to discover real recipes from Tiny Plates.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {results.map((recipe) => (
                    <div
                      key={recipe.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#193F2D]/10 bg-[#F5F8F2] p-3"
                    >
                      <div className="flex items-start gap-3">
                        {recipe.image ? (
                          <img
                            src={recipe.image}
                            alt={recipe.title}
                            className="h-16 w-16 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white">
                            <ChefHat size={20} className="text-[#A9D58D]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="line-clamp-2 text-sm font-bold text-[#193F2D]">
                            {recipe.title}
                          </h4>
                          {recipe.totalTime && (
                            <p className="mt-1 text-xs text-[#829084]">
                              {recipe.totalTime}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => assignRecipe(recipe)}
                          className="flex-1 cursor-pointer rounded-full bg-[#193F2D] py-1.5 text-xs font-bold text-white transition hover:bg-[#245B3C]"
                        >
                          Assign
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailRecipeId(recipe.id)}
                          className="cursor-pointer rounded-full border border-[#193F2D]/15 bg-white px-3 py-1.5 text-xs font-bold text-[#193F2D]"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <RecipeDetailModal
        recipeId={detailRecipeId}
        storeProducts={storeProducts}
        onClose={() => setDetailRecipeId(null)}
      />
    </section>
  );
}
