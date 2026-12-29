'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  CalendarDays,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FolderOpen,
  ListChecks,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  addMatchedProductToCart,
  generateShoppingList,
  getPopularRecipes,
  matchIngredientToProduct,
  searchRecipes,
  type GeneratedShoppingItem,
  type RecipeSummary,
  type StoreProduct,
} from '@/lib/tiny-plates';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';
import RecipeDetailModal from '@/components/dashboard/RecipeDetailModal';

const DAYS = ['Day 1', 'Day 2', 'Day 3'] as const;
const LEGACY_WEEKDAYS = [
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
] as const;

const MEAL_SLOTS = ['Breakfast', 'Lunch', 'Dinner'] as const;
type MealSlot = (typeof MEAL_SLOTS)[number];

const CUISINE_OPTIONS = [
  'Any cuisine',
  'Bengali / South Asian',
  'Mediterranean',
  'Italian',
  'Asian',
  'Mexican',
  'American',
];

const DIET_OPTIONS = [
  { value: '', label: 'No preference' },
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'gluten-free', label: 'Gluten-Free' },
  { value: 'dairy-free', label: 'Dairy-Free' },
];

export type MealPlanMap = Record<string, RecipeSummary>;

type SavedMealPlanRecord = {
  id: string;
  name: string;
  start_date: string;
  people_count: number;
  preferences?: {
    cuisine?: string;
    diet?: string;
    excluded_ingredients?: string[];
    selected_meals?: string[];
  };
  meals?: Record<
    string,
    {
      id: string;
      title: string;
      description?: string;
      image?: string;
      totalTime?: string;
      prepTime?: string;
      cookTime?: string;
      servings?: number | string;
    }
  >;
  created_at?: string;
  updated_at?: string;
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDateForDayOffset(startDate: string, offsetDays: number): string {
  if (!startDate) return '—';
  const start = new Date(`${startDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(start.getTime())) return startDate;
  const target = new Date(start);
  target.setDate(start.getDate() + offsetDays);
  return target.toLocaleDateString('en-BD', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function formatDateRange(startDate: string, spanDays: number = DAYS.length): string {
  if (!startDate) return '—';
  const start = new Date(`${startDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(start.getTime())) return startDate;
  const end = new Date(start);
  end.setDate(start.getDate() + Math.max(0, spanDays - 1));
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-BD', { month: 'short', day: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
}

function detectLegacyPlan(meals: Record<string, unknown>): boolean {
  return Object.keys(meals).some((k) => {
    const dayPrefix = k.split(':')[0];
    return (LEGACY_WEEKDAYS as readonly string[]).includes(dayPrefix);
  });
}

/**
 * Resolves the storage key in `plan` for a given 0-based day index (0..2) and meal slot.
 * Keeps compatibility with older 7-day plans using weekday keys without mutating/deleting extra days.
 */
function resolveSlotKey(
  plan: MealPlanMap,
  dayIndex: number,
  meal: string,
): string {
  const newKey = slotKey(DAYS[dayIndex], meal);
  if (plan[newKey]) return newKey;
  const legacyDay = LEGACY_WEEKDAYS[dayIndex];
  if (legacyDay) {
    const legacyKey = slotKey(legacyDay, meal);
    if (plan[legacyKey]) return legacyKey;
  }
  return newKey;
}

function serializeMeals(plan: MealPlanMap) {
  const out: Record<
    string,
    {
      id: string;
      title: string;
      description?: string;
      image?: string;
      totalTime?: string;
      prepTime?: string;
      cookTime?: string;
      servings?: number | string;
    }
  > = {};
  for (const [k, r] of Object.entries(plan)) {
    out[k] = {
      id: r.id,
      title: r.title,
      description: r.description,
      image: r.image,
      totalTime: r.totalTime,
      prepTime: r.prepTime,
      cookTime: r.cookTime,
      servings: r.servings,
    };
  }
  return out;
}

function slotKey(day: string, meal: string) {
  return `${day}:${meal}`;
}

function formatPrice(value: number | string) {
  const num = Number(value);
  if (Number.isNaN(num)) return `৳${value}`;
  return `৳${num.toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;
}

function isExcluded(recipe: RecipeSummary, excluded: string[]) {
  if (excluded.length === 0) return false;
  const hay = `${recipe.title} ${recipe.description || ''}`.toLowerCase();
  return excluded.some((term) => term && hay.includes(term));
}

export default function MealPlannerSection({
  plan,
  onChangePlan,
  storeProducts,
  onOpenShoppingList,
}: {
  plan: MealPlanMap;
  onChangePlan: (next: MealPlanMap) => void;
  storeProducts: StoreProduct[];
  onOpenShoppingList: (listId: string) => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  // Configuration
  const [planName, setPlanName] = useState('My 3-Day Meal Plan');
  const [startDate, setStartDate] = useState(todayIso);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [legacyNotice, setLegacyNotice] = useState('');
  const [people, setPeople] = useState(2);
  const [selectedMeals, setSelectedMeals] = useState<MealSlot[]>([
    'Breakfast',
    'Lunch',
    'Dinner',
  ]);
  const [cuisine, setCuisine] = useState('Any cuisine');
  const [diet, setDiet] = useState('');
  const [excludedInput, setExcludedInput] = useState('');

  // PostgreSQL saved plans state
  const [savedPlans, setSavedPlans] = useState<SavedMealPlanRecord[]>([]);
  const [savedLoading, setSavedLoading] = useState(true);
  const [savedError, setSavedError] = useState('');
  const [savingPlan, setSavingPlan] = useState(false);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);

  const loadSavedPlans = useCallback(async () => {
    try {
      setSavedLoading(true);
      setSavedError('');
      const res = await fetch('/api/meal-plans', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to load saved meal plans.');
      }
      setSavedPlans(Array.isArray(data) ? data : []);
    } catch (err) {
      setSavedError(
        err instanceof Error ? err.message : 'Unable to load saved meal plans.',
      );
    } finally {
      setSavedLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSavedPlans();
  }, [loadSavedPlans]);

  const handleSavePlan = async () => {
    if (savingPlan) return;
    if (Object.keys(plan).length === 0) {
      notify.warning('Add or generate at least one meal before saving.');
      return;
    }
    const trimmedName = planName.trim() || 'My 3-Day Meal Plan';
    const payload = {
      name: trimmedName,
      start_date: startDate || todayIso(),
      people_count: people,
      preferences: {
        cuisine,
        diet,
        excluded_ingredients: excludedInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        selected_meals: selectedMeals,
      },
      meals: serializeMeals(plan),
    };

    try {
      setSavingPlan(true);
      const url = activePlanId
        ? `/api/meal-plans/${encodeURIComponent(activePlanId)}`
        : '/api/meal-plans';
      const method = activePlanId ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(data?.message)
          ? data.message.join(' ')
          : data?.message || 'Unable to save meal plan.';
        throw new Error(msg);
      }

      if (data?.id) setActivePlanId(data.id);
      notify.success(
        activePlanId
          ? 'Meal plan updated in your account!'
          : 'Meal plan saved to your account!',
      );
      await loadSavedPlans();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to save meal plan.',
      );
    } finally {
      setSavingPlan(false);
    }
  };

  const handleOpenSavedPlan = async (id: string) => {
    if (busyPlanId) return;
    try {
      setBusyPlanId(id);
      const res = await fetch(`/api/meal-plans/${encodeURIComponent(id)}`, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });
      const data: SavedMealPlanRecord | null = await res.json().catch(() => null);
      if (!res.ok || !data) {
        throw new Error('Unable to open saved meal plan.');
      }

      setActivePlanId(data.id);
      setPlanName(data.name);
      setStartDate((data.start_date || todayIso()).slice(0, 10));
      setPeople(data.people_count || 2);
      setCuisine(data.preferences?.cuisine || 'Any cuisine');
      setDiet(data.preferences?.diet || '');
      setExcludedInput(
        (data.preferences?.excluded_ingredients || []).join(', '),
      );
      if (
        Array.isArray(data.preferences?.selected_meals) &&
        data.preferences.selected_meals.length > 0
      ) {
        const valid = data.preferences.selected_meals.filter((m): m is MealSlot =>
          (MEAL_SLOTS as readonly string[]).includes(m),
        );
        if (valid.length > 0) setSelectedMeals(valid);
      }

      const restored: MealPlanMap = {};
      for (const [k, r] of Object.entries(data.meals || {})) {
        restored[k] = { ...r, raw: r as unknown as Record<string, unknown> };
      }
      const isLegacy = detectLegacyPlan(data.meals || {});
      setLegacyNotice(
        isLegacy
          ? 'This saved plan uses the previous 7-day weekday format. Displaying the first 3 days here; original saved days are kept intact unless you regenerate the plan.'
          : '',
      );
      onChangePlan(restored);
      setActiveDayIndex(0);
      setSummaryItems([]);
      notify.success(`Loaded "${data.name}".`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to open meal plan.',
      );
    } finally {
      setBusyPlanId(null);
    }
  };

  const handleDeleteSavedPlan = async (id: string, name: string) => {
    if (busyPlanId) return;
    if (!window.confirm(`Delete saved meal plan "${name}"?`)) return;

    try {
      setBusyPlanId(id);
      const res = await fetch(`/api/meal-plans/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || 'Unable to delete meal plan.');
      }
      if (activePlanId === id) setActivePlanId(null);
      notify.success('Meal plan deleted.');
      await loadSavedPlans();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to delete meal plan.',
      );
    } finally {
      setBusyPlanId(null);
    }
  };

  const handleStartNewPlan = () => {
    setActivePlanId(null);
    setPlanName('My 3-Day Meal Plan');
    setStartDate(todayIso());
    setActiveDayIndex(0);
    setLegacyNotice('');
    onChangePlan({});
    setSummaryItems([]);
  };

  // Generation & feedback state
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planNotice, setPlanNotice] = useState('');
  const [planError, setPlanError] = useState('');

  // Manual recipe picker state
  const [pickerSlot, setPickerSlot] = useState<{
    day: string;
    meal: string;
  } | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RecipeSummary[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  // Recipe detail modal
  const [detailRecipeId, setDetailRecipeId] = useState<string | null>(null);

  // Shopping summary state
  const [summaryItems, setSummaryItems] = useState<GeneratedShoppingItem[]>([]);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [addingAll, setAddingAll] = useState(false);

  const activeDayLabel = DAYS[activeDayIndex] ?? DAYS[0];

  // Collect active 3-day entries (maps legacy weekday keys safely if present)
  const threeDayEntries = useMemo(() => {
    const items: RecipeSummary[] = [];
    for (let d = 0; d < DAYS.length; d += 1) {
      for (const meal of MEAL_SLOTS) {
        const key = resolveSlotKey(plan, d, meal);
        const recipe = plan[key];
        if (recipe) items.push(recipe);
      }
    }
    return items;
  }, [plan]);

  const plannedEntries = threeDayEntries;

  const toggleMealSlot = (slot: MealSlot) => {
    setSelectedMeals((prev) => {
      if (prev.includes(slot)) {
        if (prev.length === 1) return prev; // Keep at least one meal active
        return prev.filter((m) => m !== slot);
      }
      return [...prev, slot];
    });
  };

  // Automatic 3-day plan generation using real Tiny Plates backend proxies
  const handleGenerateWeeklyPlan = async () => {
    if (generatingPlan) return;

    const excludedTerms = excludedInput
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const cuisineKeyword = cuisine === 'Any cuisine' ? '' : cuisine;
    const dietKeyword = diet.trim();
    const prefPrefix = [dietKeyword, cuisineKeyword].filter(Boolean).join(' ');
    const queryOpts = {
      cuisine: cuisine === 'Any cuisine' ? undefined : cuisine,
      diet: dietKeyword || undefined,
    };

    try {
      setGeneratingPlan(true);
      setPlanError('');
      setPlanNotice('');
      setLegacyNotice('');

      const [breakfastPool, lunchPool, dinnerPool, popularFallback] =
        await Promise.all([
          selectedMeals.includes('Breakfast')
            ? searchRecipes(`${prefPrefix} breakfast`.trim(), 9, queryOpts).catch(
                () => [],
              )
            : Promise.resolve([]),
          selectedMeals.includes('Lunch')
            ? searchRecipes(`${prefPrefix} lunch`.trim(), 9, queryOpts).catch(
                () => [],
              )
            : Promise.resolve([]),
          selectedMeals.includes('Dinner')
            ? searchRecipes(`${prefPrefix} dinner`.trim(), 9, queryOpts).catch(
                () => [],
              )
            : Promise.resolve([]),
          getPopularRecipes(12, queryOpts).catch(() => []),
        ]);

      const filterPool = (pool: RecipeSummary[]) =>
        pool.filter((r) => !isExcluded(r, excludedTerms));

      const bList = filterPool(breakfastPool);
      const lList = filterPool(lunchPool);
      const dList = filterPool(dinnerPool);
      const fallback = filterPool(popularFallback);

      if (
        bList.length === 0 &&
        lList.length === 0 &&
        dList.length === 0 &&
        fallback.length === 0
      ) {
        setPlanError(
          'No matching recipes were returned from Tiny Plates for these preferences. Try broadening your cuisine, diet, or excluded ingredients.',
        );
        return;
      }

      const usedIds = new Set<string>();
      const pickNext = (primary: RecipeSummary[], backup: RecipeSummary[]) => {
        const freshPrimary = primary.find((r) => !usedIds.has(r.id));
        if (freshPrimary) {
          usedIds.add(freshPrimary.id);
          return freshPrimary;
        }
        const freshBackup = backup.find((r) => !usedIds.has(r.id));
        if (freshBackup) {
          usedIds.add(freshBackup.id);
          return freshBackup;
        }
        return primary[0] || backup[0] || null;
      };

      const nextPlan: MealPlanMap = {};
      let usedFallbackCount = 0;

      for (const day of DAYS) {
        for (const meal of selectedMeals) {
          const primary =
            meal === 'Breakfast' ? bList : meal === 'Lunch' ? lList : dList;
          const chosen = pickNext(primary, fallback);
          if (chosen) {
            if (!primary.some((p) => p.id === chosen.id)) {
              usedFallbackCount += 1;
            }
            nextPlan[slotKey(day, meal)] = chosen;
          }
        }
      }

      onChangePlan(nextPlan);
      setActiveDayIndex(0);
      setSummaryItems([]);

      const notices: string[] = [];
      if (usedFallbackCount > 0) {
        notices.push(
          `${usedFallbackCount} slot(s) used general popular recipes because the API returned fewer matches for that exact meal type.`,
        );
      }
      if (excludedTerms.length > 0) {
        notices.push(
          'Excluded ingredients are filtered by recipe title/description when supported by search results—verify full ingredient lists inside View Details.',
        );
      }
      if (notices.length > 0) {
        setPlanNotice(notices.join(' '));
      }

      notify.success(
        `Generated a ${DAYS.length}-day meal plan with ${Object.keys(nextPlan).length} real recipes.`,
      );
    } catch (err) {
      setPlanError(
        err instanceof Error
          ? err.message
          : 'Unable to generate a weekly meal plan right now.',
      );
    } finally {
      setGeneratingPlan(false);
    }
  };

  // Manual search inside Replace / Add Recipe modal
  const handleSearch = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    try {
      setSearching(true);
      setSearchError('');
      const list = await searchRecipes(trimmed, 10);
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
    const dayIdx = DAYS.indexOf(pickerSlot.day as (typeof DAYS)[number]);
    const key =
      dayIdx >= 0
        ? resolveSlotKey(plan, dayIdx, pickerSlot.meal)
        : slotKey(pickerSlot.day, pickerSlot.meal);
    onChangePlan({ ...plan, [key]: recipe });
    notify.success(
      `Assigned "${recipe.title}" to ${pickerSlot.day} ${pickerSlot.meal}.`,
    );
    setPickerSlot(null);
  };

  const removeRecipe = (dayIndex: number, meal: string) => {
    const next = { ...plan };
    delete next[resolveSlotKey(plan, dayIndex, meal)];
    onChangePlan(next);
  };

  // Build combined shopping summary using Tiny Plates /shopping-list
  const handleBuildShoppingSummary = async () => {
    const counts = new Map<string, number>();
    for (const recipe of plannedEntries) {
      counts.set(recipe.id, (counts.get(recipe.id) || 0) + 1);
    }

    if (counts.size === 0) {
      notify.warning('Add or generate at least one meal first.');
      return;
    }

    // Pass "<recipeId>:<servings>" scaled by configured number of people
    const recipeParams = Array.from(counts.entries())
      .slice(0, 20)
      .map(([id, times]) => `${id}:${Math.max(1, people * times)}`);

    try {
      setSummaryLoading(true);
      setSummaryError('');
      const items = await generateShoppingList(recipeParams);
      setSummaryItems(items);

      if (items.length === 0) {
        notify.warning('No ingredients returned for the planned recipes.');
      } else {
        notify.success(
          `Shopping summary ready with ${items.length} unique ingredients.`,
        );
      }
    } catch (err) {
      setSummaryError(
        err instanceof Error
          ? err.message
          : 'Unable to calculate shopping summary.',
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  // Match summary ingredients against real in-stock FreshMart PostgreSQL products
  const { matchedProducts, unavailableIngredients, estimatedTotal } = useMemo(() => {
    const productMap = new Map<
      string,
      { product: StoreProduct; matchedNames: string[] }
    >();
    const unavailable: GeneratedShoppingItem[] = [];

    for (const item of summaryItems) {
      const matched = matchIngredientToProduct(item.name, storeProducts);
      if (matched && matched.stock > 0) {
        const existing = productMap.get(matched.id);
        if (existing) {
          existing.matchedNames.push(item.display);
        } else {
          productMap.set(matched.id, {
            product: matched,
            matchedNames: [item.display],
          });
        }
      } else {
        unavailable.push(item);
      }
    }

    const matchedList = Array.from(productMap.values());
    const total = matchedList.reduce(
      (sum, entry) => sum + Number(entry.product.price || 0),
      0,
    );

    return {
      matchedProducts: matchedList,
      unavailableIngredients: unavailable,
      estimatedTotal: total,
    };
  }, [summaryItems, storeProducts]);

  const handleAddSingleProduct = async (product: StoreProduct) => {
    if (addingProductId || addingAll) return;
    try {
      setAddingProductId(product.id);
      await addMatchedProductToCart(product.id, 1);
      notify.success(`Added ${product.name} to your cart.`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to add product to cart.',
      );
    } finally {
      setAddingProductId(null);
    }
  };

  const handleAddAllMatched = async () => {
    if (addingAll || matchedProducts.length === 0) return;
    try {
      setAddingAll(true);
      let addedCount = 0;
      for (const entry of matchedProducts) {
        await addMatchedProductToCart(entry.product.id, 1);
        addedCount += 1;
      }
      notify.success(`Added ${addedCount} available products to your cart.`);
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : 'Some items could not be added to cart.',
      );
    } finally {
      setAddingAll(false);
    }
  };

  // Send to My Shopping Lists modal state
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferLists, setTransferLists] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const [transferLoadingLists, setTransferLoadingLists] = useState(false);
  const [transferTarget, setTransferTarget] = useState<'new' | string>('new');
  const [transferNewName, setTransferNewName] = useState(
    'Meal Planner Shopping',
  );
  const [transferSubmitting, setTransferSubmitting] = useState(false);

  const openTransferModal = async () => {
    if (summaryItems.length === 0) return;
    setTransferOpen(true);
    setTransferNewName(`${planName.trim() || '3-Day Meal Plan'} Shopping`);
    setTransferTarget('new');
    try {
      setTransferLoadingLists(true);
      const res = await fetch('/api/shopping-lists', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (res.ok && Array.isArray(data)) {
        setTransferLists(
          data.map((l: { id: string; name: string }) => ({
            id: l.id,
            name: l.name,
          })),
        );
      } else {
        setTransferLists([]);
      }
    } catch {
      setTransferLists([]);
    } finally {
      setTransferLoadingLists(false);
    }
  };

  const handleConfirmTransfer = async (event: FormEvent) => {
    event.preventDefault();
    if (transferSubmitting || summaryItems.length === 0) return;

    try {
      setTransferSubmitting(true);
      let targetListId = transferTarget;

      if (targetListId === 'new') {
        const listName = transferNewName.trim() || 'Meal Planner Shopping';
        const createRes = await fetch('/api/shopping-lists', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: listName }),
        });
        const created = await createRes.json().catch(() => null);
        if (!createRes.ok || !created?.id) {
          throw new Error(
            created?.message || 'Unable to create shopping list.',
          );
        }
        targetListId = created.id;
      }

      const payloadItems = summaryItems.map((item) => {
        const match = matchIngredientToProduct(item.name, storeProducts);
        const qtyMatch = (item.quantityText || '').match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
        const parsedQty = qtyMatch ? Number(qtyMatch[1]) : 1;
        const parsedUnit = qtyMatch && qtyMatch[2].trim() ? qtyMatch[2].trim().slice(0, 40) : null;
        return {
          item_name: (match ? match.name : item.name).slice(0, 180),
          product_id: match && Number(match.stock) > 0 ? match.id : null,
          quantity: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1,
          unit: parsedUnit,
          notes: match ? `From recipe: ${item.display}` : null,
        };
      });

      const bulkRes = await fetch(
        `/api/shopping-lists/${encodeURIComponent(targetListId)}/items/bulk`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: payloadItems }),
        },
      );
      const bulkData = await bulkRes.json().catch(() => null);
      if (!bulkRes.ok) {
        throw new Error(
          bulkData?.message || 'Unable to save items to shopping list.',
        );
      }

      const added = Number(bulkData?.added ?? 0);
      const skipped = Number(bulkData?.skipped ?? 0);
      notify.success(
        skipped > 0
          ? `Saved ${added} item(s) (${skipped} duplicate skipped).`
          : `Saved ${added} item(s) to your shopping list.`,
      );
      setTransferOpen(false);
      onOpenShoppingList(targetListId);
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : 'Unable to transfer ingredients to shopping list.',
      );
    } finally {
      setTransferSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      {/* Configuration & Generator Header */}
      <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#245B3C]">
              <Sparkles size={13} />
              3-Day Planning Tool
            </p>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#193F2D] sm:text-2xl">
              Smart Meal Planner
            </h2>
            <p className="mt-1 text-[13px] text-[#829084]">
              Plan 3 days at a time, browse each day cleanly, and aggregate your
              shopping across all three days.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateWeeklyPlan}
            disabled={generatingPlan}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#193F2D] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              className={generatingPlan ? 'animate-spin' : ''}
            />
            {generatingPlan ? 'Generating Plan...' : 'Generate 3-Day Plan'}
          </button>
        </div>

        {/* Preferences Form */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E5EBE2] pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#193F2D]">
              <Users size={13} className="text-[#829084]" />
              Number of People
            </label>
            <input
              type="number"
              min={1}
              max={12}
              value={people}
              onChange={(e) =>
                setPeople(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
              }
              className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-[13px] font-medium text-[#193F2D] outline-none transition-colors focus:border-[#245B3C] focus:bg-white tabular-nums"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#193F2D]">
              Preferred Cuisine
            </label>
            <select
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-[13px] font-medium text-[#193F2D] outline-none transition-colors focus:border-[#245B3C] focus:bg-white"
            >
              {CUISINE_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#193F2D]">
              Dietary Preference
            </label>
            <select
              value={diet}
              onChange={(e) => setDiet(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-[13px] font-medium text-[#193F2D] outline-none transition-colors focus:border-[#245B3C] focus:bg-white"
            >
              {DIET_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#193F2D]">
              Exclude Ingredients
            </label>
            <input
              type="text"
              value={excludedInput}
              onChange={(e) => setExcludedInput(e.target.value)}
              placeholder="e.g. peanuts, shellfish"
              className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-[13px] text-[#193F2D] outline-none transition-colors placeholder:text-[#829084] focus:border-[#245B3C] focus:bg-white"
            />
          </div>
        </div>

        {/* Meal Slot Toggles */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#829084]">
            Included meals:
          </span>
          {MEAL_SLOTS.map((slot) => {
            const active = selectedMeals.includes(slot);
            return (
              <button
                key={slot}
                type="button"
                onClick={() => toggleMealSlot(slot)}
                className={`cursor-pointer rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#193F2D] bg-[#193F2D] text-white'
                    : 'border-[#E5EBE2] bg-[#F5F8F2]/70 text-[#526056] hover:border-[#C9DEC0] hover:text-[#193F2D]'
                }`}
              >
                {slot}
              </button>
            );
          })}
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-[#245B3C] tabular-nums">
            <CalendarDays size={13} />
            {plannedEntries.length} meals planned
          </span>
        </div>

        {planError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#F3D1CE] bg-[#FDF2F2] px-4 py-3 text-xs font-medium text-[#B42318]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{planError}</span>
          </div>
        )}

        {planNotice && (
          <p className="mt-4 rounded-xl border border-[#D3E3CB] bg-[#F5F8F2] px-4 py-2.5 text-xs font-medium text-[#245B3C]">
            {planNotice}
          </p>
        )}

        {legacyNotice && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#EEDBB0] bg-[#FCF7E8] px-4 py-2.5 text-xs font-medium text-[#8A5A12]">
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span>{legacyNotice}</span>
          </div>
        )}
      </div>

      {/* Persistent Saved Meal Plans */}
      <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E5EBE2] pb-5 sm:flex-row sm:items-end">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#193F2D]">
                Plan Name
              </label>
              <input
                type="text"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder="e.g. Healthy Week"
                className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-[13px] font-medium text-[#193F2D] outline-none transition-colors focus:border-[#245B3C] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#193F2D]">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-[13px] font-medium text-[#193F2D] outline-none transition-colors focus:border-[#245B3C] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activePlanId && (
              <button
                type="button"
                onClick={handleStartNewPlan}
                className="h-10 cursor-pointer rounded-xl border border-[#E5EBE2] bg-white px-4 text-xs font-semibold text-[#193F2D] transition-colors hover:bg-[#F5F8F2]"
              >
                New Plan
              </button>
            )}
            <button
              type="button"
              disabled={savingPlan || plannedEntries.length === 0}
              onClick={handleSavePlan}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-[#245B3C] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#193F2D] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={14} />
              {savingPlan
                ? 'Saving...'
                : activePlanId
                  ? 'Update Saved Plan'
                  : 'Save Meal Plan'}
            </button>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#829084]">
              Saved Meal Plans ({savedPlans.length})
            </h3>
          </div>

          {savedLoading ? (
            <div className="flex justify-center py-6">
              <GlobalLoader variant="inline" message="Loading saved plans..." />
            </div>
          ) : savedError ? (
            <p className="mt-3 text-xs font-medium text-red-600">{savedError}</p>
          ) : savedPlans.length === 0 ? (
            <p className="mt-3 text-xs text-[#829084]">
              No saved plans yet. Generate or add meals above, then click Save
              Meal Plan.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {savedPlans.map((sp) => {
                const mealCount = Object.keys(sp.meals || {}).length;
                const isActive = activePlanId === sp.id;
                const busy = busyPlanId === sp.id;
                return (
                  <article
                    key={sp.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                      isActive
                        ? 'border-[#245B3C]/50 bg-[#F5F8F2]'
                        : 'border-[#E5EBE2] bg-white hover:border-[#C9DEC0]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="truncate text-[13px] font-bold text-[#193F2D]">
                          {sp.name}
                        </h4>
                        {isActive && (
                          <span className="shrink-0 rounded-full bg-[#EEF5E9] px-2 py-0.5 text-[10px] font-semibold text-[#245B3C]">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-[#829084] tabular-nums">
                        {formatDateRange(
                          sp.start_date,
                          detectLegacyPlan(sp.meals || {}) ? 7 : 3,
                        )}{' '}
                        · {mealCount} meals · {sp.people_count} people
                      </p>
                    </div>
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleOpenSavedPlan(sp.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#193F2D] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
                      >
                        <FolderOpen size={11} />
                        Open
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleOpenSavedPlan(sp.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#E5EBE2] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#193F2D] transition-colors hover:bg-[#F5F8F2] disabled:opacity-50"
                      >
                        <Pencil size={11} />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleDeleteSavedPlan(sp.id, sp.name)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#F3D1CE] bg-[#FDF2F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#B42318] transition-colors hover:bg-[#FCE4E4] disabled:opacity-50"
                      >
                        <Trash2 size={11} />
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* One-Day-at-a-Time 3-Day Planner */}
      {generatingPlan ? (
        <div className="flex justify-center rounded-2xl border border-[#E5EBE2] bg-white py-20">
          <GlobalLoader
            variant="inline"
            message="Generating your 3-day meal plan from Tiny Plates..."
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E5EBE2] bg-white p-5 shadow-[0_1px_2px_rgba(25,63,45,0.04)] sm:p-6">
          {/* Compact 3-Day Overview Switcher */}
          <div className="mb-5 grid grid-cols-3 gap-2.5">
            {DAYS.map((day, idx) => {
              const isSelected = idx === activeDayIndex;
              const filledCount = MEAL_SLOTS.filter((m) =>
                Boolean(plan[resolveSlotKey(plan, idx, m)]),
              ).length;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setActiveDayIndex(idx)}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isSelected
                      ? 'border-[#193F2D] bg-[#193F2D] text-white'
                      : 'border-[#E5EBE2] bg-[#F5F8F2]/60 text-[#193F2D] hover:border-[#C9DEC0] hover:bg-white'
                  }`}
                >
                  <div>
                    <span className="block text-xs font-bold tracking-tight">
                      {day}
                    </span>
                    <span
                      className={`mt-0.5 block text-[11px] ${
                        isSelected ? 'text-[#A9D58D]' : 'text-[#829084]'
                      }`}
                    >
                      {formatDateForDayOffset(startDate, idx)}
                    </span>
                  </div>
                  <span
                    className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums sm:mt-0 ${
                      isSelected
                        ? 'bg-white/15 text-white'
                        : 'bg-white text-[#245B3C] border border-[#E5EBE2]'
                    }`}
                  >
                    {filledCount}/{selectedMeals.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Day Navigation Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#E5EBE2] py-4">
            <button
              type="button"
              disabled={activeDayIndex === 0}
              onClick={() => setActiveDayIndex((i) => Math.max(0, i - 1))}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5EBE2] bg-white px-3.5 py-2 text-xs font-semibold text-[#193F2D] transition-colors hover:border-[#245B3C]/40 hover:bg-[#F5F8F2] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={14} />
              Previous
            </button>

            <div className="text-center">
              <p className="text-sm font-bold tracking-tight text-[#193F2D]">
                Day {activeDayIndex + 1} of {DAYS.length}
              </p>
              <p className="mt-0.5 text-xs text-[#829084]">
                {formatDateForDayOffset(startDate, activeDayIndex)}
              </p>
              {/* Subtle 3-Step Progress Indicator */}
              <div
                className="mx-auto mt-2 flex w-28 items-center gap-1.5"
                aria-hidden="true"
              >
                {DAYS.map((day, idx) => (
                  <span
                    key={day}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      idx <= activeDayIndex ? 'bg-[#245B3C]' : 'bg-[#E5EBE2]'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={activeDayIndex >= DAYS.length - 1}
              onClick={() =>
                setActiveDayIndex((i) => Math.min(DAYS.length - 1, i + 1))
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5EBE2] bg-white px-3.5 py-2 text-xs font-semibold text-[#193F2D] transition-colors hover:border-[#245B3C]/40 hover:bg-[#F5F8F2] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Active Day Meal Cards (Only 1 Day Visible) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeDayIndex}
              initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
              className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3"
            >
              {MEAL_SLOTS.map((meal) => {
                const slotStorageKey = resolveSlotKey(
                  plan,
                  activeDayIndex,
                  meal,
                );
                const assigned = plan[slotStorageKey];
                if (!selectedMeals.includes(meal) && !assigned) return null;

                return (
                  <article
                    key={meal}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E5EBE2] bg-[#F5F8F2]/40 transition-colors hover:border-[#C9DEC0]"
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-[#E5EBE2] bg-white px-4 py-3">
                        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#245B3C]">
                          {meal}
                        </span>
                        {assigned && (
                          <button
                            type="button"
                            onClick={() => removeRecipe(activeDayIndex, meal)}
                            aria-label={`Remove ${activeDayLabel} ${meal}`}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#829084] transition-colors hover:bg-[#FDF2F2] hover:text-[#B42318]"
                          >
                            <Trash2 size={12} />
                            Remove
                          </button>
                        )}
                      </div>

                      {assigned ? (
                        <div>
                          <div className="aspect-[16/10] w-full overflow-hidden bg-[#F5F8F2]">
                            {assigned.image ? (
                              <img
                                src={assigned.image}
                                alt={assigned.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <ChefHat
                                  size={28}
                                  strokeWidth={1.5}
                                  className="text-[#829084]"
                                />
                              </div>
                            )}
                          </div>

                          <div className="p-4">
                            <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-[#193F2D]">
                              {assigned.title}
                            </h3>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#829084]">
                              {assigned.totalTime && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock size={12} className="text-[#245B3C]" />
                                  {assigned.totalTime}
                                </span>
                              )}
                              {assigned.servings && (
                                <span className="inline-flex items-center gap-1">
                                  <Users size={12} className="text-[#245B3C]" />
                                  {assigned.servings} servings
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
                          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5EBE2] bg-white">
                            <ChefHat
                              size={20}
                              strokeWidth={1.6}
                              className="text-[#829084]"
                            />
                          </div>
                          <p className="mt-3 text-sm font-semibold text-[#193F2D]">
                            No {meal.toLowerCase()} selected
                          </p>
                          <p className="mt-1 text-xs text-[#829084]">
                            Add a recipe for {activeDayLabel}.
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setPickerSlot({ day: activeDayLabel, meal })
                            }
                            className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#193F2D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#245B3C]"
                          >
                            <Plus size={13} />
                            Add Recipe
                          </button>
                        </div>
                      )}
                    </div>

                    {assigned && (
                      <div className="grid grid-cols-3 gap-1.5 border-t border-[#E5EBE2] bg-white p-3">
                        <button
                          type="button"
                          onClick={() => setDetailRecipeId(assigned.id)}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#193F2D] px-2 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#245B3C]"
                        >
                          <Eye size={11} />
                          Recipe
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPickerSlot({ day: activeDayLabel, meal })
                          }
                          className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#E5EBE2] bg-white px-2 py-2 text-[11px] font-semibold text-[#245B3C] transition-colors hover:border-[#245B3C]/40 hover:bg-[#F5F8F2]"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailRecipeId(assigned.id)}
                          className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-[#E5EBE2] bg-white px-2 py-2 text-[11px] font-semibold text-[#526056] transition-colors hover:border-[#C9DEC0] hover:text-[#193F2D]"
                        >
                          Ingredients
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* Shopping Summary Section (Two-Part Minimal Layout) */}
      <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E5EBE2] pb-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[#193F2D]">
              3-Day Shopping Summary
            </h2>
            <p className="mt-0.5 text-xs text-[#829084]">
              Aggregates ingredients across all 3 planned days and matches
              against live in-stock FreshMartBD products.
            </p>
          </div>
          <button
            type="button"
            onClick={handleBuildShoppingSummary}
            disabled={summaryLoading || plannedEntries.length === 0}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#245B3C] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#193F2D] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ListChecks size={15} />
            {summaryLoading ? 'Calculating...' : 'Calculate Shopping Summary'}
          </button>
        </div>

        {summaryLoading ? (
          <div className="flex justify-center py-12">
            <GlobalLoader
              variant="inline"
              message="Combining ingredients & matching store products..."
            />
          </div>
        ) : summaryError ? (
          <p className="py-8 text-center text-sm font-medium text-red-600">
            {summaryError}
          </p>
        ) : summaryItems.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-[#829084]">
            Click <strong className="text-[#193F2D]">Calculate Shopping Summary</strong> once you have
            recipes across your 3-day plan.
          </p>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#829084]">
                  Unique Ingredients
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#193F2D] tabular-nums">
                  {summaryItems.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#D3E3CB] bg-[#EEF5E9]/70 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#245B3C]">
                  Matched Products
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#245B3C] tabular-nums">
                  {matchedProducts.length}
                </p>
              </div>
              <div className="rounded-xl border border-[#EEDBB0] bg-[#FCF7E8]/80 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8A5A12]">
                  Unavailable
                </p>
                <p className="mt-1.5 text-2xl font-bold text-[#8A5A12] tabular-nums">
                  {unavailableIngredients.length}
                </p>
              </div>
              <div className="rounded-xl bg-[#193F2D] p-4 text-white">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#A9D58D]">
                  Estimated Total
                </p>
                <p className="mt-1.5 text-2xl font-bold tabular-nums">
                  {formatPrice(estimatedTotal)}
                </p>
              </div>
            </div>

            {/* Bulk Actions */}
            <div className="flex flex-wrap gap-2.5">
              {matchedProducts.length > 0 && (
                <button
                  type="button"
                  disabled={addingAll}
                  onClick={handleAddAllMatched}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#193F2D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-60"
                >
                  <ShoppingCart size={14} />
                  {addingAll
                    ? 'Adding Products...'
                    : `Add All Available (${matchedProducts.length}) to Cart`}
                </button>
              )}

              <button
                type="button"
                onClick={openTransferModal}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E5EBE2] bg-white px-4 py-2.5 text-xs font-semibold text-[#193F2D] transition-colors hover:bg-[#F5F8F2]"
              >
                <ListChecks size={14} />
                Send to My Shopping Lists
              </button>
            </div>

            {/* Two-Part Layout: Requirements vs Matched FreshMart Products */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Part 1: Ingredients & Requirements */}
              <div className="rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/50 p-4 lg:col-span-5">
                <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#193F2D]">
                  1. Ingredients & Requirements ({summaryItems.length})
                </h3>
                <p className="mt-0.5 text-[11px] text-[#829084]">
                  Combined across all 3 planned days for {people} people.
                </p>

                {unavailableIngredients.length > 0 ? (
                  <div className="mt-3">
                    <p className="mb-2 text-[11px] font-semibold text-[#8A5A12]">
                      Not matched in store ({unavailableIngredients.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {unavailableIngredients.map((item, idx) => (
                        <span
                          key={`${item.name}-${idx}`}
                          className="rounded-lg border border-[#EEDBB0] bg-[#FCF7E8] px-2.5 py-1 text-[11px] font-medium text-[#8A5A12]"
                        >
                          {item.display}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-xs font-medium text-[#245B3C]">
                    Every ingredient matched an in-stock FreshMartBD product.
                  </p>
                )}
              </div>

              {/* Part 2: Matching FreshMartBD Products */}
              <div className="lg:col-span-7">
                <h3 className="mb-3 text-xs font-bold uppercase tracking-[0.08em] text-[#245B3C]">
                  2. Matching FreshMartBD Products ({matchedProducts.length})
                </h3>
                {matchedProducts.length === 0 ? (
                  <div className="rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/40 p-6 text-center text-xs text-[#829084]">
                    No in-stock store products matched these ingredients.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {matchedProducts.map(({ product, matchedNames }) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E5EBE2] bg-white p-3 transition-colors hover:border-[#C9DEC0]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="h-11 w-11 shrink-0 rounded-lg border border-[#E5EBE2] bg-[#F5F8F2] object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E5EBE2] bg-[#F5F8F2]">
                              <ShoppingBag size={16} className="text-[#829084]" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-[#193F2D]">
                              {product.name}
                            </p>
                            <p className="text-[11px] font-semibold text-[#245B3C] tabular-nums">
                              {formatPrice(product.price)} · {product.stock} in
                              stock
                            </p>
                            <p className="truncate text-[10px] text-[#829084]">
                              For: {matchedNames.slice(0, 2).join(', ')}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={addingProductId === product.id || addingAll}
                          onClick={() => handleAddSingleProduct(product)}
                          className="shrink-0 cursor-pointer rounded-lg bg-[#193F2D] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
                        >
                          {addingProductId === product.id ? '...' : 'Add'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recipe Picker Modal (Replace / Add individual meal) */}
      {pickerSlot && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center p-4">
          <div
            onClick={() => setPickerSlot(null)}
            className="fixed inset-0 bg-[#193F2D]/35 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search and assign recipe"
            className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5EBE2] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#245B3C]">
                  Assign Recipe
                </p>
                <h3 className="text-lg font-bold text-[#193F2D]">
                  {pickerSlot.day} — {pickerSlot.meal}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                aria-label="Close recipe picker"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5EBE2] text-[#193F2D] hover:bg-[#F5F8F2]"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSearch} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#829084]"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search recipes (e.g. chicken pasta, salad)..."
                  className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 pl-10 pr-4 text-[13px] text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="cursor-pointer rounded-xl bg-[#193F2D] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-60"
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
                      className="flex flex-col justify-between rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/50 p-3"
                    >
                      <div className="flex items-start gap-3">
                        {recipe.image ? (
                          <img
                            src={recipe.image}
                            alt={recipe.title}
                            className="h-14 w-14 shrink-0 rounded-lg border border-[#E5EBE2] object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#E5EBE2] bg-white">
                            <ChefHat size={18} className="text-[#829084]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="line-clamp-2 text-[13px] font-semibold text-[#193F2D]">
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
                          className="flex-1 cursor-pointer rounded-lg bg-[#193F2D] py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#245B3C]"
                        >
                          Assign
                        </button>
                        <button
                          type="button"
                          onClick={() => setDetailRecipeId(recipe.id)}
                          className="cursor-pointer rounded-lg border border-[#E5EBE2] bg-white px-3 py-1.5 text-xs font-semibold text-[#193F2D] hover:bg-[#F5F8F2]"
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

      {/* Send to My Shopping Lists Modal */}
      {transferOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div
            onClick={() => !transferSubmitting && setTransferOpen(false)}
            className="fixed inset-0 bg-[#193F2D]/35 backdrop-blur-[2px]"
          />
          <form
            onSubmit={handleConfirmTransfer}
            role="dialog"
            aria-modal="true"
            aria-label="Send ingredients to shopping list"
            className="relative z-10 w-full max-w-md rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5EBE2] pb-3.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#245B3C]">
                  Save to PostgreSQL
                </p>
                <h3 className="text-lg font-bold text-[#193F2D]">
                  Send to My Shopping Lists
                </h3>
              </div>
              <button
                type="button"
                disabled={transferSubmitting}
                onClick={() => setTransferOpen(false)}
                aria-label="Close modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5EBE2] text-[#193F2D] hover:bg-[#F5F8F2]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <p className="text-xs text-[#829084]">
                Transfers <strong className="text-[#193F2D]">{summaryItems.length}</strong> unique
                ingredient(s) across your 3-day plan. Matching FreshMartBD products
                are linked automatically and duplicates are skipped.
              </p>

              {transferLoadingLists ? (
                <div className="py-4">
                  <GlobalLoader variant="inline" message="Loading your lists..." />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3.5 py-2.5 text-sm font-medium text-[#193F2D]">
                    <input
                      type="radio"
                      name="transferTarget"
                      checked={transferTarget === 'new'}
                      onChange={() => setTransferTarget('new')}
                      className="accent-[#245B3C]"
                    />
                    Create a new shopping list
                  </label>

                  {transferTarget === 'new' && (
                    <input
                      type="text"
                      required
                      value={transferNewName}
                      onChange={(e) => setTransferNewName(e.target.value)}
                      placeholder="List name..."
                      className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-white px-3.5 text-[13px] text-[#193F2D] outline-none focus:border-[#245B3C]"
                    />
                  )}

                  {transferLists.length > 0 && (
                    <div className="pt-1">
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#829084]">
                        Or add to an existing list
                      </p>
                      <div className="max-h-40 space-y-1.5 overflow-y-auto">
                        {transferLists.map((list) => (
                          <label
                            key={list.id}
                            className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5EBE2] px-3.5 py-2 text-[13px] font-medium text-[#193F2D] hover:bg-[#F5F8F2]"
                          >
                            <input
                              type="radio"
                              name="transferTarget"
                              checked={transferTarget === list.id}
                              onChange={() => setTransferTarget(list.id)}
                              className="accent-[#245B3C]"
                            />
                            <span className="truncate">{list.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2 border-t border-[#E5EBE2] pt-4">
              <button
                type="button"
                disabled={transferSubmitting}
                onClick={() => setTransferOpen(false)}
                className="cursor-pointer rounded-xl border border-[#E5EBE2] px-4 py-2 text-xs font-semibold text-[#193F2D] hover:bg-[#F5F8F2]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={transferSubmitting || transferLoadingLists}
                className="cursor-pointer rounded-xl bg-[#193F2D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
              >
                {transferSubmitting ? 'Saving...' : 'Save Ingredients'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
