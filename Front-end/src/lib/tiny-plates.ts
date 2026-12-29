/* Reusable typed helper for FreshMart BD's Tiny Plates backend proxy routes. */

export type RecipeIngredient = {
  name?: string;
  display?: string;
  raw?: string;
  amount?: number | string;
  quantity?: number | string | { value?: number; unit?: string };
  unit?: string;
};

export type RecipeSummary = {
  id: string;
  title: string;
  description?: string;
  image?: string;
  totalTime?: string;
  prepTime?: string;
  cookTime?: string;
  servings?: number | string;
  missingIngredients?: string[];
  matchedIngredients?: string[];
  raw: Record<string, unknown>;
};

export type RecipeDetail = RecipeSummary & {
  ingredients: string[];
  instructions: string[];
  author?: string;
};

export type GeneratedShoppingItem = {
  name: string;
  display: string;
  category?: string;
  quantityText?: string;
  recipeIds?: string[];
};

export type SubstitutionResult = {
  ingredient: string;
  options: Array<{ name: string; note?: string }>;
};

export type StoreProduct = {
  id: string;
  name: string;
  brand?: string | null;
  image_url?: string | null;
  price: number | string;
  stock: number;
  unit: string;
  category?: { id: string; name: string } | null;
};

function readString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return undefined;
}

function formatTimeMinutes(value: unknown): string | undefined {
  if (typeof value === 'number' && value > 0) return `${value} min`;
  if (typeof value === 'string' && value.trim()) return value.trim();
  return undefined;
}

function normalizeRecipeSummary(input: unknown): RecipeSummary | null {
  if (!input || typeof input !== 'object') return null;
  const r = input as Record<string, unknown>;
  const id = readString(r.id) || readString(r._id);
  const title = readString(r.title) || readString(r.name);
  if (!id || !title) return null;

  const images = Array.isArray(r.images) ? r.images : [];
  const firstImage =
    images.find((i): i is string => typeof i === 'string' && Boolean(i)) ||
    readString(r.image) ||
    readString(r.imageUrl) ||
    readString(r.image_url) ||
    readString(r.thumbnail);

  const times =
    r.times && typeof r.times === 'object'
      ? (r.times as Record<string, unknown>)
      : {};

  const missingRaw = Array.isArray(r.missingIngredients)
    ? r.missingIngredients
    : Array.isArray(r.missing_ingredients)
      ? r.missing_ingredients
      : [];

  const matchedRaw = Array.isArray(r.matchedIngredients)
    ? r.matchedIngredients
    : Array.isArray(r.matched_ingredients)
      ? r.matched_ingredients
      : [];

  return {
    id,
    title,
    description: readString(r.description),
    image: firstImage,
    totalTime:
      formatTimeMinutes(times.total) ||
      formatTimeMinutes(r.totalTime) ||
      formatTimeMinutes(r.total_time),
    prepTime:
      formatTimeMinutes(times.prep) || formatTimeMinutes(r.prepTime),
    cookTime:
      formatTimeMinutes(times.cook) || formatTimeMinutes(r.cookTime),
    servings:
      typeof r.servings === 'number' || typeof r.servings === 'string'
        ? r.servings
        : undefined,
    missingIngredients: missingRaw
      .map((item) =>
        typeof item === 'string'
          ? item
          : item && typeof item === 'object'
            ? readString((item as Record<string, unknown>).name) ||
              readString((item as Record<string, unknown>).display)
            : undefined,
      )
      .filter((s): s is string => Boolean(s)),
    matchedIngredients: matchedRaw
      .map((item) =>
        typeof item === 'string'
          ? item
          : item && typeof item === 'object'
            ? readString((item as Record<string, unknown>).name) ||
              readString((item as Record<string, unknown>).display)
            : undefined,
      )
      .filter((s): s is string => Boolean(s)),
    raw: r,
  };
}

function extractList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [];
  const obj = data as Record<string, unknown>;
  if (Array.isArray(obj.recipes)) return obj.recipes;
  if (Array.isArray(obj.results)) return obj.results;
  if (Array.isArray(obj.data)) return obj.data;
  return [];
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const obj = data as Record<string, unknown>;
  if (typeof obj.message === 'string') return obj.message;
  if (Array.isArray(obj.message)) return obj.message.join(' ');
  if (
    obj.error &&
    typeof obj.error === 'object' &&
    typeof (obj.error as Record<string, unknown>).message === 'string'
  ) {
    return String((obj.error as Record<string, unknown>).message);
  }
  return fallback;
}

