'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Package,
  ShoppingBag,
  X,
  ShoppingCart,
  Check,
  Eye,
} from 'lucide-react';

import { addToCart } from '@/lib/cart';
import { formatBDT, getProductDiscountInfo } from '@/lib/discount';
import { useWishlist } from '@/lib/wishlist';
import { notify } from '@/components/ui/ToastProvider';
import CircularDiscountBadge from '@/components/ui/CircularDiscountBadge';
import { triggerCartFlight } from '@/components/motion/CartFlightProvider';
import {
  FloatingBreadcrumb,
  ImageReveal,
  InteractiveEmptyState,
  LiquidHeartButton,
  PriceFlip,
  SkeletonHandoff,
  TiltCard,
} from '@/components/motion/MotionPrimitives';
import QuickViewModal from '@/components/motion/QuickViewModal';
import GlobalLoader from '@/components/ui/GlobalLoader';

type Product = {
  id: string;
  name: string;
  brand?: string | null;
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

type SortOption = 'default' | 'price-low' | 'price-high' | 'name';

function ProductsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.get('search') || searchParams.get('q') || '';
  const urlCategory = searchParams.get('category') || '';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(urlSearch);
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [addingProductId, setAddingProductId] = useState<string | null>(null);
  const [cartError, setCartError] = useState('');
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const wishlist = useWishlist();

  // Keep search state synced when navigating from the navbar or direct URL
  useEffect(() => {
    setSearch(urlSearch);
  }, [urlSearch]);

  const handleClearSearch = () => {
    setSearch('');
    const next = urlCategory
      ? `/products?category=${encodeURIComponent(urlCategory)}`
      : '/products';
    router.replace(next, { scroll: false });
  };

  const handleClearCategory = () => {
    const trimmed = search.trim();
    const next = trimmed
      ? `/products?search=${encodeURIComponent(trimmed)}`
      : '/products';
    router.replace(next, { scroll: false });
  };

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await fetch('/api/products', {
          cache: 'no-store',
        });

        if (!response.ok) {
          throw new Error('Unable to load products.');
        }

        const result = await response.json();

        const productList: Product[] = Array.isArray(result)
          ? result
          : Array.isArray(result?.data)
            ? result.data
            : [];

        setProducts(productList);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Something went wrong while loading products.',
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const handleAddToCart = async (
    product: Product,
    sourceEl?: HTMLElement | null,
  ) => {
    if (product.stock <= 0 || addingProductId) return;

    try {
      setAddingProductId(product.id);
      setCartError('');

      const response = await fetch('/api/carts', {
        method: 'POST',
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

        // Guest user: save the product in localStorage.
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
            category: product.category?.name || 'General',
            price: discountInfo.discountedPrice,
            originalPrice: discountInfo.originalPrice,
            discountPercentage: discountInfo.discountPercentage,
            image: product.image_url || '',
          });
        } else {
          throw new Error(
            typeof message === 'string'
              ? message
              : 'Unable to add product to cart.',
          );
        }
      } else {
        // Logged-in user: cart is saved in PostgreSQL.
        window.dispatchEvent(new Event('freshmart-cart-updated'));
      }

      triggerCartFlight(sourceEl, product.image_url);
      setAddedProductId(product.id);

      setTimeout(() => {
        setAddedProductId((current) =>
          current === product.id ? null : current,
        );
      }, 1500);
    } catch (err) {
      setCartError(
        err instanceof Error
          ? err.message
          : 'Something went wrong while adding to cart.',
      );
    } finally {
      setAddingProductId(null);
    }
  };

  const activeCategoryName = useMemo(() => {
    if (!urlCategory) return '';
    return (
      products.find((p) => p.category?.id === urlCategory)?.category?.name || ''
    );
  }, [products, urlCategory]);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (urlCategory) {
      result = result.filter((product) => product.category?.id === urlCategory);
    }

    const searchValue = search.trim().toLowerCase();

    if (searchValue) {
      result = result.filter((product) => {
        const name = product.name?.toLowerCase() || '';
        const brand = product.brand?.toLowerCase() || '';
        const category = product.category?.name?.toLowerCase() || '';

        return (
          name.includes(searchValue) ||
          brand.includes(searchValue) ||
          category.includes(searchValue)
        );
      });
    }

    switch (sortBy) {
      case 'price-low':
        result.sort(
          (a, b) =>
            getProductDiscountInfo(a.price, a.discount_percentage).discountedPrice -
            getProductDiscountInfo(b.price, b.discount_percentage).discountedPrice,
        );
        break;

      case 'price-high':
        result.sort(
          (a, b) =>
            getProductDiscountInfo(b.price, b.discount_percentage).discountedPrice -
            getProductDiscountInfo(a.price, a.discount_percentage).discountedPrice,
        );
        break;

      case 'name':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;

      default:
        break;
    }

    return result;
  }, [products, search, sortBy, urlCategory]);

  return (
    <main className="min-h-screen bg-[#f5f7f1] pb-20">
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <div className="mb-5">
          <FloatingBreadcrumb
            items={[
              { label: 'Home', href: '/' },
              { label: 'Products', href: urlCategory ? '/products' : undefined },
              ...(activeCategoryName ? [{ label: activeCategoryName }] : []),
            ]}
          />
        </div>

        {/* Premium Page Heading */}
        <div className="relative mb-8 overflow-hidden rounded-2xl bg-[#153d2b] px-6 py-8 sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#7ba755]/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 right-1/4 h-64 w-64 rounded-full bg-[#a5c77b]/10 blur-3xl" />

          <div className="relative z-10">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#b7d59b] sm:text-xs">
              Explore the Market
            </p>

            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Fresh Finds<span className="text-[#a9cc7f]">.</span>
            </h1>

            <p className="mt-3 max-w-md text-sm leading-6 text-white/65">
              A considered selection of everyday essentials.
            </p>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#84917d]"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="h-12 w-full rounded-xl border border-[#e3e9dc] bg-white pl-11 pr-11 text-sm text-[#183b2a] outline-none transition-all placeholder:text-[#a0aa99] focus:border-[#7ba755] focus:ring-4 focus:ring-[#7ba755]/10"
            />

            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#84917d] transition-colors hover:text-[#183b2a]"
              >
                <X size={17} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 items-center gap-2 rounded-xl border border-[#e3e9dc] bg-white px-3 text-sm text-[#75816e]">
              <SlidersHorizontal size={16} />
              <span>Sort by</span>
            </div>

            <div className="relative flex-1 sm:flex-none">
              <ArrowUpDown
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#75816e]"
              />

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-11 w-full appearance-none rounded-xl border border-[#e3e9dc] bg-white pl-9 pr-8 text-sm font-medium text-[#183b2a] outline-none transition-colors focus:border-[#7ba755] sm:w-48"
              >
                <option value="default">Default</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Cart Error */}
        {cartError && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{cartError}</span>

            <button
              type="button"
              onClick={() => setCartError('')}
              aria-label="Dismiss error"
              className="shrink-0"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* Results Count */}
        {!loading && !error && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-[#84917d]">
              Showing{' '}
              <span className="font-semibold text-[#183b2a]">
                {filteredProducts.length}
              </span>{' '}
              products
              {activeCategoryName ? (
                <>
                  {' '}
                  in{' '}
                  <span className="font-semibold text-[#183b2a]">
                    {activeCategoryName}
                  </span>
                </>
              ) : null}
            </p>

            {urlCategory && (
              <button
                type="button"
                onClick={handleClearCategory}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e3e9dc] bg-white px-3 py-1 text-xs font-semibold text-[#183b2a] transition hover:border-[#7ba755]"
              >
                {activeCategoryName || 'Category filter'}
                <X size={13} />
              </button>
            )}
          </div>
        )}

        {/* Skeleton Handoff -> Error / Empty / Product Grid */}
        <SkeletonHandoff
          loading={loading}
          skeleton={
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-2xl border border-[#e8eee3] bg-white"
                >
                  <div className="aspect-square animate-pulse bg-[#e9eee4]" />

                  <div className="space-y-3 p-3">
                    <div className="h-2 w-1/3 animate-pulse rounded bg-[#e9eee4]" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-[#e9eee4]" />
                    <div className="h-6 w-1/2 animate-pulse rounded bg-[#e9eee4]" />
                  </div>
                </div>
              ))}
            </div>
          }
        >
          {/* Error State */}
          {error && (
            <div className="rounded-2xl border border-red-100 bg-white px-6 py-16 text-center">
              <Package size={36} className="mx-auto mb-4 text-red-300" />

              <h3 className="text-lg font-semibold text-[#183b2a]">
                Unable to load products
              </h3>

              <p className="mt-2 text-sm text-[#84917d]">{error}</p>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-5 rounded-lg bg-[#183b2a] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#7ba755]"
              >
                Try again
              </button>
            </div>
          )}

          {/* Empty State */}
          {!error && filteredProducts.length === 0 && (
            <InteractiveEmptyState
              icon={<ShoppingBag size={34} />}
              title="No products found"
              description="Try searching with a different product name or clearing your active filters."
              action={
                (search || urlCategory) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      router.replace('/products', { scroll: false });
                    }}
                    className="cursor-pointer rounded-full bg-brand-teal px-5 py-2.5 text-xs font-bold text-white transition hover:bg-brand-teal-hover"
                  >
                    Clear Filters
                  </button>
                )
              }
            />
          )}

          {/* Product Grid */}
          {!error && filteredProducts.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {filteredProducts.map((product) => {
                const wished = wishlist.has(product.id);
                const discountInfo = getProductDiscountInfo(
                  product.price,
                  product.discount_percentage,
                );
                return (
                  <TiltCard key={product.id} maxTilt={5} className="rounded-2xl">
                    <article className="group relative flex h-full min-w-0 flex-col rounded-2xl border border-[#e8eee3] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#cbdcbd] hover:shadow-[0_15px_35px_rgba(24,59,42,0.09)]">
                      {/* Circular Discount Sticker */}
                      <CircularDiscountBadge
                        discountPercentage={discountInfo.discountPercentage}
                        size="md"
                      />

                      {/* Product Image */}
                      <div className="relative aspect-square overflow-hidden rounded-t-2xl bg-[#edf1e9]">
                        <Link
                          href={`/products/${product.id}`}
                          className="group/image relative block h-full w-full"
                        >
                          <ImageReveal
                            src={product.image_url}
                            alt={product.name}
                            className={`absolute inset-0 h-full w-full object-cover transition-all duration-700 ${
                              product.secondary_img_url
                                ? 'opacity-100 group-hover/image:scale-105 group-hover/image:opacity-0'
                                : 'group-hover/image:scale-105'
                            }`}
                            fallback={<Package size={38} className="text-[#a9bb9a]" />}
                          />

                          {product.secondary_img_url && (
                            <img
                              src={product.secondary_img_url}
                              alt={`${product.name} alternate view`}
                              loading="lazy"
                              className="absolute inset-0 h-full w-full scale-100 object-cover opacity-0 transition-all duration-700 group-hover/image:scale-105 group-hover/image:opacity-100"
                            />
                          )}
                        </Link>

                        {/* Stock Badge */}
                        <div
                          className={`pointer-events-none absolute ${
                            discountInfo.hasDiscount
                              ? 'bottom-3 left-2.5 sm:bottom-3.5 sm:left-3'
                              : 'left-2.5 top-2.5 sm:left-3 sm:top-3'
                          } rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wide backdrop-blur-md sm:text-[10px] ${
                            product.stock > 0
                              ? 'bg-white/85 text-[#477b3d]'
                              : 'bg-red-50/90 text-red-600'
                          }`}
                        >
                          {product.stock > 0 ? 'Available' : 'Out of stock'}
                        </div>

                        {/* Wishlist & Quick View */}
                        <div className="absolute right-2.5 top-2.5 z-10 flex flex-col gap-1.5 sm:right-3 sm:top-3">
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
                      </div>

                      {/* Product Information */}
                      <div className="relative z-10 -mt-2 flex flex-1 flex-col gap-2.5 rounded-b-2xl rounded-t-[16px] border-t border-white/60 bg-white/90 px-3 pb-3 pt-2.5 backdrop-blur-xl sm:px-4 sm:pb-3.5 sm:pt-3">
                        <div>
                          <p className="mb-1 truncate text-[9px] font-semibold uppercase tracking-[0.12em] text-[#819276]">
                            {product.brand || 'FreshMart Selection'}
                          </p>

                          <div className="flex items-center justify-between gap-2">
                            <Link
                              href={`/products/${product.id}`}
                              className="min-w-0 flex-1"
                            >
                              <h3 className="truncate text-[13px] font-semibold text-[#183b2a] transition-colors hover:text-[#689448] sm:text-sm">
                                {product.name}
                              </h3>
                            </Link>

                            <span className="shrink-0 whitespace-nowrap text-[10px] font-medium text-[#8a9683] sm:text-xs">
                              Per {product.unit}
                            </span>
                          </div>
                        </div>

                        {/* Price and Add to Cart */}
                        <div className="mt-auto flex flex-col items-stretch gap-2 border-t border-[#e8eee3] pt-2.5 md:flex-row md:items-center md:justify-between md:gap-2">
                          <div className="flex flex-wrap items-baseline gap-1.5 md:flex-col md:gap-0.5">
                            <PriceFlip
                              value={discountInfo.discountedPrice}
                              className="shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-[#183b2a] sm:text-lg xl:text-xl"
                            />
                            {discountInfo.hasDiscount && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-medium text-[#8a9683] line-through">
                                  ৳{formatBDT(discountInfo.originalPrice)}
                                </span>
                                <span className="text-[10px] font-bold text-[#e11d48]">
                                  Save ৳{formatBDT(discountInfo.discountAmount)}
                                </span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            disabled={product.stock <= 0 || addingProductId !== null}
                            onClick={(e) => handleAddToCart(product, e.currentTarget)}
                            className={`flex h-9 w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold transition-all duration-300 active:scale-[0.96] sm:px-3 md:w-auto xl:px-4 xl:text-sm ${
                              product.stock <= 0
                                ? 'cursor-not-allowed bg-gray-200 text-gray-500'
                                : addingProductId === product.id
                                  ? 'cursor-wait bg-[#e8f2df] text-[#477b3d]'
                                  : addedProductId === product.id
                                    ? 'bg-[#e8f2df] text-[#477b3d]'
                                    : 'bg-[#183b2a] text-white hover:bg-[#7ba755]'
                            }`}
                          >
                            {product.stock <= 0 ? (
                              'Unavailable'
                            ) : addingProductId === product.id ? (
                              'Adding...'
                            ) : addedProductId === product.id ? (
                              <>
                                <Check size={14} className="shrink-0" />
                                Added
                              </>
                            ) : (
                              <>
                                <ShoppingCart size={14} className="shrink-0" />
                                Add to Cart
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  </TiltCard>
                );
              })}
            </div>
          )}
        </SkeletonHandoff>

        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
        />
      </section>
    </main>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-[70vh] items-center justify-center bg-[#f5f7f1]">
          <GlobalLoader variant="inline" message="Loading fresh products..." />
        </main>
      }
    >
      <ProductsContent />
    </Suspense>
  );
}
