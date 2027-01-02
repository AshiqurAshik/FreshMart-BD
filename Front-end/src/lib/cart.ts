export type CartItem = {
  id: string;
  productId?: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  quantity: number;
  image: string;
};

const CART_KEY = 'freshmart_cart';
const CART_EVENT = 'freshmart-cart-updated';

export function getCartItems(): CartItem[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(CART_KEY);
    if (!stored) return [];

    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is CartItem =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.price === 'number' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0,
    );
  } catch {
    return [];
  }
}

export function saveCartItems(items: CartItem[]): void {
  if (typeof window === 'undefined') return;

  localStorage.setItem(CART_KEY, JSON.stringify(items));

  window.dispatchEvent(new Event(CART_EVENT));
}

export function addToCart(product: Omit<CartItem, 'quantity'>): CartItem[] {
  const items = getCartItems();

  const existing = items.find((item) => item.id === product.id);

  const updated = existing
    ? items.map((item) =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      )
    : [...items, { ...product, quantity: 1 }];

  saveCartItems(updated);

  return updated;
}

export function updateCartQuantity(id: string, quantity: number): CartItem[] {
  const updated = getCartItems()
    .map((item) => (item.id === id ? { ...item, quantity } : item))
    .filter((item) => item.quantity > 0);

  saveCartItems(updated);

  return updated;
}

export function removeFromCart(id: string): CartItem[] {
  const updated = getCartItems().filter((item) => item.id !== id);

  saveCartItems(updated);

  return updated;
}

export function replaceCartItems(items: CartItem[]): void {
  saveCartItems(items);
}

export function getCartCount(): number {
  return getCartItems().reduce((total, item) => total + item.quantity, 0);
}

export function clearCart(): void {
  saveCartItems([]);
}

export function subscribeToCartUpdates(callback: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  window.addEventListener(CART_EVENT, callback);

  return () => {
    window.removeEventListener(CART_EVENT, callback);
  };
}

export type CartSyncFailure = {
  item: CartItem;
  status: number;
  message: string;
};

export type CartSyncResult = {
  syncedCount: number;
  failedItems: CartSyncFailure[];
  unauthorized: boolean;
  skipped: boolean;
};

let activeSyncPromise: Promise<CartSyncResult> | null = null;

function aggregateGuestItems(items: CartItem[]): CartItem[] {
  const byProductId = new Map<string, CartItem>();

  for (const item of items) {
    const qty = Math.floor(Number(item.quantity));
    if (!item.id || !Number.isFinite(qty) || qty < 1) continue;

    const existing = byProductId.get(item.id);
    if (existing) {
      byProductId.set(item.id, {
        ...existing,
        quantity: existing.quantity + qty,
      });
    } else {
      byProductId.set(item.id, { ...item, quantity: qty });
    }
  }

  return Array.from(byProductId.values());
}

/**
 * Merges guest localStorage cart items into the authenticated user's PostgreSQL cart.
 * - Uses an in-flight singleton promise to prevent duplicate sync requests.
 * - Only removes items from localStorage after the server confirms they were added.
 * - Preserves all unsynced items on auth, network, or validation failures.
 */
export function syncGuestCartToServer(): Promise<CartSyncResult> {
  if (typeof window === 'undefined') {
    return Promise.resolve({
      syncedCount: 0,
      failedItems: [],
      unauthorized: false,
      skipped: true,
    });
  }

  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async (): Promise<CartSyncResult> => {
    const guestItems = aggregateGuestItems(getCartItems());

    if (guestItems.length === 0) {
      return {
        syncedCount: 0,
        failedItems: [],
        unauthorized: false,
        skipped: true,
      };
    }

    let syncedCount = 0;
    const failedItems: CartSyncFailure[] = [];
    const remaining: CartItem[] = [];
    let unauthorized = false;

    for (let index = 0; index < guestItems.length; index += 1) {
      const item = guestItems[index];

      try {
        const response = await fetch('/api/carts', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            product_id: item.id,
            quantity: item.quantity,
          }),
        });

        if (response.ok) {
          syncedCount += 1;
          continue;
        }

        const data = await response.json().catch(() => null);
        const message = Array.isArray(data?.message)
          ? data.message.join(' ')
          : typeof data?.message === 'string' && data.message.trim()
            ? data.message
            : 'Unable to sync item to your cart.';

        if (response.status === 401 || response.status === 403) {
          unauthorized = true;
          remaining.push(...guestItems.slice(index));
          break;
        }

        if (response.status >= 500) {
          failedItems.push({ item, status: response.status, message });
          remaining.push(...guestItems.slice(index));
          break;
        }

        // Preserve item on validation/stock errors while syncing remaining valid items.
        failedItems.push({ item, status: response.status, message });
        remaining.push(item);
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : 'Network error while syncing cart.';
        failedItems.push({ item, status: 0, message });
        remaining.push(...guestItems.slice(index));
        break;
      }
    }

    if (syncedCount > 0) {
      saveCartItems(remaining);
    }

    return { syncedCount, failedItems, unauthorized, skipped: false };
  })().finally(() => {
    activeSyncPromise = null;
  });

  return activeSyncPromise;
}