export async function searchRecipes(
  query: string,
  limit = 12,
  options?: { cuisine?: string; diet?: string },
): Promise<RecipeSummary[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({
    query: trimmed,
    limit: String(limit),
  });
  if (options?.cuisine?.trim()) params.set('cuisine', options.cuisine.trim());
  if (options?.diet?.trim()) params.set('diet', options.diet.trim());

  const response = await fetch(`/api/tiny-plates/search?${params}`, {
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(extractErrorMessage(data, 'Unable to search recipes.'));
  }

  return extractList(data)
    .map(normalizeRecipeSummary)
    .filter((item): item is RecipeSummary => item !== null);
}

export async function getPopularRecipes(
  limit = 8,
  options?: { cuisine?: string; diet?: string },
): Promise<RecipeSummary[]> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (options?.cuisine?.trim()) params.set('cuisine', options.cuisine.trim());
  if (options?.diet?.trim()) params.set('diet', options.diet.trim());

  const response = await fetch(`/api/tiny-plates/popular?${params}`, {
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, 'Unable to load popular recipes.'),
    );
  }

  return extractList(data)
    .map(normalizeRecipeSummary)
    .filter((item): item is RecipeSummary => item !== null);
}

export async function findRecipesByPantry(
  ingredients: string[],
  limit = 12,
  options?: { diet?: string; max_time?: string; exclude?: string },
): Promise<RecipeSummary[]> {
  const cleaned = ingredients.map((i) => i.trim()).filter(Boolean);
  if (cleaned.length === 0) return [];

  const params = new URLSearchParams({
    ingredients: cleaned.join(','),
    limit: String(limit),
  });
  if (options?.diet?.trim()) params.set('diet', options.diet.trim());
  if (options?.max_time?.trim()) params.set('max_time', options.max_time.trim());
  if (options?.exclude?.trim()) params.set('exclude', options.exclude.trim());

  const response = await fetch(`/api/tiny-plates/pantry?${params}`, {
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, 'Unable to search recipes by ingredients.'),
    );
  }

  return extractList(data)
    .map(normalizeRecipeSummary)
    .filter((item): item is RecipeSummary => item !== null);
}

export async function getRecipeDetail(id: string): Promise<RecipeDetail> {
  const trimmed = id.trim();
  if (!trimmed) throw new Error('Recipe ID is required.');

  const response = await fetch(
    `/api/tiny-plates/recipes/${encodeURIComponent(trimmed)}`,
    { cache: 'no-store' },
  );
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, 'Unable to load recipe details.'),
    );
  }

  const rawRecipe =
    data && typeof data === 'object' && 'recipe' in data
      ? (data as { recipe: unknown }).recipe
      : data;

  const summary = normalizeRecipeSummary(rawRecipe);
  if (!summary) {
    throw new Error('Invalid recipe data returned from server.');
  }

  const r = summary.raw;
  const rawIngredients = Array.isArray(r.ingredients) ? r.ingredients : [];
  const ingredients = rawIngredients
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>;
        return (
          readString(o.display) ||
          readString(o.raw) ||
          readString(o.original) ||
          readString(o.name) ||
          ''
        );
      }
      return '';
    })
    .filter(Boolean);

  const rawSteps = Array.isArray(r.instructions)
    ? r.instructions
    : Array.isArray(r.steps)
      ? r.steps
      : [];
  const instructions = rawSteps
    .map((step) => {
      if (typeof step === 'string') return step.trim();
      if (step && typeof step === 'object') {
        const o = step as Record<string, unknown>;
        return readString(o.text) || readString(o.step) || '';
      }
      return '';
    })
    .filter(Boolean);

  const authorObj =
    r.author && typeof r.author === 'object'
      ? (r.author as Record<string, unknown>)
      : null;

  return {
    ...summary,
    ingredients,
    instructions,
    author: authorObj ? readString(authorObj.name) : readString(r.author),
  };
}

