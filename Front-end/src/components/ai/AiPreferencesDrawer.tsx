'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bookmark, Loader2, Plus, Trash2, X } from 'lucide-react';
import { notify } from '@/components/ui/ToastProvider';
import type { AiPreferences } from '@/lib/ai-types';

type PrefKey = 'preferred_brands' | 'product_preferences' | 'shopping_habits';

const SECTIONS: Array<{ key: PrefKey; label: string; placeholder: string }> = [
  { key: 'preferred_brands', label: 'Preferred Brands', placeholder: 'e.g. Aarong, Pran' },
  {
    key: 'product_preferences',
    label: 'Product Preferences',
    placeholder: 'e.g. brown rice, organic milk',
  },
  {
    key: 'shopping_habits',
    label: 'Shopping Habits',
    placeholder: 'e.g. weekly family shop',
  },
];

export default function AiPreferencesDrawer() {
  const [prefs, setPrefs] = useState<AiPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [inputs, setInputs] = useState<Record<PrefKey, string>>({
    preferred_brands: '',
    product_preferences: '',
    shopping_habits: '',
  });

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/ai/preferences', {
        cache: 'no-store',
        credentials: 'include',
      });
      if (res.status === 401) {
        setUnauthenticated(true);
        setPrefs(null);
        return;
      }
      if (!res.ok) return;
      setUnauthenticated(false);
      setPrefs((await res.json()) as AiPreferences);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const update = async (patch: Partial<AiPreferences>) => {
    try {
      setSaving(true);
      const res = await fetch('/api/ai/preferences', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        notify.error('Could not update shopping preferences.');
        return;
      }
      setPrefs((await res.json()) as AiPreferences);
      notify.success('Shopping memory updated.');
    } finally {
      setSaving(false);
    }
  };

  const clearAll = async () => {
    try {
      setSaving(true);
      const res = await fetch('/api/ai/preferences', {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      setPrefs(data.preferences ?? null);
      notify.success('All saved shopping preferences cleared.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border-subtle bg-card-surface p-5 text-xs text-text-secondary">
        <Loader2 size={14} className="animate-spin text-brand-teal" />
        Loading preferences…
      </div>
    );
  }

  if (unauthenticated || !prefs) {
    return (
      <div className="rounded-2xl border border-border-subtle bg-card-surface p-5">
        <div className="flex items-center gap-2 text-sm font-black text-text-heading">
          <Bookmark size={16} className="text-brand-teal" />
          Personal Shopping Memory
        </div>
        <p className="mt-2 text-xs leading-relaxed text-text-secondary">
          Log in to optionally save preferred brands, product preferences, and
          shopping habits. Memory is always off by default and fully controlled by you.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border-subtle bg-card-surface p-5 shadow-[0_6px_20px_var(--shadow-brand)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-black text-text-heading">
          <Bookmark size={16} className="text-brand-teal" />
          Personal Shopping Memory
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() =>
            void update({ personalization_enabled: !prefs.personalization_enabled })
          }
          className={`cursor-pointer rounded-full px-3 py-1 text-[11px] font-bold transition ${
            prefs.personalization_enabled
              ? 'bg-brand-teal text-white'
              : 'bg-page-bg text-text-secondary ring-1 ring-border-subtle'
          }`}
        >
          {prefs.personalization_enabled ? 'Enabled' : 'Disabled'}
        </button>
      </div>

      <p className="text-[11px] leading-relaxed text-text-secondary">
        Preferences are stored separately from chat messages. FreshMart AI always
        asks permission before saving anything new.
      </p>

      {SECTIONS.map(({ key, label, placeholder }) => (
        <div key={key} className="space-y-2 border-t border-border-subtle pt-3">
          <p className="text-xs font-bold text-text-heading">{label}</p>

          <div className="flex flex-wrap gap-1.5">
            {prefs[key].length === 0 ? (
              <span className="text-[11px] text-text-secondary">None saved yet.</span>
            ) : (
              prefs[key].map((value) => (
                <span
                  key={value}
                  className="inline-flex items-center gap-1 rounded-full bg-soft-aqua/65 px-2.5 py-1 text-[11px] font-semibold text-brand-teal"
                >
                  {value}
                  <button
                    type="button"
                    aria-label={`Remove ${value}`}
                    disabled={saving}
                    onClick={() =>
                      void update({
                        [key]: prefs[key].filter((item) => item !== value),
                      })
                    }
                    className="cursor-pointer rounded-full hover:text-error"
                  >
                    <X size={11} />
                  </button>
                </span>
              ))
            )}
          </div>

          <div className="flex gap-1.5">
            <input
              type="text"
              value={inputs[key]}
              onChange={(e) =>
                setInputs((prev) => ({ ...prev, [key]: e.target.value }))
              }
              placeholder={placeholder}
              className="min-w-0 flex-1 rounded-xl border border-border-subtle bg-page-bg px-3 py-1.5 text-xs outline-none focus:border-brand-teal"
            />
            <button
              type="button"
              disabled={saving || !inputs[key].trim()}
              onClick={() => {
                const value = inputs[key].trim();
                if (!value) return;
                setInputs((prev) => ({ ...prev, [key]: '' }));
                void update({
                  personalization_enabled: true,
                  [key]: [...prefs[key], value],
                });
              }}
              aria-label={`Add to ${label}`}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-soft-aqua text-brand-teal transition hover:bg-brand-teal hover:text-white disabled:opacity-40"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
      ))}

      {prefs.frequently_purchased.length > 0 && (
        <div className="space-y-1.5 border-t border-border-subtle pt-3">
          <p className="text-xs font-bold text-text-heading">Frequently Purchased</p>
          <div className="flex flex-wrap gap-1.5">
            {prefs.frequently_purchased.map((fp) => (
              <span
                key={fp.product_id}
                className="rounded-full border border-border-subtle bg-page-bg px-2.5 py-0.5 text-[11px] font-medium text-text-secondary"
              >
                {fp.name} ({fp.count}×)
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={saving}
        onClick={() => void clearAll()}
        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-error-border bg-error-soft py-2 text-xs font-bold text-error transition hover:bg-error hover:text-white disabled:opacity-50"
      >
        <Trash2 size={13} /> Clear All Saved Memory
      </button>
    </div>
  );
}
