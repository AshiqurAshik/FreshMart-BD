'use client';

import { useState, type FormEvent } from 'react';
import {
  Check,
  ListChecks,
  Pencil,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import {
  addMatchedProductToCart,
  matchIngredientToProduct,
  type StoreProduct,
} from '@/lib/tiny-plates';
import { notify } from '@/components/ui/ToastProvider';

export type SavedShoppingListItem = {
  id: string;
  name: string;
  quantity: string;
  completed: boolean;
};

export type SavedShoppingList = {
  id: string;
  name: string;
  items: SavedShoppingListItem[];
};

export default function ShoppingListsSection({
  lists,
  onChangeLists,
  storeProducts,
}: {
  lists: SavedShoppingList[];
  onChangeLists: (next: SavedShoppingList[]) => void;
  storeProducts: StoreProduct[];
}) {
  const [selectedListId, setSelectedListId] = useState<string | null>(
    lists[0]?.id ?? null,
  );
  const [newListName, setNewListName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState('1');
  const [addingCartId, setAddingCartId] = useState<string | null>(null);

  const activeList =
    lists.find((l) => l.id === selectedListId) || lists[0] || null;

  const createList = (event: FormEvent) => {
    event.preventDefault();
    const name = newListName.trim();
    if (!name) return;

    const newList: SavedShoppingList = {
      id: `list-${Date.now()}`,
      name,
      items: [],
    };
    onChangeLists([newList, ...lists]);
    setSelectedListId(newList.id);
    setNewListName('');
    notify.success(`Created list "${name}".`);
  };

  const commitRename = (id: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    onChangeLists(
      lists.map((l) => (l.id === id ? { ...l, name: trimmed } : l)),
    );
    setRenamingId(null);
    notify.success('List renamed.');
  };

  const deleteList = (id: string) => {
    const next = lists.filter((l) => l.id !== id);
    onChangeLists(next);
    if (selectedListId === id) {
      setSelectedListId(next[0]?.id ?? null);
    }
    notify.success('Shopping list deleted.');
  };

  const addItem = (event: FormEvent) => {
    event.preventDefault();
    if (!activeList) return;
    const name = newItemName.trim();
    if (!name) return;

    const item: SavedShoppingListItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      quantity: newItemQty.trim() || '1',
      completed: false,
    };

    onChangeLists(
      lists.map((l) =>
        l.id === activeList.id ? { ...l, items: [item, ...l.items] } : l,
      ),
    );
    setNewItemName('');
    setNewItemQty('1');
  };

  const toggleItem = (listId: string, itemId: string) => {
    onChangeLists(
      lists.map((l) =>
        l.id === listId
          ? {
              ...l,
              items: l.items.map((item) =>
                item.id === itemId
                  ? { ...item, completed: !item.completed }
                  : item,
              ),
            }
          : l,
      ),
    );
  };

  const removeItem = (listId: string, itemId: string) => {
    onChangeLists(
      lists.map((l) =>
        l.id === listId
          ? { ...l, items: l.items.filter((item) => item.id !== itemId) }
          : l,
      ),
    );
  };

  const handleAddProductToCart = async (product: StoreProduct) => {
    if (addingCartId) return;
    try {
      setAddingCartId(product.id);
      await addMatchedProductToCart(product.id, 1);
      notify.success(`Added ${product.name} to your cart.`);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to add product to cart.',
      );
    } finally {
      setAddingCartId(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A9D58D]/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#245B3C]">
          <ListChecks size={12} />
          My Shopping Lists
        </span>
        <h1 className="mt-2.5 text-2xl font-black tracking-tight text-[#193F2D]">
          Saved Shopping Lists
        </h1>
        <p className="mt-1 text-sm text-[#829084]">
          Organize ingredients, import weekly plans from the Meal Planner, and
          add matched FreshMart products directly to your cart.
        </p>

        <form onSubmit={createList} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="New list name (e.g. Weekend Groceries)"
            className="h-11 flex-1 rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
          />
          <button
            type="submit"
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#193F2D] px-5 text-sm font-bold text-white transition hover:bg-[#245B3C]"
          >
            <Plus size={15} />
            Create List
          </button>
        </form>
      </div>

      {/* Honest persistence notice */}
      <p className="rounded-2xl border border-[#245B3C]/15 bg-[#EEF5E9] px-4 py-3 text-xs font-medium text-[#245B3C]">
        Note: Shopping lists are currently managed in your active session.
        PostgreSQL persistence requires adding a dedicated shopping-lists
        module/table in the NestJS backend (not yet implemented).
      </p>

      {lists.length === 0 ? (
        <div className="rounded-3xl border border-[#193F2D]/10 bg-white px-6 py-16 text-center shadow-[0_8px_24px_rgba(25,63,45,0.04)]">
          <ListChecks size={36} className="mx-auto mb-3 text-[#A9D58D]" />
          <h2 className="text-base font-bold text-[#193F2D]">
            No shopping lists yet
          </h2>
          <p className="mt-1 text-sm text-[#829084]">
            Create a list above or generate one from the Weekly Meal Planner.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
          {/* List Selector */}
          <div className="space-y-2 rounded-3xl border border-[#193F2D]/10 bg-white p-4 shadow-[0_8px_24px_rgba(25,63,45,0.04)]">
            {lists.map((list) => {
              const isSelected = activeList?.id === list.id;
              return (
                <div
                  key={list.id}
                  className={`rounded-2xl border p-3 transition ${
                    isSelected
                      ? 'border-[#245B3C] bg-[#F5F8F2]'
                      : 'border-transparent hover:bg-[#F5F8F2]'
                  }`}
                >
                  {renamingId === list.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitRename(list.id);
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        autoFocus
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => commitRename(list.id)}
                        className="w-full rounded-lg border border-[#245B3C] bg-white px-2 py-1 text-xs font-bold text-[#193F2D] outline-none"
                      />
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedListId(list.id)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <p className="truncate text-sm font-bold text-[#193F2D]">
                          {list.name}
                        </p>
                        <p className="text-[11px] text-[#829084]">
                          {list.items.length} items
                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(list.id);
                            setRenameValue(list.name);
                          }}
                          aria-label={`Rename ${list.name}`}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#829084] hover:bg-white hover:text-[#193F2D]"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteList(list.id)}
                          aria-label={`Delete ${list.name}`}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#829084] hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Active List Items */}
          {activeList && (
            <div className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_8px_24px_rgba(25,63,45,0.04)]">
              <div className="border-b border-[#193F2D]/10 pb-4">
                <h2 className="text-xl font-black text-[#193F2D]">
                  {activeList.name}
                </h2>
                <p className="mt-0.5 text-xs text-[#829084]">
                  {activeList.items.filter((i) => i.completed).length} of{' '}
                  {activeList.items.length} completed
                </p>
              </div>

              <form onSubmit={addItem} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  placeholder="Add ingredient or product..."
                  className="h-10 flex-1 rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                />
                <input
                  type="text"
                  value={newItemQty}
                  onChange={(e) => setNewItemQty(e.target.value)}
                  placeholder="Qty"
                  className="h-10 rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white sm:w-28"
                />
                <button
                  type="submit"
                  className="h-10 cursor-pointer rounded-xl bg-[#245B3C] px-4 text-sm font-bold text-white transition hover:bg-[#193F2D]"
                >
                  Add Item
                </button>
              </form>

              {activeList.items.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#829084]">
                  This list is empty. Add your first item above.
                </p>
              ) : (
                <ul className="mt-5 divide-y divide-[#193F2D]/8">
                  {activeList.items.map((item) => {
                    const matched = matchIngredientToProduct(
                      item.name,
                      storeProducts,
                    );
                    return (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                      >
                        <button
                          type="button"
                          onClick={() => toggleItem(activeList.id, item.id)}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              item.completed
                                ? 'border-[#245B3C] bg-[#245B3C] text-white'
                                : 'border-[#193F2D]/25 bg-white'
                            }`}
                          >
                            {item.completed && <Check size={12} strokeWidth={3} />}
                          </span>
                          <span className="min-w-0">
                            <span
                              className={`block truncate text-sm font-semibold ${
                                item.completed
                                  ? 'text-[#829084] line-through'
                                  : 'text-[#193F2D]'
                              }`}
                            >
                              {item.name}
                            </span>
                            <span className="text-xs text-[#829084]">
                              Qty: {item.quantity}
                            </span>
                          </span>
                        </button>

                        <div className="flex shrink-0 items-center gap-2">
                          {matched && (
                            <button
                              type="button"
                              disabled={addingCartId === matched.id}
                              onClick={() => handleAddProductToCart(matched)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#A9D58D]/30 px-3 py-1 text-[11px] font-bold text-[#193F2D] transition hover:bg-[#A9D58D]/55 disabled:opacity-50"
                            >
                              <ShoppingCart size={11} />
                              {addingCartId === matched.id
                                ? 'Adding...'
                                : `Add ${matched.name}`}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeItem(activeList.id, item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#829084] hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