export async function generateShoppingList(
  recipes: string[],
): Promise<GeneratedShoppingItem[]> {
  const cleaned = recipes.map((r) => r.trim()).filter(Boolean);
  if (cleaned.length === 0) return [];

  const params = new URLSearchParams({ recipes: cleaned.join(',') });
  const response = await fetch(`/api/tiny-plates/shopping-list?${params}`, {
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, 'Unable to generate shopping list.'),
    );
  }

  const rawItems =
    data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];

  return rawItems
    .map((entry): GeneratedShoppingItem | null => {
      if (!entry || typeof entry !== 'object') return null;
      const o = entry as Record<string, unknown>;
      const name = readString(o.name) || readString(o.display);
      if (!name) return null;
      const qtyObj =
        o.quantity && typeof o.quantity === 'object'
          ? (o.quantity as Record<string, unknown>)
          : null;
      const quantityText = qtyObj
        ? [qtyObj.value, qtyObj.unit].filter(Boolean).join(' ')
        : readString(o.quantity);

      return {
        name,
        display: readString(o.display) || name,
        category: readString(o.category),
        quantityText: quantityText || undefined,
        recipeIds: Array.isArray(o.recipeIds)
          ? o.recipeIds.filter((x): x is string => typeof x === 'string')
          : undefined,
      };
    })
    .filter((i): i is GeneratedShoppingItem => i !== null);
}

export async function getIngredientSubstitutions(
  ingredients: string[],
): Promise<SubstitutionResult[]> {
  const cleaned = ingredients.map((i) => i.trim()).filter(Boolean);
  if (cleaned.length === 0) return [];

  const params = new URLSearchParams({ ingredients: cleaned.join(',') });
  const response = await fetch(`/api/tiny-plates/substitutions?${params}`, {
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, 'Unable to find substitutions.'),
    );
  }

  const rawSubs =
    data && typeof data === 'object'
      ? (data as Record<string, unknown>).substitutions
      : null;

  if (!rawSubs) return [];

  if (Array.isArray(rawSubs)) {
    return rawSubs
      .map((entry): SubstitutionResult | null => {
        if (!entry || typeof entry !== 'object') return null;
        const o = entry as Record<string, unknown>;
        const ingredient =
          readString(o.ingredient) || readString(o.name) || 'Ingredient';
        const rawOptions = Array.isArray(o.substitutes)
          ? o.substitutes
          : Array.isArray(o.options)
            ? o.options
            : [];
        const options = rawOptions
          .map((opt) => {
            if (typeof opt === 'string') return { name: opt };
            if (opt && typeof opt === 'object') {
              const oo = opt as Record<string, unknown>;
              const name =
                readString(oo.name) ||
                readString(oo.substitute) ||
                readString(oo.replacement);
              if (!name) return null;
              return {
                name,
                note: readString(oo.note) || readString(oo.ratio),
              };
            }
            return null;
          })
          .filter((x): x is { name: string; note?: string } => x !== null);
        return { ingredient, options };
      })
      .filter((x): x is SubstitutionResult => x !== null);
  }

  if (typeof rawSubs === 'object') {
    return Object.entries(rawSubs as Record<string, unknown>).map(
      ([ingredient, val]) => {
        const arr = Array.isArray(val) ? val : [];
        return {
          ingredient,
          options: arr
            .map((opt) => {
              if (typeof opt === 'string') return { name: opt };
              if (opt && typeof opt === 'object') {
                const oo = opt as Record<string, unknown>;
                const name =
                  readString(oo.name) ||
                  readString(oo.substitute) ||
                  readString(oo.replacement);
                if (!name) return null;
                return {
                  name,
                  note: readString(oo.note) || readString(oo.ratio),
                };
              }
              return null;
            })
            .filter((x): x is { name: string; note?: string } => x !== null),
        };
      },
    );
  }

  return [];
}

/** Fetch real FreshMart PostgreSQL products for ingredient matching. */
export async function fetchStoreProducts(): Promise<StoreProduct[]> {
  const response = await fetch('/api/products', { cache: 'no-store' });
  const data = await response.json().catch(() => null);
  if (!response.ok) return [];
  return Array.isArray(data) ? (data as StoreProduct[]) : [];
}

const INGREDIENT_STOP_WORDS = new Set([
  'cup', 'cups', 'tbsp', 'tablespoon', 'tablespoons', 'tsp', 'teaspoon',
  'teaspoons', 'gram', 'grams', 'kg', 'lb', 'lbs', 'oz', 'ml', 'liter',
  'litre', 'pinch', 'clove', 'cloves', 'slice', 'slices', 'piece', 'pieces',
  'fresh', 'large', 'small', 'medium', 'extra', 'virgin', 'organic',
  'chopped', 'sliced', 'diced', 'minced', 'grated', 'crushed', 'peeled',
  'finely', 'roughly', 'ground', 'dried', 'whole', 'raw', 'cooked',
  'optional', 'taste', 'divided', 'room', 'temperature', 'with', 'and',
  'for', 'the', 'into', 'from', 'about',
]);

