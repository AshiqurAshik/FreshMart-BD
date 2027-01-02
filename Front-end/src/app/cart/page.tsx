
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShoppingCart,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Tag,
  X,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { motion } from 'framer-motion';

import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';

import {
  CartItem,
  getCartItems,
  updateCartQuantity,
  removeFromCart,
  syncGuestCartToServer,
} from '@/lib/cart';
import {
  clearStoredPromoCode,
  formatDiscountPercent,
  getStoredPromoCode,
  normalizePromoCode,
  roundMoney,
  setStoredPromoCode,
  type AppliedPromo,
} from '@/lib/discount';
import { triggerCartBounce } from '@/components/motion/CartFlightProvider';
import {
  FloatingBreadcrumb,
  InteractiveEmptyState,
  MagneticElement,
  PriceFlip,
  QuantitySpring,
} from '@/components/motion/MotionPrimitives';
import { SPRING_TACTILE } from '@/lib/motion';
import GlobalLoader from '@/components/ui/GlobalLoader';

type CartMode = 'loading' | 'guest' | 'account';

type ApiCartItem = {
  id: string | number;
  product_id?: string;
  product_name?: string;
  name?: string;
  brand?: string | null;
  category?: string | { name?: string };
  price: number | string;
  original_price?: number | string;
  discount_percentage?: number | string;
  discounted_price?: number | string;
  discount_amount?: number | string;
  original_line_total?: number | string;
  quantity: number;
  image_url?: string | null;
  image?: string;
  product?: {
    id?: string;
    name?: string;
    image_url?: string | null;
    category?: {
      name?: string;
    };
  };
};

type ApiCartResponse = {
  cart_items?: ApiCartItem[];
  subtotal?: number;
  item_count?: number;
  message?: string;
};

function normalizeCartItems(data: ApiCartResponse): CartItem[] {
  if (!Array.isArray(data.cart_items)) return [];

  return data.cart_items.map((item) => {
    const category =
      typeof item.category === 'string'
        ? item.category
        : item.category?.name ||
          item.product?.category?.name ||
          item.brand ||
          'General';

    const resolvedProductId = item.product_id || item.product?.id;
    const effectivePrice = Number(item.discounted_price ?? item.price);
    const originalPrice = Number(item.original_price ?? effectivePrice);
    const discountPercentage = Number(item.discount_percentage ?? 0);

    return {
      id: String(item.id),
      productId: resolvedProductId ? String(resolvedProductId) : undefined,
      name: item.product_name || item.product?.name || item.name || 'Product',
      category,
      price: effectivePrice,
      originalPrice,
      discountPercentage,
      quantity: Number(item.quantity),
      image: item.image_url || item.product?.image_url || item.image || '',
    };
  });
}

