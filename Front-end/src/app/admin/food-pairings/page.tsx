'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import {
  confirmDelete,
  extractApiErrorMessage,
  showErrorAlert,
  showSuccessAlert,
} from '@/lib/admin-alerts';

type SimpleProduct = {
  id: string;
  name: string;
  price: number | string;
  unit: string;
  stock: number;
};

type AdminPairing = {
  id: string;
  primary_product_id: string;
  paired_product_id: string;
  pairing_category: string;
  reason: string;
  priority: number;
  is_active: boolean;
  primary_product?: { id: string; name: string; price: number; unit: string } | null;
  paired_product?: { id: string; name: string; price: number; unit: string } | null;
};

export default function AdminFoodPairingsPage() {
  const [pairings, setPairings] = useState<AdminPairing[]>([]);
  const [products, setProducts] = useState<SimpleProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [primaryId, setPrimaryId] = useState('');
  const [pairedId, setPairedId] = useState('');
  const [category, setCategory] = useState('sauce');
  const [reason, setReason] = useState('');
  const [priority, setPriority] = useState(10);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [pairRes, prodRes] = await Promise.all([
        fetch('/api/food-pairings', { cache: 'no-store' }),
        fetch('/api/admin/products', { cache: 'no-store' }),
      ]);

      const pairData = await pairRes.json().catch(() => null);
      const prodData = await prodRes.json().catch(() => null);

      if (!pairRes.ok) {
        await showErrorAlert(
          'Failed to Load Pairings',
          extractApiErrorMessage(pairData, 'Unable to load food pairings.'),
        );
        return;
      }

      setPairings(Array.isArray(pairData?.pairings) ? pairData.pairings : []);
      const prodList = Array.isArray(prodData)
        ? prodData
        : Array.isArray(prodData?.data)
          ? prodData.data
          : [];
      setProducts(prodList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!primaryId || !pairedId || !reason.trim() || saving) return;

    try {
      setSaving(true);
      const res = await fetch('/api/food-pairings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          primary_product_id: primaryId,
          paired_product_id: pairedId,
          pairing_category: category.trim() || 'complement',
          reason: reason.trim(),
          priority: Number(priority) || 0,
          is_active: true,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        await showErrorAlert(
          'Create Failed',
          extractApiErrorMessage(data, 'Could not create pairing.'),
        );
        return;
      }
      setPrimaryId('');
      setPairedId('');
      setReason('');
      setPriority(10);
      await showSuccessAlert('Pairing Created', 'Food pairing added successfully.');
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (pairing: AdminPairing) => {
    const res = await fetch(`/api/food-pairings/${encodeURIComponent(pairing.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: !pairing.is_active }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      await showErrorAlert(
        'Update Failed',
        extractApiErrorMessage(data, 'Could not update pairing.'),
      );
      return;
    }
    setPairings((prev) =>
      prev.map((p) => (p.id === pairing.id ? { ...p, is_active: !p.is_active } : p)),
    );
  };

  const handleDelete = async (pairing: AdminPairing) => {
    const ok = await confirmDelete(
      'Food Pairing',
      `${pairing.primary_product?.name ?? 'Product'} + ${pairing.paired_product?.name ?? 'Product'}`,
    );
    if (!ok) return;

    const res = await fetch(`/api/food-pairings/${encodeURIComponent(pairing.id)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      await showErrorAlert(
        'Delete Failed',
        extractApiErrorMessage(data, 'Could not delete pairing.'),
      );
      return;
    }
    setPairings((prev) => prev.filter((p) => p.id !== pairing.id));
    await showSuccessAlert('Pairing Deleted', 'The food pairing has been removed.');
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-teal-700">FreshMart AI</p>
            <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-slate-900">
              <UtensilsCrossed size={24} className="text-teal-700" />
              Food Pairings Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Curate complementary grocery pairings shown on product pages, cart, and FreshMart AI.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Create Form */}
        <form
          onSubmit={handleCreate}
          className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Primary Product
            </label>
            <select
              required
              value={primaryId}
              onChange={(e) => setPrimaryId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600"
            >
              <option value="">Select primary product…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (৳{Number(p.price).toLocaleString('en-BD')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Complementary Paired Product
            </label>
            <select
              required
              value={pairedId}
              onChange={(e) => setPairedId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-600"
            >
              <option value="">Select paired product…</option>
              {products
                .filter((p) => p.id !== primaryId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (৳{Number(p.price).toLocaleString('en-BD')})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Pairing Category
            </label>
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. sauce, dairy, vegetable, spice"
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Priority (0–100)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold text-slate-600">
              Why do these pair well?
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Rich tomato sauce pairs naturally with pasta for a quick family dinner."
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
              Add Pairing
            </button>
          </div>
        </form>

        {/* Pairings Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <Loader2 size={18} className="animate-spin" /> Loading pairings…
            </div>
          ) : pairings.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-500">
              No food pairings configured yet. Add your first pairing above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Primary</th>
                    <th className="px-5 py-3.5">Paired With</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Reason</th>
                    <th className="px-5 py-3.5">Priority</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pairings.map((pairing) => (
                    <tr key={pairing.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-semibold text-slate-800">
                        {pairing.primary_product?.name ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-teal-800">
                        {pairing.paired_product?.name ?? '—'}
                      </td>
                      <td className="px-5 py-3.5 capitalize text-slate-600">
                        {pairing.pairing_category}
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 text-xs text-slate-500">
                        {pairing.reason}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-700">
                        {pairing.priority}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={() => void toggleActive(pairing)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            pairing.is_active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {pairing.is_active ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void handleDelete(pairing)}
                          aria-label="Delete pairing"
                          className="inline-flex rounded-lg p-2 text-red-500 hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
