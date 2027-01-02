'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Eye, Loader2, ShoppingBag } from 'lucide-react';
import { addToCart } from '@/lib/cart';
import { formatBDT, getProductDiscountInfo } from '@/lib/discount';
import { useWishlist } from '@/lib/wishlist';
import { notify } from '@/components/ui/ToastProvider';
import CircularDiscountBadge from '@/components/ui/CircularDiscountBadge';
import { triggerCartFlight } from '@/components/motion/CartFlightProvider';
import {
  ImageReveal,
  InteractiveEmptyState,
  LiquidHeartButton,
  MagneticElement,
  PriceFlip,
  SkeletonHandoff,
  TiltCard,
} from '@/components/motion/MotionPrimitives';
import QuickViewModal from '@/components/motion/QuickViewModal';

type Product = {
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

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 28, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: 'spring' as const,
      stiffness: 340,
      damping: 26,
      mass: 0.85,
    },
  },
};

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const wishlist = useWishlist();

  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);

        const response = await fetch('/api/products', {
          signal: controller.signal,
          cache: 'no-store',
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Failed to fetch products.');
        }

        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, []);

  const handleAddToCart = async (product: Product, sourceEl?: HTMLElement | null) => {
    if (product.stock <= 0 || addingId) return;

    try {
      setAddingId(product.id);

      const response = await fetch('/api/carts', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product_id: product.id,
          quantity: 1,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(result?.message)
          ? result.message.join(' ')
          : result?.message;

        // Guest visitor: use the existing local cart.
        if (
          response.status === 401 &&
          typeof message === 'string' &&
          message.toLowerCase().includes('please log in to add products')
        ) {
          const discountInfo = getProductDiscountInfo(
            product.price,
            product.discount_percentage,
          );
          addToCart({
            id: product.id,
            name: product.name,
            category: product.category?.name || product.brand || 'General',
            price: discountInfo.discountedPrice,
            originalPrice: discountInfo.originalPrice,
            discountPercentage: discountInfo.discountPercentage,
            image: product.image_url || '',
          });

          notify.success(`${product.name} added to your cart.`);
        } else {
          throw new Error(
            typeof message === 'string'
              ? message
              : 'Unable to add product to cart.',
          );
        }
      } else {
        // Logged-in user: saved in PostgreSQL via NestJS.
        // Notify navbar and cart listeners.
        window.dispatchEvent(new Event('freshmart-cart-updated'));

        notify.success(`${product.name} added to your cart.`);
      }

      triggerCartFlight(sourceEl, product.image_url);

      setAddedIds((prev) =>
        prev.includes(product.id) ? prev : [...prev, product.id],
      );

      setTimeout(() => {
        setAddedIds((prev) => prev.filter((item) => item !== product.id));
      }, 1500);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to add product to cart.',
      );
    } finally {
      setAddingId(null);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"
      >
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-teal">
            Handpicked For You
          </p>

          <h2 className="mt-1 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            Featured Products
          </h2>
        </div>

        <MagneticElement strength={0.18} maxOffset={5}>
          <Link
            href="/products"
            className="group relative isolate inline-flex items-center gap-2 self-start overflow-hidden rounded-full border border-border-subtle bg-soft-aqua/50 px-5 py-2.5 text-sm font-bold text-brand-teal transition-[border-color,color,box-shadow] duration-300 ease-out hover:border-brand-teal-hover hover:text-white hover:shadow-[0_10px_24px_var(--shadow-teal)] active:scale-[0.97] sm:self-auto"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gradient-to-r from-brand-teal to-brand-teal-hover transition-transform duration-300 ease-out group-hover:scale-x-100"
            />
            <span>View All Products</span>
            <ArrowRight
              size={15}
              className="transition-transform duration-300 ease-out group-hover:translate-x-1"
            />
          </Link>
        </MagneticElement>
      </motion.div>

      {/* Skeleton Handoff -> Error / Empty / Product Grid */}
      <SkeletonHandoff
        loading={loading}
        skeleton={
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-border-subtle bg-card-surface"
              >
                <div className="p-3 pb-0">
                  <div className="aspect-[4/3.8] animate-pulse rounded-xl bg-page-bg" />
                  <div className="space-y-2 px-1 pb-3.5 pt-3.5">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-page-bg" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-page-bg" />
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-border-subtle bg-page-bg px-4 py-3">
                  <div className="h-5 w-16 animate-pulse rounded bg-card-surface" />
                  <div className="h-8 w-24 animate-pulse rounded-full bg-card-surface" />
                </div>
              </div>
            ))}
          </div>
        }
      >
        {/* Error */}
        {error && (
          <div className="py-16 text-center text-sm font-semibold text-error">
            {error}
          </div>
        )}

        {/* Empty */}
        {!error && products.length === 0 && (
          <InteractiveEmptyState
            icon={<ShoppingBag size={32} />}
            title="No featured products yet"
            description="Check back shortly as new farm-fresh stock arrives."
          />
        )}

        {/* Product Grid */}
        {!error && products.length > 0 && (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4"
          >
            {products.slice(0, 4).map((product) => {
              const isAdded = addedIds.includes(product.id);
              const isAdding = addingId === product.id;
              const wished = wishlist.has(product.id);
              const discountInfo = getProductDiscountInfo(
                product.price,
                product.discount_percentage,
              );

              return (
                <motion.div key={product.id} variants={cardVariants} className="h-full">
                  <TiltCard maxTilt={5} className="rounded-2xl">
                    <article className="group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-card-surface shadow-[0_4px_20px_var(--shadow-brand)] transition-[border-color,box-shadow] duration-300 ease-out hover:border-brand-teal hover:shadow-[0_20px_38px_var(--shadow-brand-md)]">
                      {/* Product Image */}
                      <div className="p-3 pb-0">
                        <div className="relative">
                          <CircularDiscountBadge
                            discountPercentage={discountInfo.discountPercentage}
                            size="md"
                          />
                          <div className="relative aspect-[4/3.8] w-full overflow-hidden rounded-xl bg-page-bg ring-1 ring-border-subtle">
                          <Link
                            href={`/products/${product.id}`}
                            className="relative block h-full w-full"
                          >
                            <ImageReveal
                              src={product.image_url}
                              alt={product.name}
                              className={`h-full w-full object-cover transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                product.secondary_img_url
                                  ? 'group-hover:scale-108 group-hover:opacity-0'
                                  : 'group-hover:scale-105'
                              }`}
                              fallback={
                                <span className="text-xs text-text-secondary">
                                  No image available
                                </span>
                              }
                            />

                            {product.secondary_img_url && (
                              <img
                                src={product.secondary_img_url}
                                alt={`${product.name} alternate view`}
                                loading="lazy"
                                className="absolute inset-0 h-full w-full scale-100 object-cover opacity-0 transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:opacity-100"
                              />
                            )}
                          </Link>

                          {/* Product Brand Badge */}
                          <div
                            className={`pointer-events-none absolute ${
                              discountInfo.hasDiscount
                                ? 'bottom-2.5 right-2.5'
                                : 'left-2.5 top-2.5'
                            }`}
                          >
                            <span className="rounded-full bg-text-heading/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-soft-aqua backdrop-blur-md">
                              {product.brand || 'Fresh'}
                            </span>
                          </div>

                          {/* Wishlist Heart + Quick View */}
                          <div className="absolute right-2.5 top-2.5 z-10 flex flex-col gap-1.5">
                            <LiquidHeartButton
                              size="sm"
                              active={wished}
                              label={
                                wished
                                  ? `Remove ${product.name} from wishlist`
                                  : `Save ${product.name} to wishlist`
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
                            <button
                              type="button"
                              onClick={() => setQuickViewProduct(product)}
                              aria-label={`Quick view ${product.name}`}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-card-surface/95 text-text-heading opacity-90 shadow-sm backdrop-blur-md transition duration-200 hover:border-brand-teal hover:bg-brand-teal hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
                            >
                              <Eye size={14} />
                            </button>
                          </div>

                          {/* Unit */}
                          <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-lg border border-border-subtle bg-card-surface/95 px-2.5 py-0.5 text-[11px] font-bold text-text-heading backdrop-blur-sm transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
                            {product.unit}
                          </span>
                          </div>
                        </div>

                        {/* Product Name */}
                        <div className="px-1 pb-3.5 pt-3.5">
                          <Link href={`/products/${product.id}`} className="min-w-0">
                            <h3 className="truncate text-base font-extrabold text-text-heading transition-colors duration-200 group-hover:text-brand-teal">
                              {product.name}
                            </h3>
                          </Link>

                          {product.description && (
                            <p className="mt-1 truncate text-xs text-text-secondary">
                              {product.description}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="flex items-center justify-between gap-2 border-t border-border-subtle bg-page-bg px-4 py-3">
                        <div className="flex flex-col">
                          <div className="flex flex-wrap items-baseline gap-1.5">
                            <PriceFlip
                              value={discountInfo.discountedPrice}
                              prefix="৳ "
                              className="text-base font-black leading-none text-text-heading"
                            />
                            {discountInfo.hasDiscount && (
                              <span className="text-[11px] font-semibold leading-none text-text-secondary line-through">
                                ৳ {formatBDT(discountInfo.originalPrice)}
                              </span>
                            )}
                          </div>

                          {discountInfo.hasDiscount ? (
                            <span className="mt-1 text-[10px] font-bold leading-none text-[#e11d48]">
                              Save ৳{formatBDT(discountInfo.discountAmount)}
                            </span>
                          ) : (
                            <span className="mt-1 text-[10px] font-semibold leading-none text-brand-teal">
                              {product.stock > 0 ? 'Fresh stock' : 'Out of stock'}
                            </span>
                          )}
                        </div>

                        {/* Add to Cart */}
                        <motion.button
                          type="button"
                          disabled={product.stock <= 0 || isAdding}
                          whileTap={{ scale: 0.94 }}
                          onClick={(e) => handleAddToCart(product, e.currentTarget)}
                          aria-label={`Add ${product.name} to cart`}
                          className={`group/btn relative isolate inline-flex items-center gap-1.5 overflow-hidden rounded-full px-3 py-2 text-xs font-bold text-white transition-[transform,box-shadow] duration-300 ease-out sm:px-4 ${
                            product.stock <= 0
                              ? 'cursor-not-allowed bg-gray-400'
                              : isAdded
                                ? 'bg-success shadow-[0_6px_16px_rgba(21,128,61,0.24)]'
                                : 'cursor-pointer bg-brand-teal shadow-[0_6px_16px_var(--shadow-teal)] hover:shadow-[0_10px_22px_var(--shadow-teal-lg)] disabled:opacity-75'
                          }`}
                        >
                          {!isAdded && !isAdding && product.stock > 0 && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-0 -z-10 origin-left scale-x-0 bg-brand-teal-hover transition-transform duration-300 ease-out group-hover/btn:scale-x-100"
                            />
                          )}

                          <AnimatePresence mode="wait" initial={false}>
                            {product.stock <= 0 ? (
                              <motion.span key="out">Out of Stock</motion.span>
                            ) : isAdding ? (
                              <motion.span
                                key="adding"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.16 }}
                                className="inline-flex items-center gap-1.5"
                              >
                                <Loader2 size={13} className="animate-spin" />
                                <span>Adding...</span>
                              </motion.span>
                            ) : isAdded ? (
                              <motion.span
                                key="added"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.16 }}
                                className="inline-flex items-center gap-1.5"
                              >
                                <Check size={14} strokeWidth={2.75} />
                                <span>Added</span>
                              </motion.span>
                            ) : (
                              <motion.span
                                key="add"
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.16 }}
                                className="inline-flex items-center gap-1.5"
                              >
                                <ShoppingBag size={13} strokeWidth={2.4} />
                                <span>Add to Cart</span>
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      </div>
                    </article>
                  </TiltCard>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </SkeletonHandoff>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </section>
  );
}