export default function Page() {
  const router = useRouter();

  const [items, setItems] = useState<CartItem[]>([]);
  const [cartMode, setCartMode] = useState<CartMode>('loading');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [promoSuccess, setPromoSuccess] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState<
    'inside' | 'outside'
  >('inside');
  const [error, setError] = useState('');
  const [busyItemIds, setBusyItemIds] = useState<string[]>([]);

  // Load cart based on authentication.
  const loadCart = useCallback(async () => {
    try {
      setError('');

      const response = await fetch('/api/carts', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });

      let data: ApiCartResponse = await response.json();

      if (response.ok) {
        if (getCartItems().length > 0) {
          const syncResult = await syncGuestCartToServer();
          if (syncResult.syncedCount > 0) {
            const refreshedResponse = await fetch('/api/carts', {
              method: 'GET',
              cache: 'no-store',
              credentials: 'include',
            });
            if (refreshedResponse.ok) {
              data = await refreshedResponse.json();
            }
          }
        }
        setItems(normalizeCartItems(data));
        setCartMode('account');
        return;
      }

      // Use localStorage when the API identifies the visitor as a guest.
      if (response.status === 401) {
        setItems(getCartItems());
        setCartMode('guest');
        return;
      }

      throw new Error(data.message || 'Unable to load your cart.');
    } catch (err) {
      console.error('Cart loading error:', err);

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your cart. Please try again.',
      );

      setCartMode((current) => (current === 'loading' ? 'loading' : current));
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  // Listen for guest cart changes.
  useEffect(() => {
    const handleCartUpdate = () => {
      if (cartMode === 'guest') {
        setItems(getCartItems());
      }
    };

    window.addEventListener('freshmart-cart-updated', handleCartUpdate);

    return () => {
      window.removeEventListener('freshmart-cart-updated', handleCartUpdate);
    };
  }, [cartMode]);

  // Product calculations (product discounts applied first, promo code on discounted subtotal).
  const originalSubtotal = roundMoney(
    items.reduce(
      (sum, item) => sum + (item.originalPrice ?? item.price) * item.quantity,
      0,
    ),
  );

  const discountedSubtotal = roundMoney(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  );

  const productDiscountAmount = roundMoney(
    Math.max(0, originalSubtotal - discountedSubtotal),
  );

  const validatePromoWithServer = useCallback(
    async (
      rawCode: string,
      currentItems: CartItem[],
      currentMode: CartMode,
      silent = false,
    ) => {
      const normalized = normalizePromoCode(rawCode);
      if (!normalized) {
        if (!silent) {
          setPromoError('Please enter a promo code.');
          setPromoSuccess('');
        }
        return false;
      }

      if (currentItems.length === 0) {
        if (!silent) {
          setPromoError('Add items to your cart before applying a promo code.');
          setPromoSuccess('');
        }
        return false;
      }

      try {
        if (!silent) {
          setPromoLoading(true);
          setPromoError('');
          setPromoSuccess('');
        }

        const payload =
          currentMode === 'account'
            ? { code: normalized }
            : {
                code: normalized,
                items: currentItems.map((item) => ({
                  product_id: item.productId || item.id,
                  quantity: item.quantity,
                })),
              };

        const response = await fetch('/api/orders/validate-promo', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          const message = Array.isArray(data?.message)
            ? data.message.join(' ')
            : typeof data?.message === 'string'
              ? data.message
              : 'Invalid promo code.';
          setAppliedPromo(null);
          clearStoredPromoCode();
          if (!silent) {
            setPromoError(message);
            setPromoSuccess('');
          }
          return false;
        }

        setAppliedPromo({
          code: String(data.code),
          discount_percentage: Number(data.discount_percentage),
          eligible_subtotal: Number(data.eligible_subtotal),
          discount_amount: Number(data.discount_amount),
          message: String(data.message || `Promo code ${data.code} applied!`),
        });
        setStoredPromoCode(String(data.code));
        setPromoCode(String(data.code));
        setPromoError('');
        if (!silent) {
          setPromoSuccess(
            String(data.message || `Promo code ${data.code} applied!`),
          );
        }
        return true;
      } catch {
        if (!silent) {
          setPromoError('Unable to validate promo code right now.');
          setPromoSuccess('');
        }
        return false;
      } finally {
        if (!silent) {
          setPromoLoading(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    if (cartMode === 'loading' || items.length === 0) {
      return;
    }

    const codeToCheck = appliedPromo?.code || getStoredPromoCode();
    if (!codeToCheck) return;

    let active = true;
    const payload =
      cartMode === 'account'
        ? { code: codeToCheck }
        : {
            code: codeToCheck,
            items: items.map((item) => ({
              product_id: item.productId || item.id,
              quantity: item.quantity,
            })),
          };

    fetch('/api/orders/validate-promo', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
      .then(async (response) => {
        if (!active) return;
        const data = await response.json().catch(() => null);
        if (!response.ok || !data) {
          setAppliedPromo(null);
          clearStoredPromoCode();
          return;
        }
        setAppliedPromo({
          code: String(data.code),
          discount_percentage: Number(data.discount_percentage),
          eligible_subtotal: Number(data.eligible_subtotal),
          discount_amount: Number(data.discount_amount),
          message: String(data.message || `Promo code ${data.code} applied!`),
        });
        setStoredPromoCode(String(data.code));
        setPromoCode(String(data.code));
        setPromoError('');
      })
      .catch(() => {
        // Keep existing state on transient background re-validation error.
      });

    return () => {
      active = false;
    };
    // Re-validate promo when cart contents or mode change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartMode, discountedSubtotal, items.length]);

  const handleApplyPromo = async () => {
    const normalized = normalizePromoCode(promoCode);
    if (!normalized) {
      setPromoError('Please enter a promo code.');
      setPromoSuccess('');
      return;
    }
    if (appliedPromo && appliedPromo.code === normalized) {
      setPromoError(`Promo code ${normalized} is already applied.`);
      setPromoSuccess('');
      return;
    }
    await validatePromoWithServer(normalized, items, cartMode, false);
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError('');
    setPromoSuccess('');
    clearStoredPromoCode();
  };

  const promoDiscountAmount =
    items.length > 0 && appliedPromo
      ? roundMoney(
          discountedSubtotal * (appliedPromo.discount_percentage / 100),
        )
      : 0;

  const deliveryFee =
    items.length > 0 ? (deliveryLocation === 'inside' ? 60 : 100) : 0;

  const total = roundMoney(
    Math.max(0, discountedSubtotal - promoDiscountAmount + deliveryFee),
  );

  // Total quantity of all products.
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  // Checkout: only Firebase-authenticated customers can continue.
  const handleCheckout = () => {
    if (authLoading || !currentUser || items.length === 0) return;

    router.push('/checkout');
  };

  // Update quantity.
  const updateQuantity = async (id: string, amount: number) => {
    const currentItem = items.find((item) => item.id === id);

    if (!currentItem || busyItemIds.includes(id)) return;

    const newQuantity = currentItem.quantity + amount;

    if (newQuantity < 1) {
      await removeItem(id);
      return;
    }

    if (cartMode === 'guest') {
      const updated = updateCartQuantity(id, newQuantity);
      setItems(updated);
      triggerCartBounce();
      return;
    }

    if (cartMode !== 'account') return;

    try {
      setBusyItemIds((current) => [...current, id]);
      setError('');

      const response = await fetch('/api/carts', {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id,
          quantity: newQuantity,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          setItems(getCartItems());
          setCartMode('guest');
          return;
        }

        throw new Error(data.message || 'Unable to update quantity.');
      }

      await loadCart();
      window.dispatchEvent(new Event('freshmart-cart-updated'));
      triggerCartBounce();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update cart quantity.',
      );
    } finally {
      setBusyItemIds((current) => current.filter((itemId) => itemId !== id));
    }
  };

  // Remove item.
  const removeItem = async (id: string) => {
    if (busyItemIds.includes(id)) return;

    if (cartMode === 'guest') {
      const updated = removeFromCart(id);
      setItems(updated);
      return;
    }

    if (cartMode !== 'account') return;

    try {
      setBusyItemIds((current) => [...current, id]);
      setError('');

      const response = await fetch(`/api/carts?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          setItems(getCartItems());
          setCartMode('guest');
          return;
        }

        throw new Error(data.message || 'Unable to remove product.');
      }

      await loadCart();
      window.dispatchEvent(new Event('freshmart-cart-updated'));
      triggerCartBounce();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to remove product.',
      );
    } finally {
      setBusyItemIds((current) => current.filter((itemId) => itemId !== id));
    }
  };

  const checkoutDisabled = authLoading || !currentUser || items.length === 0;

  return (
    <main className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Page Heading */}
        <div className="mb-8">
          <div className="mb-4">
            <FloatingBreadcrumb
              items={[
                { label: 'Home', href: '/' },
                { label: 'Shopping Cart' },
              ]}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-text-heading">
                Shopping Cart
              </h1>
              <p className="mt-2 text-sm text-text-secondary">
                Review your items and get ready for checkout.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-card-surface px-4 py-3">
              <ShoppingCart size={19} className="text-brand-teal" />
              <span className="text-sm font-semibold text-text-heading">
                {totalItems} Items
              </span>
            </div>
          </div>
        </div>

        {/* Loading */}
        {cartMode === 'loading' ? (
          <div className="flex justify-center rounded-2xl border border-border-subtle bg-card-surface px-6 py-20">
            <GlobalLoader
              variant="inline"
              message="Loading your cart..."
            />
          </div>
        ) : (
          <>
            {/* Error */}
            {error && (
              <div className="mb-6 rounded-xl border border-error/20 bg-error-soft px-4 py-3 text-sm text-error">
                {error}
                <button
                  type="button"
                  onClick={loadCart}
                  className="ml-2 font-semibold underline"
                >
                  Try again
                </button>
              </div>
            )}

            {items.length > 0 ? (
              <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
                {/* Cart Items */}
                <section className="overflow-hidden rounded-2xl border border-border-subtle bg-card-surface lg:col-span-2">
                  <div className="flex items-center justify-between border-b border-border-subtle px-6 py-5">
                    <h2 className="font-bold text-text-heading">Cart Items</h2>
                    <span className="text-sm text-text-secondary">
                      {items.length} Products
                    </span>
                  </div>

                  <div className="divide-y divide-border-subtle px-6">
                    {items.map((item) => {
                      const targetProductId =
                        cartMode === 'guest'
                          ? (item.productId || item.id).trim()
                          : (item.productId || '').trim();
                      const productHref = targetProductId
                        ? `/products/${encodeURIComponent(targetProductId)}`
                        : null;

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-4">
                            {productHref ? (
                              <Link
                                href={productHref}
                                aria-label={`View details for ${item.name}`}
                                className="group/thumb block h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-page-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-teal"
                              >
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    className="h-full w-full object-cover transition-transform duration-300 group-hover/thumb:scale-105"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center transition-colors group-hover/thumb:bg-soft-aqua/40">
                                    <ShoppingBag
                                      size={25}
                                      className="text-text-secondary transition-colors group-hover/thumb:text-brand-teal"
                                    />
                                  </div>
                                )}
                              </Link>
                            ) : item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                className="h-20 w-20 shrink-0 rounded-xl bg-page-bg object-cover"
                              />
                            ) : (
                              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-page-bg">
                                <ShoppingBag
                                  size={25}
                                  className="text-text-secondary"
                                />
                              </div>
                            )}

                            <div className="min-w-0">
                              <p className="mb-1 text-xs text-text-secondary">
                                {item.category}
                              </p>
                              {productHref ? (
                                <Link
                                  href={productHref}
                                  className="inline-block cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-teal"
                                >
                                  <h3 className="font-semibold text-text-heading transition-colors hover:text-brand-teal hover:underline hover:underline-offset-2">
                                    {item.name}
                                  </h3>
                                </Link>
                              ) : (
                                <h3 className="font-semibold text-text-heading">
                                  {item.name}
                                </h3>
                              )}
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                                <span className="font-semibold text-brand-teal">
                                  ৳{item.price}
                                </span>
                                {(item.discountPercentage ?? 0) > 0 &&
                                  (item.originalPrice ?? item.price) > item.price && (
                                    <>
                                      <span className="text-xs text-text-secondary line-through">
                                        ৳{item.originalPrice}
                                      </span>
                                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600">
                                        {formatDiscountPercent(item.discountPercentage)}% OFF
                                      </span>
                                    </>
                                  )}
                                <span className="font-normal text-text-secondary">
                                  / unit
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-4 sm:justify-end">
                            <QuantitySpring
                              compact
                              value={item.quantity}
                              min={0}
                              disabled={busyItemIds.includes(item.id)}
                              onDecrement={() => updateQuantity(item.id, -1)}
                              onIncrement={() => updateQuantity(item.id, 1)}
                            />

                            <PriceFlip
                              value={item.price * item.quantity}
                              className="w-20 justify-end text-right font-bold text-text-heading"
                            />

                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              disabled={busyItemIds.includes(item.id)}
                              aria-label={`Remove ${item.name}`}
                              className="rounded-lg p-2 text-text-secondary transition hover:bg-error-soft hover:text-error disabled:opacity-40"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-border-subtle px-6 py-5">
                    <Link
                      href="/products"
                      className="inline-flex items-center gap-2 text-sm font-semibold text-brand-teal transition hover:text-brand-teal-hover"
                    >
                      <ArrowLeft size={17} />
                      Continue Shopping
                    </Link>
                  </div>
                </section>

                {/* Order Summary */}
                <aside className="rounded-2xl border border-border-subtle bg-card-surface p-6">
                  <h2 className="mb-6 text-lg font-bold text-text-heading">
                    Order Summary
                  </h2>

                  <div className="space-y-3 border-b border-border-subtle pb-5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">
                        Subtotal ({totalItems} items)
                      </span>
                      <PriceFlip
                        value={originalSubtotal}
                        className="font-semibold text-text-heading"
                      />
                    </div>

                    {productDiscountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Product Discounts</span>
                        <span className="font-semibold">
                          -৳{productDiscountAmount.toLocaleString('en-BD')}
                        </span>
                      </div>
                    )}

                    {appliedPromo && (
                      <div className="flex justify-between text-emerald-700">
                        <span>
                          Promo ({appliedPromo.code} ·{' '}
                          {formatDiscountPercent(appliedPromo.discount_percentage)}% off)
                        </span>
                        <span className="font-semibold">
                          -৳{promoDiscountAmount.toLocaleString('en-BD')}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Delivery Location */}
                  <div className="border-b border-border-subtle py-5">
                    <h3 className="mb-3 text-sm font-semibold text-text-heading">
                      Delivery Location
                    </h3>

                    <div className="space-y-3">
                      <label
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
                          deliveryLocation === 'inside'
                            ? 'border-brand-teal bg-soft-aqua/50'
                            : 'border-border-subtle hover:border-brand-teal'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="deliveryLocation"
                            value="inside"
                            checked={deliveryLocation === 'inside'}
                            onChange={() => setDeliveryLocation('inside')}
                            className="h-4 w-4 accent-brand-teal"
                          />
                          <div>
                            <p className="text-sm font-semibold text-text-heading">
                              Inside Dhaka
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">
                              Within Dhaka city
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-brand-teal">
                          ৳60
                        </span>
                      </label>

                      <label
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
                          deliveryLocation === 'outside'
                            ? 'border-brand-teal bg-soft-aqua/50'
                            : 'border-border-subtle hover:border-brand-teal'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="deliveryLocation"
                            value="outside"
                            checked={deliveryLocation === 'outside'}
                            onChange={() => setDeliveryLocation('outside')}
                            className="h-4 w-4 accent-brand-teal"
                          />
                          <div>
                            <p className="text-sm font-semibold text-text-heading">
                              Outside Dhaka
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">
                              Outside Dhaka city
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-brand-teal">
                          ৳100
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Delivery Fee */}
                  <div className="flex justify-between border-b border-border-subtle py-5 text-sm">
                    <span className="text-text-secondary">Delivery Fee</span>
                    <PriceFlip
                      value={deliveryFee}
                      className="font-semibold text-text-heading"
                    />
                  </div>

                  {/* Promo Code */}
                  <div className="border-b border-border-subtle py-5">
                    <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-text-heading">
                      <Tag size={16} className="text-brand-teal" />
                      Promo Code
                    </label>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) => {
                          setPromoCode(e.target.value);
                          if (promoError) setPromoError('');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleApplyPromo();
                          }
                        }}
                        placeholder="Enter code (e.g. ASHIK)"
                        className="min-w-0 flex-1 rounded-xl border border-border-subtle bg-page-bg px-3 py-3 text-sm uppercase text-text-body outline-none placeholder:normal-case placeholder:text-text-secondary focus:border-brand-teal"
                      />
                      <button
                        type="button"
                        onClick={() => void handleApplyPromo()}
                        disabled={promoLoading}
                        className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-soft-aqua px-4 text-sm font-semibold text-brand-teal transition hover:bg-soft-aqua/80 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {promoLoading ? (
                          <Loader2 size={15} className="animate-spin" />
                        ) : (
                          'Apply'
                        )}
                      </button>
                    </div>

                    {appliedPromo && (
                      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                        <span className="flex items-center gap-1.5 font-semibold">
                          <CheckCircle2 size={14} className="shrink-0" />
                          {appliedPromo.code} ({formatDiscountPercent(appliedPromo.discount_percentage)}% off) applied
                        </span>
                        <button
                          type="button"
                          onClick={handleRemovePromo}
                          aria-label={`Remove promo code ${appliedPromo.code}`}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 font-bold text-rose-600 transition hover:bg-rose-50"
                        >
                          <X size={13} />
                          Remove
                        </button>
                      </div>
                    )}

                    {promoError && (
                      <p role="alert" className="mt-2 text-xs font-medium text-error">
                        {promoError}
                      </p>
                    )}

                    {!promoError && promoSuccess && !appliedPromo && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">
                        {promoSuccess}
                      </p>
                    )}
                  </div>

                  {/* Total */}
                  <div className="pt-5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-text-heading">
                        Total Amount
                      </span>
                      <PriceFlip
                        value={total}
                        className="text-2xl font-bold text-brand-teal"
                      />
                    </div>

                    <MagneticElement strength={0.14} maxOffset={5} className="mt-6 w-full">
                      <motion.button
                        type="button"
                        whileTap={checkoutDisabled ? undefined : { scale: 0.97 }}
                        transition={SPRING_TACTILE}
                        onClick={handleCheckout}
                        disabled={checkoutDisabled}
                        aria-disabled={checkoutDisabled}
                        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-teal py-4 font-semibold text-white shadow-[0_8px_22px_var(--shadow-teal)] transition hover:bg-brand-teal-hover hover:shadow-[0_12px_28px_var(--shadow-teal-lg)] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Proceed to Checkout
                        <ArrowRight size={18} />
                      </motion.button>
                    </MagneticElement>

                    {!authLoading && !currentUser && (
                      <p className="mt-3 text-center text-sm font-medium text-error">
                        Please log in to proceed to checkout.{' '}
                        <Link
                          href="/login?redirect=%2Fcheckout"
                          className="font-bold text-brand-teal underline underline-offset-2"
                        >
                          Log in
                        </Link>
                      </p>
                    )}

                    <p className="mt-4 text-center text-xs leading-5 text-text-secondary">
                      Delivery charges are calculated based on your selected
                      location.
                    </p>
                  </div>
                </aside>
              </div>
            ) : (
              /* Empty Cart */
              <InteractiveEmptyState
                icon={<ShoppingBag size={36} />}
                title="Your cart is empty"
                description="Looks like you haven't added anything to your cart yet. Explore our fresh products and find something you love."
                className="py-20"
                action={
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-6 py-3 font-semibold text-white shadow-[0_8px_20px_var(--shadow-teal)] transition hover:bg-brand-teal-hover"
                  >
                    Start Shopping
                    <ArrowRight size={18} />
                  </Link>
                }
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
