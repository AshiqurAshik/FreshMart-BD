'use client';

import { useCallback, useEffect, useState } from 'react';

export type WishlistItem = {
  id: string;
  name: string;
  price: number;
  unit?: string;
  brand?: string | null;
  image_url?: string | null;
  stock?: number;
  category?: string | null;
  addedAt: number;
};

const WISHLIST_KEY = 'freshmart_wishlist';
const WISHLIST_EVENT = 'freshmart-wishlist-updated';

export function getWishlistItems(): WishlistItem[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = localStorage.getItem(WISHLIST_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is WishlistItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as WishlistItem).id === 'string' &&
        typeof (item as WishlistItem).name === 'string',
    );
  } catch {
    return [];
  }
}

function saveWishlistItems(items: WishlistItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(WISHLIST_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function isInWishlist(id: string): boolean {
  return getWishlistItems().some((item) => item.id === id);
}

export function toggleWishlistItem(
  item: Omit<WishlistItem, 'addedAt'>,
): { added: boolean; items: WishlistItem[] } {
  const current = getWishlistItems();
  const exists = current.some((entry) => entry.id === item.id);
  const updated = exists
    ? current.filter((entry) => entry.id !== item.id)
    : [{ ...item, addedAt: Date.now() }, ...current];

  saveWishlistItems(updated);
  return { added: !exists, items: updated };
}

export function removeWishlistItem(id: string): WishlistItem[] {
  const updated = getWishlistItems().filter((item) => item.id !== id);
  saveWishlistItems(updated);
  return updated;
}

export function useWishlist() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setItems(getWishlistItems());
      setReady(true);
    };
    sync();

    window.addEventListener(WISHLIST_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const has = useCallback(
    (id: string) => items.some((entry) => entry.id === id),
    [items],
  );

  const toggle = useCallback((item: Omit<WishlistItem, 'addedAt'>) => {
    return toggleWishlistItem(item);
  }, []);

  const remove = useCallback((id: string) => {
    return removeWishlistItem(id);
  }, []);

  return { items, count: items.length, ready, has, toggle, remove };
}
