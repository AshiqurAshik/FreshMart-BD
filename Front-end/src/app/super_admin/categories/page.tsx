'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  Tags,
  Plus,
  Search,
  PencilLine,
  Trash2,
  X,
  RefreshCw,
  CircleCheck,
  CircleAlert,
  LoaderCircle,
} from 'lucide-react';

import type { StoreCategory } from '@/lib/super-admin-store-types';

function extractMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object' || !('message' in payload)) {
    return fallback;
  }
  const msg = (payload as { message?: unknown }).message;
  if (Array.isArray(msg)) {
    return msg.filter((x): x is string => typeof x === 'string').join(' ') || fallback;
  }
  return typeof msg === 'string' && msg.trim() !== '' ? msg : fallback;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export default function SuperAdminCategoriesPage() {
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StoreCategory | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<StoreCategory | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const [successMessage, setSuccessMessage] = useState('');

  const formDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = formDialogRef.current;
    if (formOpen) dialog?.showModal();
    else dialog?.close();
  }, [formOpen]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (deleteTarget) dialog?.showModal();
    else dialog?.close();
  }, [deleteTarget]);

  const fetchCategories = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);

    try {
      const response = await fetch('/api/categories', { cache: 'no-store' });
      const payload = await readJson(response);

      if (!response.ok) {
        setLoadError(extractMessage(payload, 'Unable to load categories.'));
        return;
      }

      setCategories(Array.isArray(payload) ? payload : []);
      setLoadError('');
    } catch {
      setLoadError('Unable to connect to the server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!active) return;
      await fetchCategories(false);
    }
    init();
    return () => {
      active = false;
    };
  }, [fetchCategories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter(
      (c) =>
        q === '' ||
        c.name.toLowerCase().includes(q) ||
        (c.description ?? '').toLowerCase().includes(q),
    );
  }, [categories, search]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;

    if (!name.trim()) {
      setFormError('Category name is required.');
      return;
    }

    try {
      setSaving(true);
      setFormError('');

      const url = editing
        ? `/api/categories/${encodeURIComponent(editing.id)}`
        : '/api/categories';
      const method = editing ? 'PATCH' : 'POST';

      const body: { name: string; description?: string } = {
        name: name.trim(),
      };
      if (description.trim() !== '') {
        body.description = description.trim();
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });

      const payload = await readJson(response);
      if (!response.ok) {
        setFormError(extractMessage(payload, 'Unable to save category.'));
        return;
      }

      setFormOpen(false);
      setSuccessMessage(
        editing
          ? `Category "${name.trim()}" updated successfully.`
          : `Category "${name.trim()}" created successfully.`,
      );
      await fetchCategories(true);
    } catch {
      setFormError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;

    try {
      setDeleting(true);
      setDeleteError('');

      const response = await fetch(
        `/api/categories/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: 'DELETE',
          credentials: 'include',
        },
      );

      const payload = await readJson(response);
      if (!response.ok) {
        setDeleteError(extractMessage(payload, 'Unable to delete category.'));
        return;
      }

      const removed = deleteTarget.name;
      setDeleteTarget(null);
      setSuccessMessage(`Category "${removed}" deleted successfully.`);
      await fetchCategories(true);
    } catch {
      setDeleteError('Network error. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const inputStyle =
    'w-full rounded-xl border border-border-subtle bg-page-bg px-4 py-3 text-sm text-text-heading outline-none transition focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua';

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-teal">
            Store Management
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            Category Management
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            Organize store products using real database categories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setName('');
            setDescription('');
            setFormError('');
            setSuccessMessage('');
            setFormOpen(true);
          }}
          className="inline-flex w-fit items-center gap-2 rounded-xl bg-brand-teal px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-teal-hover"
        >
          <Plus size={18} />
          Add Category
        </button>
      </section>

      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-success/20 bg-success-soft px-5 py-4 text-success"
        >
          <div className="flex items-center gap-3 text-sm font-semibold">
            <CircleCheck size={20} className="shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            className="rounded-lg p-1 hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-3xl border border-border-subtle bg-card-surface shadow-sm">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <LoaderCircle size={30} className="animate-spin text-brand-teal" />
            <p className="mt-3 text-sm font-semibold text-text-secondary">
              Loading categories...
            </p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <CircleAlert size={36} className="text-error" />
            <p className="mt-3 text-sm font-semibold text-text-heading">{loadError}</p>
            <button
              type="button"
              onClick={() => fetchCategories(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-bold text-white"
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-black text-text-heading">All Categories</h3>
                  <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                    {filtered.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => fetchCategories(true)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-page-bg px-3 py-2 text-xs font-bold text-text-secondary hover:bg-soft-aqua hover:text-brand-teal"
                >
                  <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>

              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search categories..."
                  className="w-full rounded-xl border border-border-subtle bg-page-bg py-3 pl-11 pr-4 text-sm text-text-heading outline-none transition focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Tags size={36} className="text-brand-teal" />
                <p className="mt-3 text-base font-bold text-text-heading">
                  No categories found
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead className="bg-page-bg">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Category Name
                      </th>
                      <th className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Description
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((category) => (
                      <tr
                        key={category.id}
                        className="border-b border-border-subtle last:border-0 hover:bg-page-bg"
                      >
                        <td className="px-6 py-4 text-sm font-bold text-text-heading">
                          {category.name}
                        </td>
                        <td className="px-4 py-4 text-sm text-text-secondary">
                          {category.description?.trim() || '—'}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(category);
                                setName(category.name);
                                setDescription(category.description ?? '');
                                setFormError('');
                                setFormOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-soft-aqua px-3 py-2 text-xs font-bold text-brand-teal transition hover:bg-brand-teal hover:text-white"
                            >
                              <PencilLine size={14} />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('');
                                setDeleteTarget(category);
                              }}
                              aria-label={`Delete ${category.name}`}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-error-soft text-error transition hover:bg-error hover:text-white"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      <dialog
        ref={formDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (!saving) setFormOpen(false);
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border-subtle bg-card-surface p-0 shadow-2xl backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-6 py-5">
          <h3 className="text-xl font-black text-text-heading">
            {editing ? 'Edit Category' : 'Add Category'}
          </h3>
          <button
            type="button"
            disabled={saving}
            onClick={() => setFormOpen(false)}
            className="rounded-xl p-2 text-text-secondary hover:bg-page-bg hover:text-error"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4 p-6">
          {formError && (
            <div className="rounded-xl border border-error-border bg-error-soft p-3 text-sm font-semibold text-error">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-bold text-text-heading">
              Name *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputStyle}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-text-heading">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputStyle}
            />
          </div>

          <div className="flex justify-end gap-3 border-t border-border-subtle pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-border-subtle px-5 py-2.5 text-sm font-bold text-text-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-teal-hover disabled:opacity-60"
            >
              {saving && <LoaderCircle size={16} className="animate-spin" />}
              {editing ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        ref={deleteDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (!deleting) setDeleteTarget(null);
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border-subtle bg-card-surface p-6 shadow-2xl backdrop:bg-black/40"
      >
        <h3 className="text-xl font-black text-text-heading">Delete Category?</h3>
        <p className="mt-2 text-sm text-text-secondary">
          Are you sure you want to delete{' '}
          <span className="font-bold text-text-heading">{deleteTarget?.name}</span>?
          Categories with existing products cannot be removed.
        </p>

        {deleteError && (
          <div className="mt-4 rounded-xl bg-error-soft p-3 text-sm font-semibold text-error">
            {deleteError}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={() => setDeleteTarget(null)}
            className="rounded-xl border border-border-subtle px-5 py-2.5 text-sm font-bold text-text-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDelete}
            className="inline-flex items-center gap-2 rounded-xl bg-error px-5 py-2.5 text-sm font-bold text-white hover:bg-error-hover disabled:opacity-60"
          >
            {deleting && <LoaderCircle size={16} className="animate-spin" />}
            Delete
          </button>
        </div>
      </dialog>
    </div>
  );
}
