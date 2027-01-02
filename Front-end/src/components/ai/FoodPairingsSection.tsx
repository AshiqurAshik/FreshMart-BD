'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, Plus, Sparkles } from 'lucide-react';
import { addToCart } from '@/lib/cart';
import { notify } from '@/components/ui/ToastProvider';
import { triggerCartBounce } from '@/components/motion/CartFlightProvider';
import { formatBdt, type AiPairing } from '@/lib/ai-types';
import { formatBDT } from '@/lib/discount';
import CircularDiscountBadge from '@/components/ui/CircularDiscountBadge';

type Props = {
  productId?: string;
  productIds?: string[];
  title?: string;
  subtitle?: string;
  className?: string;
};

export default function FoodPairingsSection({
  productId,
  productIds,
  title = 'Pairs Well With',
  subtitle = 'Handpicked complementary groceries based on live stock.',
  className = '',
}: Props) {
  const [pairings, setPairings] = useState<AiPairing[]>([]);
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);

  const idsKey = (productIds ?? []).join(',');

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        setLoading(true);
        let res: Response;

        if (productId) {
          res = await fetch(
            `/api/food-pairings/product/${encodeURIComponent(productId)}?limit=6`,
            { cache: 'no-store', signal: controller.signal },
          );
        } else if (idsKey) {
          res = await fetch('/api/food-pairings/recommendations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ product_ids: idsKey.split(','), limit: 6 }),
            cache: 'no-store',
            signal: controller.signal,
          });
        } else {
          setPairings([]);
          return;
        }

        if (!res.ok) {
          setPairings([]);
          return;
        }

        const data = await res.json().catch(() => null);
        setPairings(Array.isArray(data?.pairings) ? data.pairings : []);
      } catch {
        if (!controller.signal.aborted) setPairings([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [productId, idsKey]);

  const handleAdd = async (pairing: AiPairing) => {
    const p = pairing.product;
    if (!p.in_stock || addingId) return;

    try {
      setAddingId(p.id);
      const res = await fetch('/api/carts', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: p.id, quantity: 1 }),
      });

      if (res.ok) {
        window.dispatchEvent(new Event('freshmart-cart-updated'));
        triggerCartBounce();
        notify.success(`${p.name} added to your cart.`);
        return;
      }

      if (res.status === 401) {
        const effectivePrice = Number(p.discounted_price ?? p.price);
        addToCart({
          id: p.id,
          name: p.name,
          category: p.category?.name || p.brand || 'General',
          price: effectivePrice,
          originalPrice: Number(p.original_price ?? effectivePrice),
          discountPercentage: Number(p.discount_percentage ?? 0),
          image: p.image_url || '',
        });
        triggerCartBounce();
        notify.success(`${p.name} added to your cart.`);
        return;
      }

      const data = await res.json().catch(() => null);
      notify.error(data?.message || 'Could not add paired item.');
    } finally {
      setAddingId(null);
    }
  };

  if (loading || pairings.length === 0) return null;

  return (
    <section className={`mt-12 ${className}`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-teal">
            <Sparkles size={12} />
            Smart Food Pairing
          </p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-text-heading">
            {title}
          </h2>
          <p className="mt-1 text-xs text-text-secondary">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pairings.map((pairing) => {
          const p = pairing.product;
          const discountPct = Number(p.discount_percentage ?? 0);
          const originalPrice = Number(p.original_price ?? p.price);
          const discountedPrice = Number(p.discounted_price ?? p.price);
          const savingsAmount = Number(
            p.savings_amount ?? Math.max(0, originalPrice - discountedPrice),
          );
          const hasDiscount = discountPct > 0 && originalPrice > discountedPrice;

          return (
          <div
            key={pairing.pairing_id || p.id}
            className="flex items-center gap-3.5 rounded-2xl border border-border-subtle bg-card-surface p-3.5 shadow-[0_6px_20px_var(--shadow-brand)] transition hover:-translate-y-0.5 hover:border-brand-teal"
          >
            <div className="relative shrink-0">
              <CircularDiscountBadge
                discountPercentage={discountPct}
                size="sm"
              />
              <Link
                href={`/products/${p.id}`}
                className="block h-16 w-16 overflow-hidden rounded-xl bg-page-bg ring-1 ring-border-subtle"
              >
                {p.image_url ? (
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-text-secondary">
                    <Package size={20} />
                  </div>
                )}
              </Link>
            </div>

            <div className="min-w-0 flex-1">
              <span className="inline-block rounded-full bg-soft-aqua/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-brand-teal">
                {pairing.pairing_category}
              </span>
              <Link
                href={`/products/${p.id}`}
                className="mt-1 block truncate text-sm font-bold text-text-heading hover:text-brand-teal"
              >
                {p.name}
              </Link>
              <p className="truncate text-[11px] text-text-secondary">
                {pairing.reason}
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                <span className="text-xs font-black text-brand-teal">
                  {formatBdt(discountedPrice)} / {p.unit}
                </span>
                {hasDiscount && (
                  <span className="text-[10px] text-text-secondary line-through">
                    {formatBdt(originalPrice)}
                  </span>
                )}
              </div>
              {hasDiscount && savingsAmount > 0 && (
                <p className="text-[10px] font-bold text-[#e11d48]">
                  Save ৳{formatBDT(savingsAmount)}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!p.in_stock || addingId === p.id}
              onClick={() => void handleAdd(pairing)}
              aria-label={`Add ${p.name} to cart`}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand-teal text-white shadow-sm transition hover:bg-brand-teal-hover disabled:opacity-45"
            >
              <Plus size={16} />
            </button>
          </div>
          );
        })}
      </div>
    </section>
  );
}
