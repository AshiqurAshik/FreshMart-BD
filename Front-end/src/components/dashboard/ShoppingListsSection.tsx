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
  ArrowLeft,
  Check,
  ListChecks,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  addMatchedProductToCart,
  type StoreProduct,
} from '@/lib/tiny-plates';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';

export type DbShoppingListItem = {
  id: string;
  shopping_list_id: string;
  product_id: string | null;
  product?: StoreProduct | null;
  item_name: string;
  quantity: number | string;
  unit: string | null;
  is_completed: boolean;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
};

export type DbShoppingList = {
  id: string;
  user_id?: string;
  name: string;
  items: DbShoppingListItem[];
  created_at?: string;
  updated_at?: string;
};

const UNIT_OPTIONS = ['', 'pcs', 'kg', 'g', 'L', 'ml', 'pack', 'dozen', 'cup', 'tbsp'];

function formatPrice(value: number | string) {
  const num = Number(value);
  if (Number.isNaN(num)) return `৳${value}`;
  return `৳${num.toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;
}

function formatDate(dateStr?: string) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-BD', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatQty(value: number | string) {
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)));
}

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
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

export default function ShoppingListsSection({
  storeProducts,
  initialSelectedListId,
  onClearInitialSelectedListId,
}: {
  storeProducts: StoreProduct[];
  initialSelectedListId?: string | null;
  onClearInitialSelectedListId?: () => void;
}) {
  const [lists, setLists] = useState<DbShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedListId, setSelectedListId] = useState<string | null>(
    initialSelectedListId ?? null,
  );

  // Create / rename list state
  const [newListName, setNewListName] = useState('');
  const [creatingList, setCreatingList] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [busyListId, setBusyListId] = useState<string | null>(null);

  // Add item form + autocomplete state
  const [itemInput, setItemInput] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(
    null,
  );
  const [itemQty, setItemQty] = useState('1');
  const [itemUnit, setItemUnit] = useState('pcs');
  const [itemNotes, setItemNotes] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const [addingItem, setAddingItem] = useState(false);
  const comboRef = useRef<HTMLDivElement>(null);

  // Inline item edit state
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState('1');
  const [editUnit, setEditUnit] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  // Cart actions
  const [addingCartProductId, setAddingCartProductId] = useState<string | null>(
    null,
  );
  const [addingAllToCart, setAddingAllToCart] = useState(false);

  const loadLists = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/shopping-lists', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to load shopping lists.');
      }
      const nextLists: DbShoppingList[] = Array.isArray(data) ? data : [];
      setLists(nextLists);

      if (initialSelectedListId) {
        const found = nextLists.find((l) => l.id === initialSelectedListId);
        if (found) setSelectedListId(found.id);
        onClearInitialSelectedListId?.();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load shopping lists.',
      );
    } finally {
      setLoading(false);
    }
  }, [initialSelectedListId, onClearInitialSelectedListId]);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (comboRef.current && !comboRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
        setHighlightIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const activeList = useMemo(
    () => lists.find((l) => l.id === selectedListId) || null,
    [lists, selectedListId],
  );

  // Real PostgreSQL product lookup map
  const productById = useMemo(() => {
    const map = new Map<string, StoreProduct>();
    for (const p of storeProducts) map.set(p.id, p);
    return map;
  }, [storeProducts]);

  // Autocomplete suggestions from real PostgreSQL products
  const suggestions = useMemo(() => {
    const q = itemInput.trim().toLowerCase();
    return storeProducts
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .slice(0, 8);
  }, [itemInput, storeProducts]);

  const handleSelectSuggestion = (product: StoreProduct) => {
    setSelectedProduct(product);
    setItemInput(product.name);
    setItemUnit(product.unit || 'pcs');
    setDropdownOpen(false);
    setHighlightIndex(-1);
  };

  const handleItemKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      if (suggestions.length === 0) return;
      event.preventDefault();
      setDropdownOpen(true);
      setHighlightIndex((p) => (p + 1) % suggestions.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      if (suggestions.length === 0) return;
      event.preventDefault();
      setDropdownOpen(true);
      setHighlightIndex((p) => (p <= 0 ? suggestions.length - 1 : p - 1));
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
        handleSelectSuggestion(chosen);
      }
    }
  };

  const handleCreateList = async (event: FormEvent) => {
    event.preventDefault();
    const name = newListName.trim();
    if (!name || creatingList) return;

    try {
      setCreatingList(true);
      const res = await fetch('/api/shopping-lists', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to create shopping list.');
      }
      setNewListName('');
      await loadLists();
      if (data?.id) setSelectedListId(data.id);
      notify.success(`Created list "${name}".`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to create shopping list.',
      );
    } finally {
      setCreatingList(false);
    }
  };

  const handleCommitRename = async (id: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    try {
      setBusyListId(id);
      const res = await fetch(`/api/shopping-lists/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to rename list.');
      }
      setRenamingId(null);
      await loadLists();
      notify.success('Shopping list renamed.');
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to rename list.',
      );
    } finally {
      setBusyListId(null);
    }
  };

  const handleDeleteList = async (id: string, name: string) => {
    if (busyListId) return;
    if (!window.confirm(`Delete shopping list "${name}" and all its items?`)) {
      return;
    }
    try {
      setBusyListId(id);
      const res = await fetch(`/api/shopping-lists/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || 'Unable to delete shopping list.');
      }
      if (selectedListId === id) setSelectedListId(null);
      await loadLists();
      notify.success('Shopping list deleted.');
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to delete shopping list.',
      );
    } finally {
      setBusyListId(null);
    }
  };

  const handleAddItem = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeList || addingItem) return;
    const trimmedName = itemInput.trim();
    if (!trimmedName) {
      notify.warning('Enter an ingredient or select a product.');
      return;
    }

    const qtyNum = Number(itemQty);
    if (Number.isNaN(qtyNum) || qtyNum <= 0) {
      notify.warning('Enter a valid positive quantity.');
      return;
    }

    // Only link product_id if user chose it or the name matches the selected product exactly
    const linkedProductId =
      selectedProduct &&
      selectedProduct.name.toLowerCase() === trimmedName.toLowerCase()
        ? selectedProduct.id
        : null;

    try {
      setAddingItem(true);
      const res = await fetch(
        `/api/shopping-lists/${encodeURIComponent(activeList.id)}/items`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            item_name: trimmedName,
            product_id: linkedProductId,
            quantity: qtyNum,
            unit: itemUnit.trim() || null,
            notes: itemNotes.trim() || null,
          }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to add item.');
      }

      setItemInput('');
      setSelectedProduct(null);
      setItemQty('1');
      setItemUnit('pcs');
      setItemNotes('');
      setDropdownOpen(false);
      await loadLists();
      notify.success(`Added "${trimmedName}".`);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Unable to add item.');
    } finally {
      setAddingItem(false);
    }
  };

  const handleToggleItem = async (item: DbShoppingListItem) => {
    if (!activeList || busyItemId) return;
    try {
      setBusyItemId(item.id);
      const res = await fetch(
        `/api/shopping-lists/${encodeURIComponent(activeList.id)}/items/${encodeURIComponent(item.id)}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ is_completed: !item.is_completed }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to update item status.');
      }
      await loadLists();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to update item status.',
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const openEditItem = (item: DbShoppingListItem) => {
    setEditingItemId(item.id);
    setEditQty(formatQty(item.quantity));
    setEditUnit(item.unit || '');
    setEditNotes(item.notes || '');
  };

  const handleSaveItemEdit = async (itemId: string) => {
    if (!activeList || busyItemId) return;
    const qtyNum = Number(editQty);
    if (Number.isNaN(qtyNum) || qtyNum <= 0) {
      notify.warning('Quantity must be greater than 0.');
      return;
    }

    try {
      setBusyItemId(itemId);
      const res = await fetch(
        `/api/shopping-lists/${encodeURIComponent(activeList.id)}/items/${encodeURIComponent(itemId)}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            quantity: qtyNum,
            unit: editUnit.trim() || null,
            notes: editNotes.trim() || null,
          }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.message || 'Unable to update item.');
      }
      setEditingItemId(null);
      await loadLists();
      notify.success('Item updated.');
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to update item.',
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    if (!activeList || busyItemId) return;
    try {
      setBusyItemId(itemId);
      const res = await fetch(
        `/api/shopping-lists/${encodeURIComponent(activeList.id)}/items/${encodeURIComponent(itemId)}`,
        {
          method: 'DELETE',
          credentials: 'include',
        },
      );
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || 'Unable to remove item.');
      }
      await loadLists();
      notify.success('Item removed.');
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to remove item.',
      );
    } finally {
      setBusyItemId(null);
    }
  };

  const resolveLinkedProduct = (item: DbShoppingListItem): StoreProduct | null => {
    if (!item.product_id) return null;
    return productById.get(item.product_id) || item.product || null;
  };

  const handleAddSingleToCart = async (product: StoreProduct, qty = 1) => {
    if (addingCartProductId || addingAllToCart) return;
    try {
      setAddingCartProductId(product.id);
      await addMatchedProductToCart(product.id, Math.max(1, Math.round(qty)));
      notify.success(`Added ${product.name} to your cart.`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to add product to cart.',
      );
    } finally {
      setAddingCartProductId(null);
    }
  };

  const availableProductsInActiveList = useMemo(() => {
    if (!activeList) return [];
    const seen = new Set<string>();
    const out: Array<{ product: StoreProduct; qty: number }> = [];
    for (const item of activeList.items) {
      const prod = resolveLinkedProduct(item);
      if (prod && Number(prod.stock) > 0 && !seen.has(prod.id)) {
        seen.add(prod.id);
        out.push({ product: prod, qty: Math.max(1, Math.round(Number(item.quantity) || 1)) });
      }
    }
    return out;
  }, [activeList, productById]);

  const handleAddAllAvailable = async () => {
    if (addingAllToCart || availableProductsInActiveList.length === 0) return;
    try {
      setAddingAllToCart(true);
      let added = 0;
      for (const entry of availableProductsInActiveList) {
        await addMatchedProductToCart(entry.product.id, entry.qty);
        added += 1;
      }
      notify.success(`Added ${added} available product(s) to your cart.`);
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : 'Some products could not be added to cart.',
      );
    } finally {
      setAddingAllToCart(false);
    }
  };

  // ==================== LIST DETAILS VIEW ====================
  if (activeList) {
    const totalCount = activeList.items.length;
    const completedCount = activeList.items.filter((i) => i.is_completed).length;
    const remainingCount = totalCount - completedCount;
    const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return (
      <section className="space-y-6">
        {/* Back & Header */}
        <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
          <button
            type="button"
            onClick={() => setSelectedListId(null)}
            className="mb-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#245B3C] transition-colors hover:text-[#193F2D]"
          >
            <ArrowLeft size={14} />
            All Shopping Lists
          </button>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              {renamingId === activeList.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCommitRename(activeList.id);
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    autoFocus
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    className="h-10 w-full max-w-sm rounded-xl border border-[#245B3C] bg-[#F5F8F2]/60 px-3 text-sm font-bold text-[#193F2D] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busyListId === activeList.id}
                    className="h-10 cursor-pointer rounded-xl bg-[#193F2D] px-4 text-xs font-semibold text-white"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenamingId(null)}
                    className="h-10 cursor-pointer rounded-xl border border-[#E5EBE2] px-3 text-xs font-semibold text-[#829084]"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold tracking-tight text-[#193F2D] sm:text-2xl">
                    {activeList.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(activeList.id);
                      setRenameValue(activeList.name);
                    }}
                    aria-label="Rename shopping list"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5EBE2] text-[#829084] transition-colors hover:bg-[#F5F8F2] hover:text-[#193F2D]"
                  >
                    <Pencil size={13} />
                  </button>
                </div>
              )}
              <p className="mt-1 text-xs text-[#829084]">
                Updated {formatDate(activeList.updated_at || activeList.created_at)}
              </p>
            </div>

            {availableProductsInActiveList.length > 0 && (
              <button
                type="button"
                disabled={addingAllToCart || Boolean(addingCartProductId)}
                onClick={handleAddAllAvailable}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#193F2D] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
              >
                <ShoppingCart size={14} />
                {addingAllToCart
                  ? 'Adding to Cart...'
                  : `Add All Available (${availableProductsInActiveList.length})`}
              </button>
            )}
          </div>

          {/* Progress Summary */}
          <div className="mt-5 rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span className="font-semibold text-[#193F2D]">
                  Total: {totalCount}
                </span>
                <span className="font-semibold text-[#245B3C]">
                  Completed: {completedCount}
                </span>
                <span className="font-medium text-[#829084]">
                  Remaining: {remainingCount}
                </span>
              </div>
              <span className="font-bold text-[#245B3C] tabular-nums">{pct}%</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E5EBE2]">
              <div
                className="h-full rounded-full bg-[#245B3C] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Add Item Form with Real Product Autocomplete */}
        <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
          <h3 className="text-[15px] font-bold text-[#193F2D]">
            Add Ingredient or Product
          </h3>
          <p className="mt-0.5 text-xs text-[#829084]">
            Search FreshMartBD products or enter any custom ingredient.
          </p>

          <form onSubmit={handleAddItem} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_92px_104px]">
              <div ref={comboRef} className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#829084]"
                />
                <input
                  type="text"
                  role="combobox"
                  aria-expanded={dropdownOpen && suggestions.length > 0}
                  aria-autocomplete="list"
                  value={itemInput}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setItemInput(e.target.value);
                    if (
                      selectedProduct &&
                      selectedProduct.name.toLowerCase() !==
                        e.target.value.trim().toLowerCase()
                    ) {
                      setSelectedProduct(null);
                    }
                    setDropdownOpen(true);
                    setHighlightIndex(-1);
                  }}
                  onKeyDown={handleItemKeyDown}
                  placeholder="Search product (e.g. tomato) or custom item..."
                  className="h-10 w-full rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 pl-10 pr-3 text-[13px] text-[#193F2D] outline-none transition-colors focus:border-[#245B3C] focus:bg-white"
                />

                {dropdownOpen &&
                  (suggestions.length > 0 || itemInput.trim().length > 0) && (
                    <ul className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-60 overflow-y-auto rounded-xl border border-[#E5EBE2] bg-white p-1.5 shadow-lg">
                      {suggestions.map((prod, idx) => (
                        <li key={prod.id}>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectSuggestion(prod);
                            }}
                            onMouseEnter={() => setHighlightIndex(idx)}
                            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                              idx === highlightIndex
                                ? 'bg-[#EEF5E9] text-[#193F2D]'
                                : 'text-[#3E5245] hover:bg-[#F5F8F2]'
                            }`}
                          >
                            <span className="truncate font-medium">
                              <HighlightMatch text={prod.name} query={itemInput} />
                            </span>
                            <span className="shrink-0 text-[11px] font-semibold text-[#245B3C] tabular-nums">
                              {formatPrice(prod.price)}
                            </span>
                          </button>
                        </li>
                      ))}
                      {itemInput.trim() &&
                        !suggestions.some(
                          (s) =>
                            s.name.toLowerCase() === itemInput.trim().toLowerCase(),
                        ) && (
                          <li>
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setSelectedProduct(null);
                                setDropdownOpen(false);
                              }}
                              className="flex w-full cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#245B3C] hover:bg-[#EEF5E9]"
                            >
                              <Plus size={12} />
                              Use custom ingredient &ldquo;{itemInput.trim()}&rdquo;
                            </button>
                          </li>
                        )}
                    </ul>
                  )}
              </div>

              <input
                type="number"
                step="any"
                min="0.01"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                aria-label="Quantity"
                placeholder="Qty"
                className="h-10 rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3 text-[13px] text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white tabular-nums"
              />

              <select
                value={itemUnit}
                onChange={(e) => setItemUnit(e.target.value)}
                aria-label="Unit"
                className="h-10 rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-2.5 text-[13px] text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u || 'none'} value={u}>
                    {u || 'Unit'}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="text"
                value={itemNotes}
                onChange={(e) => setItemNotes(e.target.value)}
                placeholder="Optional note (e.g. ripe ones, low sodium)"
                className="h-10 flex-1 rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3.5 text-[13px] text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
              />
              <button
                type="submit"
                disabled={addingItem}
                className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#245B3C] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#193F2D] disabled:opacity-50"
              >
                <Plus size={14} />
                {addingItem ? 'Adding...' : 'Add Item'}
              </button>
            </div>
          </form>
        </div>

        {/* Checklist Items */}
        <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
          <h3 className="mb-4 text-[15px] font-bold text-[#193F2D]">
            Checklist ({totalCount})
          </h3>

          {totalCount === 0 ? (
            <div className="py-12 text-center">
              <ListChecks
                size={28}
                strokeWidth={1.6}
                className="mx-auto mb-2.5 text-[#829084]"
              />
              <p className="text-sm font-semibold text-[#193F2D]">
                This list is empty
              </p>
              <p className="mt-1 text-xs text-[#829084]">
                Add FreshMart products or custom ingredients above.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5EBE2]">
              {activeList.items.map((item) => {
                const product = resolveLinkedProduct(item);
                const isInStock = product && Number(product.stock) > 0;
                const isEditing = editingItemId === item.id;
                const busy = busyItemId === item.id;

                return (
                  <li key={item.id} className="py-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleItem(item)}
                          aria-label={
                            item.is_completed
                              ? `Unmark ${item.item_name}`
                              : `Mark ${item.item_name} completed`
                          }
                          className={`mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md border transition-colors ${
                            item.is_completed
                              ? 'border-[#245B3C] bg-[#245B3C] text-white'
                              : 'border-[#C9DEC0] bg-white hover:border-[#245B3C]'
                          }`}
                        >
                          {item.is_completed && <Check size={12} strokeWidth={3} />}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[13.5px] font-semibold ${
                                item.is_completed
                                  ? 'text-[#829084] line-through'
                                  : 'text-[#193F2D]'
                              }`}
                            >
                              {item.item_name}
                            </span>
                            {product ? (
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                  isInStock
                                    ? 'bg-[#EEF5E9] text-[#245B3C]'
                                    : 'bg-[#FDF2F2] text-[#B42318]'
                                }`}
                              >
                                {isInStock
                                  ? `${formatPrice(product.price)} · ${product.stock} in stock`
                                  : 'Out of stock'}
                              </span>
                            ) : (
                              <span className="rounded-md border border-[#E5EBE2] bg-[#F5F8F2] px-2 py-0.5 text-[10px] font-medium text-[#829084]">
                                Custom item
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 text-xs text-[#829084] tabular-nums">
                            {formatQty(item.quantity)}
                            {item.unit ? ` ${item.unit}` : ''}
                            {item.notes ? ` · ${item.notes}` : ''}
                          </p>

                          {isEditing && (
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                              <input
                                type="number"
                                step="any"
                                min="0.01"
                                value={editQty}
                                onChange={(e) => setEditQty(e.target.value)}
                                className="h-8 w-20 rounded-lg border border-[#E5EBE2] bg-[#F5F8F2]/60 px-2 text-xs text-[#193F2D] outline-none focus:border-[#245B3C]"
                              />
                              <select
                                value={editUnit}
                                onChange={(e) => setEditUnit(e.target.value)}
                                className="h-8 rounded-lg border border-[#E5EBE2] bg-[#F5F8F2]/60 px-2 text-xs text-[#193F2D] outline-none focus:border-[#245B3C]"
                              >
                                {UNIT_OPTIONS.map((u) => (
                                  <option key={u || 'none'} value={u}>
                                    {u || 'No unit'}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="text"
                                value={editNotes}
                                onChange={(e) => setEditNotes(e.target.value)}
                                placeholder="Notes"
                                className="h-8 w-44 rounded-lg border border-[#E5EBE2] bg-[#F5F8F2]/60 px-2 text-xs text-[#193F2D] outline-none focus:border-[#245B3C]"
                              />
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleSaveItemEdit(item.id)}
                                className="h-8 cursor-pointer rounded-lg bg-[#193F2D] px-3 text-[11px] font-semibold text-white"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingItemId(null)}
                                className="h-8 cursor-pointer rounded-lg border border-[#E5EBE2] px-2.5 text-[11px] font-medium text-[#829084]"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {isInStock && product && (
                          <button
                            type="button"
                            disabled={
                              addingCartProductId === product.id ||
                              addingAllToCart
                            }
                            onClick={() =>
                              handleAddSingleToCart(
                                product,
                                Number(item.quantity) || 1,
                              )
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#193F2D] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
                          >
                            <ShoppingCart size={11} />
                            {addingCartProductId === product.id ? '...' : 'Add'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditItem(item)}
                          aria-label={`Edit ${item.item_name}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#829084] transition-colors hover:bg-[#F5F8F2] hover:text-[#193F2D]"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveItem(item.id)}
                          aria-label={`Remove ${item.item_name}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#829084] transition-colors hover:bg-[#FDF2F2] hover:text-[#B42318]"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    );
  }

  // ==================== MAIN SHOPPING LISTS OVERVIEW ====================
  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-[#E5EBE2] bg-white p-6 shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#245B3C]">
          <ListChecks size={13} />
          Saved In Your Account
        </p>
        <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#193F2D] sm:text-2xl">
          My Shopping Lists
        </h2>
        <p className="mt-1 text-[13px] text-[#829084]">
          Create and manage persistent shopping lists synced with your
          FreshMartBD account.
        </p>

        <form
          onSubmit={handleCreateList}
          className="mt-5 flex flex-col gap-2.5 sm:flex-row"
        >
          <input
            type="text"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="New list name (e.g. Weekly Groceries, Breakfast Items)"
            className="h-10 flex-1 rounded-xl border border-[#E5EBE2] bg-[#F5F8F2]/60 px-3.5 text-[13px] text-[#193F2D] outline-none transition-colors focus:border-[#245B3C] focus:bg-white"
          />
          <button
            type="submit"
            disabled={creatingList || !newListName.trim()}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#193F2D] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#245B3C] disabled:opacity-50"
          >
            <Plus size={14} />
            {creatingList ? 'Creating...' : 'Create New List'}
          </button>
        </form>
      </div>

      {loading ? (
        <div className="flex justify-center rounded-2xl border border-[#E5EBE2] bg-white py-16">
          <GlobalLoader variant="inline" message="Loading your shopping lists..." />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F3D1CE] bg-[#FDF2F2] px-5 py-4 text-sm text-[#B42318]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={16} />
            {error}
          </span>
          <button
            type="button"
            onClick={loadLists}
            className="cursor-pointer rounded-lg bg-[#B42318] px-3 py-1.5 text-xs font-semibold text-white"
          >
            Try again
          </button>
        </div>
      ) : lists.length === 0 ? (
        <div className="rounded-2xl border border-[#E5EBE2] bg-white px-6 py-16 text-center shadow-[0_1px_2px_rgba(25,63,45,0.04)]">
          <ShoppingBag
            size={30}
            strokeWidth={1.6}
            className="mx-auto mb-3 text-[#829084]"
          />
          <h3 className="text-sm font-bold text-[#193F2D]">
            No shopping lists yet
          </h3>
          <p className="mt-1 text-xs text-[#829084]">
            Create your first list above or send ingredients directly from the
            Meal Planner.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {lists.map((list) => {
            const total = list.items?.length || 0;
            const done = (list.items || []).filter((i) => i.is_completed).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const busy = busyListId === list.id;

            return (
              <article
                key={list.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E5EBE2] bg-white p-5 shadow-[0_1px_2px_rgba(25,63,45,0.04)] transition-colors hover:border-[#C9DEC0]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-[15px] font-bold text-[#193F2D]">
                      {list.name}
                    </h3>
                    <span className="shrink-0 rounded-full bg-[#F5F8F2] px-2 py-0.5 text-[10px] font-semibold text-[#245B3C] tabular-nums">
                      {done}/{total}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#829084]">
                    Updated {formatDate(list.updated_at || list.created_at)}
                  </p>

                  <div className="mt-4">
                    <div className="flex justify-between text-[11px] font-medium text-[#829084] tabular-nums">
                      <span>{total} item{total === 1 ? '' : 's'}</span>
                      <span>{pct}% complete</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E5EBE2]">
                      <div
                        className="h-full rounded-full bg-[#245B3C] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-[#E5EBE2] pt-3.5">
                  <button
                    type="button"
                    onClick={() => setSelectedListId(list.id)}
                    className="flex-1 cursor-pointer rounded-xl bg-[#193F2D] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#245B3C]"
                  >
                    Open List
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteList(list.id, list.name)}
                    aria-label={`Delete ${list.name}`}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#F3D1CE] bg-[#FDF2F2] text-[#B42318] transition-colors hover:bg-[#FCE4E4] disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
