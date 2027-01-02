'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Package, ShoppingCart, X } from 'lucide-react';
import { SPRING_FLUID } from '@/lib/motion';
import {
  LiquidHeartButton,
  PriceFlip,
  ProgressButton,
  QuantitySpring,
} from '@/components/motion/MotionPrimitives';
import { useWishlist } from '@/lib/wishlist';
import { getCartItems, replaceCartItems } from '@/lib/cart';
import { formatBDT, getProductDiscountInfo } from '@/lib/discount';
import CircularDiscountBadge from '@/components/ui/CircularDiscountBadge';
import { triggerCartFlight } from '@/components/motion/CartFlightProvider';
import { notify } from '@/components/ui/ToastProvider';

const emptySubscribe = () => () => {};
const useIsClient = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

export type QuickViewProduct = {
  id: string;
  name: string;
  brand?: string | null;
  description?: string | null;
  image_url?: string | null;
  secondary_img_url?: string | null;
  price: number | string;
  discount_percentage?: number | string;
  stock: number;
  unit: string;
  category?: {
    id: string;
    name: string;
  } | null;
};

export default function QuickViewModal({
  product,
  onClose,
}: {
  product: QuickViewProduct | null;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const wishlist = useWishlist();
  const mounted = useIsClient();
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState('');
  const [addState, setAddState] = useState<'idle' | 'loading' | 'success'>('idle');
  const [prevProductId, setPrevProductId] = useState<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  const currentProductId = product?.id ?? null;
  if (currentProductId !== prevProductId) {
    setPrevProductId(currentProductId);
    setQuantity(1);
    setActiveImage(product?.image_url || '');
    setAddState('idle');
  }

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, [currentProductId]);

  useEffect(() => {
    if (!product) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [product, onClose]);

  const handleAddToCart = async (sourceEl: HTMLElement | null) => {
    if (!product || product.stock <= 0 || addState === 'loading') return;

    try {
      setAddState('loading');

      const response = await fetch('/api/carts', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.id,
          quantity,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(result?.message)
          ? result.message.join(' ')
          : result?.message;

        if (
          response.status === 401 &&
          typeof message === 'string' &&
          message.toLowerCase().includes('please log in to add products')
        ) {
          const currentItems = getCartItems();
          const existing = currentItems.find((item) => item.id === product.id);
          const updated = existing
            ? currentItems.map((item) =>
                item.id === product.id
                  ? {
                      ...item,
                      quantity: Math.min(product.stock, item.quantity + quantity),
                    }
                  : item,
              )
            : [
                ...currentItems,
                {
                  id: product.id,
                  name: product.name,
                  category: product.category?.name || product.brand || 'General',
                  price: getProductDiscountInfo(
                    product.price,
                    product.discount_percentage,
                  ).discountedPrice,
                  originalPrice: getProductDiscountInfo(
                    product.price,
                    product.discount_percentage,
                  ).originalPrice,
                  discountPercentage: getProductDiscountInfo(
                    product.price,
                    product.discount_percentage,
                  ).discountPercentage,
                  quantity,
                  image: product.image_url || '',
                },
              ];
          replaceCartItems(updated);
        } else {
          throw new Error(
            typeof message === 'string'
              ? message
              : 'Unable to add product to cart.',
          );
        }
      } else {
        window.dispatchEvent(new Event('freshmart-cart-updated'));
      }

      triggerCartFlight(sourceEl, product.image_url);
      setAddState('success');
      notify.success(`${product.name} added to your cart.`);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setAddState('idle');
        resetTimerRef.current = null;
      }, 1400);
    } catch (err) {
      setAddState('idle');
      notify.error(
        err instanceof Error ? err.message : 'Unable to add product to cart.',
      );
    }
  };

  if (!mounted) return null;

  const images = product
    ? [product.image_url, product.secondary_img_url].filter(
        (img): img is string => Boolean(img),
      )
    : [];
  const discountInfo = getProductDiscountInfo(
    product?.price,
    product?.discount_percentage,
  );

  return createPortal(
    <AnimatePresence>
      {product && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.name}`}
          className="fixed inset-0 z-[105] flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-text-heading/50 backdrop-blur-sm"
          />

          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, scale: 0.95, y: 12 }}
            transition={SPRING_FLUID}
            className="relative z-10 grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-3xl border border-border-subtle bg-card-surface shadow-[0_32px_90px_var(--shadow-brand-lg)] md:grid-cols-2"
          >
            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick view"
              className="absolute right-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-card-surface/90 text-text-heading backdrop-blur-md transition hover:border-brand-teal hover:bg-brand-teal hover:text-white"
            >
              <X size={17} />
            </button>

            {/* Image Side */}
            <div className="relative flex flex-col bg-page-bg p-5">
              <div className="relative">
                <CircularDiscountBadge
                  discountPercentage={discountInfo.discountPercentage}
                  size="md"
                />
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-card-surface ring-1 ring-border-subtle">
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-text-secondary">
                    <Package size={40} />
                  </div>
                )}

                <span
                  className={`absolute ${
                    discountInfo.hasDiscount ? 'bottom-3 left-3' : 'left-3 top-3'
                  } rounded-full px-3 py-1 text-[11px] font-bold backdrop-blur-md ${
                    product.stock > 0
                      ? 'bg-white/90 text-brand-teal'
                      : 'bg-red-500 text-white'
                  }`}
                >
                  {product.stock > 0
                    ? `${product.stock} ${product.unit} in stock`
                    : 'Out of stock'}
                </span>

                <div className="absolute bottom-3 right-3">
                  <LiquidHeartButton
                    active={wishlist.has(product.id)}
                    label={
                      wishlist.has(product.id)
                        ? `Remove ${product.name} from wishlist`
                        : `Add ${product.name} to wishlist`
                    }
                    onToggle={() => {
                      const res = wishlist.toggle({
                        id: product.id,
                        name: product.name,
                        price: discountInfo.discountedPrice,
                        unit: product.unit,
                        brand: product.brand,
                        image_url: product.image_url,
                        stock: product.stock,
                        category: product.category?.name ?? null,
                      });
                      notify.success(
                        res.added
                          ? `${product.name} saved to wishlist.`
                          : `${product.name} removed from wishlist.`,
                      );
                    }}
                  />
                </div>
                </div>
              </div>

              {images.length > 1 && (
                <div className="mt-3 flex gap-2">
                  {images.map((img, i) => (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onClick={() => setActiveImage(img)}
                      className={`h-14 w-14 cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                        activeImage === img
                          ? 'border-brand-teal'
                          : 'border-border-subtle hover:border-brand-aqua'
                      }`}
                    >
                      <img src={img} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Info Side */}
            <div className="flex flex-col p-6">
              {product.category?.name && (
                <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-teal">
                  {product.category.name}
                </p>
              )}

              <h2 className="mt-2 pr-8 text-2xl font-black tracking-tight text-text-heading">
                {product.name}
              </h2>

              {product.brand && (
                <p className="mt-1 text-xs font-semibold text-text-secondary">
                  by {product.brand}
                </p>
              )}

              <div className="mt-4 border-b border-border-subtle pb-4">
                <div className="flex flex-wrap items-baseline gap-2">
                  <PriceFlip
                    value={discountInfo.discountedPrice}
                    prefix="৳ "
                    className="text-3xl font-black text-brand-teal"
                  />
                  {discountInfo.hasDiscount && (
                    <span className="text-base font-medium text-text-secondary line-through">
                      ৳ {formatBDT(discountInfo.originalPrice)}
                    </span>
                  )}
                  <span className="text-sm text-text-secondary">/ {product.unit}</span>
                </div>
                {discountInfo.hasDiscount && (
                  <p className="mt-1 text-xs font-bold text-[#e11d48]">
                    Save ৳{formatBDT(discountInfo.discountAmount)}
                  </p>
                )}
              </div>

              {product.description && (
                <p className="mt-4 line-clamp-4 text-sm leading-relaxed text-text-secondary">
                  {product.description}
                </p>
              )}

              <div className="mt-auto space-y-4 pt-6">
                <div className="flex items-center justify-between gap-3">
                  <QuantitySpring
                    value={quantity}
                    min={1}
                    max={Math.max(1, product.stock)}
                    disabled={product.stock <= 0}
                    onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
                    onIncrement={() =>
                      setQuantity((q) => Math.min(product.stock, q + 1))
                    }
                  />
                  <div className="text-right">
                    <p className="text-[11px] font-semibold text-text-secondary">
                      Subtotal
                    </p>
                    <PriceFlip
                      value={discountInfo.discountedPrice * quantity}
                      prefix="৳ "
                      className="text-lg font-black text-text-heading"
                    />
                  </div>
                </div>

                <ProgressButton
                  type="button"
                  state={addState}
                  disabled={product.stock <= 0}
                  onClick={(e) => handleAddToCart(e.currentTarget)}
                  loadingLabel="Adding..."
                  successLabel="Added to Cart"
                  idleContent={
                    product.stock <= 0 ? (
                      <span>Out of Stock</span>
                    ) : (
                      <>
                        <ShoppingCart size={17} />
                        <span>Add to Cart</span>
                      </>
                    )
                  }
                  className={`h-12 w-full cursor-pointer rounded-2xl text-sm font-bold text-white shadow-[0_8px_22px_var(--shadow-teal)] transition hover:shadow-[0_12px_28px_var(--shadow-teal-lg)] disabled:cursor-not-allowed disabled:opacity-55 ${
                    addState === 'success' ? 'bg-success' : 'bg-brand-teal hover:bg-brand-teal-hover'
                  }`}
                />

                <Link
                  href={`/products/${product.id}`}
                  onClick={onClose}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border-subtle py-2.5 text-xs font-bold text-text-heading transition hover:border-brand-teal hover:bg-soft-aqua/40 hover:text-brand-teal"
                >
                  <Check size={14} className="hidden" />
                  <span>View Full Product Details</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
