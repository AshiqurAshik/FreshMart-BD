export type CartItem = {
  id: string;
  name: string;
  category: string;
  price: number;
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
