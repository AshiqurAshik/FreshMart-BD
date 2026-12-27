'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Heart, ShoppingBag } from 'lucide-react';

type Product = {
  id: string;
  name: string;
  brand?: string | null;
  description?: string | null;
  image_url?: string | null;
  secondary_img_url?: string | null;
  price: number | string;
  stock: number;
  unit: string;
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
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const toggleWishlist = (id: string) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAddToCart = (id: string) => {
    if (!addedIds.includes(id)) {
      setAddedIds((prev) => [...prev, id]);

      setTimeout(() => {
        setAddedIds((prev) => prev.filter((item) => item !== id));
      }, 1500);
    }
  };

  const formatPrice = (price: number | string) =>
    `৳ ${Number(price).toLocaleString('en-BD')}`;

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

        <Link
          href="/products"
          className="group relative isolate inline-flex items-center gap-2 self-start overflow-hidden rounded-full border border-border-subtle bg-soft-aqua/50 px-5 py-2.5 text-sm font-bold text-brand-teal transition-[border-color,color,box-shadow] duration-300 ease-out hover:border-brand-teal-hover hover:text-white hover:shadow-[0_10px_24px_var(--shadow-teal)] active:scale-[0.97] sm:self-auto"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gradient-to-r from-brand-teal to-brand-teal-hover transition-transform duration-300 ease-out group-hover:scale-x-100"
          />
          <span>Shop All Products</span>
          <ArrowRight
            size={15}
            className="transition-transform duration-300 ease-out group-hover:translate-x-1"
          />
        </Link>
      </motion.div>

      {/* Loading */}
      {loading && (
        <div className="py-16 text-center text-sm font-semibold text-text-secondary">
          Loading products...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="py-16 text-center text-sm font-semibold text-error">
          {error}
        </div>
      )}

      {/* Empty */}
      {!loading && !error && products.length === 0 && (
        <div className="py-16 text-center text-sm font-semibold text-text-secondary">
          No products available right now.
        </div>
      )}

      {/* Product Grid */}
      {!loading && !error && products.length > 0 && (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {products.slice(0, 8).map((product) => {
            const isSaved = wishlist.includes(product.id);
            const isAdded = addedIds.includes(product.id);

            return (
              <motion.article
                key={product.id}
                variants={cardVariants}
                whileHover={{
                  y: -6,
                  transition: {
                    type: 'spring',
                    stiffness: 400,
                    damping: 25,
                  },
                }}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-card-surface shadow-[0_4px_20px_var(--shadow-brand)] transition-[border-color,box-shadow] duration-300 ease-out hover:border-brand-teal hover:shadow-[0_20px_38px_var(--shadow-brand-md)]"
              >
                {/* Product Image */}
                <div className="p-3 pb-0">
                  <div className="relative aspect-[4/3.8] w-full overflow-hidden rounded-xl bg-page-bg ring-1 ring-border-subtle">
                    <Link
                      href={`/products/${product.id}`}
                      className="relative block h-full w-full"
                    >
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          loading="lazy"
                          className={`h-full w-full object-cover transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            product.secondary_img_url
                              ? 'group-hover:scale-108 group-hover:opacity-0'
                              : 'group-hover:scale-105'
                          }`}
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-text-secondary">
                          No image available
                        </div>
                      )}

                      {product.secondary_img_url && (
                        <img
                          src={product.secondary_img_url}
                          alt={`${product.name} alternate view`}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full scale-100 object-cover opacity-0 transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:opacity-100"
                        />
                      )}
                    </Link>

                    {/* Product Badge */}
                    <div className="pointer-events-none absolute left-2.5 top-2.5">
                      <span className="rounded-full bg-text-heading/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-soft-aqua backdrop-blur-md">
                        {product.brand || 'Fresh'}
                      </span>
                    </div>

                    {/* Wishlist */}
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.8 }}
                      whileHover={{ scale: 1.08 }}
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={`Add ${product.name} to wishlist`}
                      className={`absolute right-2.5 top-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-colors duration-200 ${
                        isSaved
                          ? 'border-error-border bg-error-soft text-error'
                          : 'border-white/70 bg-card-surface/90 text-text-secondary hover:border-brand-teal hover:bg-card-surface hover:text-error'
                      }`}
                    >
                      <Heart
                        size={14}
                        className={isSaved ? 'fill-error' : ''}
                      />
                    </motion.button>

                    {/* Unit */}
                    <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-lg border border-border-subtle bg-card-surface/95 px-2.5 py-0.5 text-[11px] font-bold text-text-heading backdrop-blur-sm transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
                      {product.unit}
                    </span>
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
                    <span className="text-base font-black leading-none text-text-heading">
                      {formatPrice(product.price)}
                    </span>

                    <span className="mt-1 text-[10px] font-semibold leading-none text-brand-teal">
                      {product.stock > 0 ? 'Fresh stock' : 'Out of stock'}
                    </span>
                  </div>

                  {/* Add to Cart */}
                  <motion.button
                    type="button"
                    disabled={product.stock <= 0}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => handleAddToCart(product.id)}
                    aria-label={`Add ${product.name} to cart`}
                    className={`group/btn relative isolate inline-flex items-center gap-1.5 overflow-hidden rounded-full px-4 py-2 text-xs font-bold text-white transition-[transform,box-shadow] duration-300 ease-out ${
                      product.stock <= 0
                        ? 'cursor-not-allowed bg-gray-400'
                        : isAdded
                          ? 'bg-success shadow-[0_6px_16px_rgba(21,128,61,0.24)]'
                          : 'cursor-pointer bg-brand-teal shadow-[0_6px_16px_var(--shadow-teal)] hover:shadow-[0_10px_22px_var(--shadow-teal-lg)]'
                    }`}
                  >
                    {!isAdded && product.stock > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 origin-left scale-x-0 bg-brand-teal-hover transition-transform duration-300 ease-out group-hover/btn:scale-x-100"
                      />
                    )}

                    <AnimatePresence mode="wait" initial={false}>
                      {product.stock <= 0 ? (
                        <motion.span key="out">Out of Stock</motion.span>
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
              </motion.article>
            );
          })}
        </motion.div>
      )}
    </section>
  );
}