function singularizeToken(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) {
    return `${token.slice(0, -3)}y`;
  }
  if (token.length > 4 && token.endsWith('es')) {
    return token.slice(0, -2);
  }
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) {
    return token.slice(0, -1);
  }
  return token;
}

/** Extract meaningful, normalized tokens from an ingredient or product label. */
export function normalizeIngredientTokens(raw: string): string[] {
  const cleaned = raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\d+(\.\d+)?\s*(\/\s*\d+)?/g, ' ')
    .replace(/[^a-z\s]/g, ' ');

  return cleaned
    .split(/\s+/)
    .map((t) => singularizeToken(t.trim()))
    .filter((t) => t.length >= 3 && !INGREDIENT_STOP_WORDS.has(t));
}

/**
 * Conservatively determine whether a recipe's required ingredient is already
 * available at home based on the customer's selected pantry ingredients.
 * Uses word-boundary token matching so e.g. "egg" does not match "eggplant".
 */
export function isIngredientAvailableAtHome(
  requiredIngredient: string,
  availableAtHome: string[],
): boolean {
  if (!requiredIngredient.trim() || availableAtHome.length === 0) return false;
  const reqTokens = normalizeIngredientTokens(requiredIngredient);
  if (reqTokens.length === 0) {
    const reqLower = requiredIngredient.toLowerCase().trim();
    return availableAtHome.some((a) => a.toLowerCase().trim() === reqLower);
  }

  const reqSet = new Set(reqTokens);
  for (const owned of availableAtHome) {
    const ownedTokens = normalizeIngredientTokens(owned);
    if (ownedTokens.length === 0) continue;
    // Every meaningful token in the customer's owned item must appear as a full token in the required ingredient
    const allOwnedPresent = ownedTokens.every((t) => reqSet.has(t));
    if (allOwnedPresent) return true;
  }

  return false;
}

/**
 * Conservatively match a recipe ingredient string against real in-stock
 * FreshMart PostgreSQL products using exact/word-boundary token scoring.
 */
export function matchIngredientToProduct(
  ingredient: string,
  products: StoreProduct[],
): StoreProduct | null {
  const reqTokens = normalizeIngredientTokens(ingredient);
  if (reqTokens.length === 0) return null;

  const reqPhrase = reqTokens.join(' ');
  let best: StoreProduct | null = null;
  let bestScore = 0;

  for (const product of products) {
    if (!product || Number(product.stock) <= 0) continue;
    const prodTokens = normalizeIngredientTokens(product.name);
    if (prodTokens.length === 0) continue;

    const prodPhrase = prodTokens.join(' ');
    const prodSet = new Set(prodTokens);
    let matchedCount = 0;
    let score = 0;

    if (prodPhrase === reqPhrase) {
      score += 10;
      matchedCount = reqTokens.length;
    } else {
      for (const token of reqTokens) {
        if (prodSet.has(token)) {
          matchedCount += 1;
          score += 3;
        }
      }
      // Avoid matching a 3-word product when only 1 generic token overlaps unless it's the core 1-word query
      if (matchedCount === 0) continue;
      if (reqTokens.length >= 2 && matchedCount / reqTokens.length < 0.5) {
        continue;
      }
      // Prefer tighter name length matches
      if (prodTokens.length > reqTokens.length + 2 && matchedCount < 2) {
        continue;
      }
      score -= Math.max(0, prodTokens.length - matchedCount) * 0.25;
    }

    if (score > bestScore) {
      bestScore = score;
      best = product;
    }
  }

  return bestScore >= 3 ? best : null;
}

/** Add a matched FreshMart PostgreSQL product to the authenticated customer's cart. */
export async function addMatchedProductToCart(
  productId: string,
  quantity = 1,
): Promise<void> {
  const response = await fetch('/api/carts', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ product_id: productId, quantity }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      extractErrorMessage(data, 'Unable to add product to cart.'),
    );
  }

  window.dispatchEvent(new Event('freshmart-cart-updated'));
}
