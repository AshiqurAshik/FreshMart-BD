'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  ShoppingCart,
  Truck,
  ShieldCheck,
  Package,
} from 'lucide-react';

import { getCartItems, replaceCartItems, type CartItem } from '@/lib/cart';
import { formatBDT, getProductDiscountInfo } from '@/lib/discount';
import { useWishlist } from '@/lib/wishlist';
import { notify } from '@/components/ui/ToastProvider';
import CircularDiscountBadge from '@/components/ui/CircularDiscountBadge';
import { triggerCartFlight } from '@/components/motion/CartFlightProvider';
import {
  FloatingBreadcrumb,
  ImageReveal,
  LiquidHeartButton,
  PriceFlip,
  ProgressButton,
  QuantitySpring,
  TiltCard,
} from '@/components/motion/MotionPrimitives';
import GlobalLoader from '@/components/ui/GlobalLoader';
import FoodPairingsSection from '@/components/ai/FoodPairingsSection';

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

type ProductDetailsPageProps = {
  params: Promise<{ slug: string }>;
};

export default function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  const [slug, setSlug] = useState('');
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState('');

  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [cartMessage, setCartMessage] = useState('');
  const [cartError, setCartError] = useState('');
  const wishlist = useWishlist();

  useEffect(() => {
    params.then((value) => setSlug(value.slug));
  }, [params]);

  useEffect(() => {
    if (!slug) return;

    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(`/api/products/${slug}`);

        if (!response.ok) {
          throw new Error('Unable to load this product.');
        }

        const data = await response.json();
        const productData = data.product ?? data.data ?? data;

        setProduct(productData);
        setSelectedImage(productData.image_url || '');
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Something went wrong while loading the product.',
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [slug]);

  const discountInfo = getProductDiscountInfo(
    product?.price,
    product?.discount_percentage,
  );
  const price = discountInfo.discountedPrice;
  const isOutOfStock = !product || product.stock <= 0;

  const decreaseQuantity = () => {
    setQuantity((current) => Math.max(1, current - 1));
  };

  const increaseQuantity = () => {
    if (!product) return;

    setQuantity((current) => Math.min(product.stock, current + 1));
  };

  const handleAddToCart = async (sourceEl?: HTMLElement | null) => {
    if (!product || isOutOfStock || adding) return;

    setAdding(true);
    setAdded(false);
    setCartMessage('');
    setCartError('');

    try {
      const response = await fetch('/api/carts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product_id: product.id,
          quantity,
        }),
      });

      const data = await response.json().catch(() => ({}));

      // Guest cart: save the product in localStorage.
      if (
        response.status === 401 &&
        data.message === 'Please log in to add products to your cart.'
      ) {
        const currentItems = getCartItems();

        const existingItem = currentItems.find(
          (item) => item.id === product.id,
        );

        let updatedItems: CartItem[];

        if (existingItem) {
          updatedItems = currentItems.map((item) =>
            item.id === product.id
              ? {
                  ...item,
                  quantity: Math.min(product.stock, item.quantity + quantity),
                }
              : item,
          );
        } else {
          updatedItems = [
            ...currentItems,
            {
              id: product.id,
              name: product.name,
              category: product.category?.name || 'General',
              price,
              originalPrice: discountInfo.originalPrice,
              discountPercentage: discountInfo.discountPercentage,
              quantity,
              image: product.image_url || '',
            },
          ];
        }

        replaceCartItems(updatedItems);
      } else if (!response.ok) {
        throw new Error(data.message || 'Unable to add this product.');
      } else {
        window.dispatchEvent(new Event('freshmart-cart-updated'));
      }

      triggerCartFlight(sourceEl, product.image_url);
      setAdded(true);
      setCartMessage('Product added to your cart successfully.');
    } catch (err) {
      setCartError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-page-bg">
        <GlobalLoader
          variant="full"
          message="Loading product details..."
        />
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen bg-page-bg px-4 py-20">
        <div className="mx-auto max-w-7xl text-center">
          <Package className="mx-auto mb-4 h-12 w-12 text-text-secondary" />

          <h1 className="text-2xl font-bold text-text-heading">
            Product not found
          </h1>

          <p className="mt-2 text-text-secondary">
            {error || 'This product may no longer be available.'}
          </p>

          <Link
            href="/products"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-teal px-6 py-3 font-semibold text-white transition hover:bg-brand-teal-hover"
          >
            <ArrowLeft size={18} />
            Back to Products
          </Link>
        </div>
      </main>
    );
  }

  const images = [product.image_url, product.secondary_img_url].filter(
    (image): image is string => Boolean(image),
  );

  return (
    <main className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Floating Breadcrumb */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <FloatingBreadcrumb
            items={[
              { label: 'Home', href: '/' },
              { label: 'Products', href: '/products' },
              ...(product.category?.name
                ? [
                    {
                      label: product.category.name,
                      href: `/categories/${product.category.id}`,
                    },
                  ]
                : []),
              { label: product.name },
            ]}
          />

          <Link
            href="/products"
            className="group inline-flex items-center gap-2 rounded-full border border-brand-teal/15 bg-card-surface py-1.5 pl-1.5 pr-4 text-xs font-semibold text-brand-teal shadow-sm transition-all duration-300 hover:-translate-x-0.5 hover:border-brand-teal hover:bg-brand-teal hover:text-white"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-soft-aqua transition-colors group-hover:bg-white/20">
              <ArrowLeft size={14} />
            </span>
            <span>Back</span>
          </Link>
        </div>

        {/* Product Details */}
        <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Product Images */}
          <div className="flex min-w-0 flex-col">
            <TiltCard maxTilt={4} glare={false} className="rounded-3xl">
              <div className="relative">
                <CircularDiscountBadge
                  discountPercentage={discountInfo.discountPercentage}
                  size="lg"
                />
                <div className="relative h-[420px] overflow-hidden rounded-3xl border border-border-subtle bg-card-surface sm:h-[500px] lg:h-[620px]">
                <ImageReveal
                  src={selectedImage}
                  alt={product.name}
                  loading="eager"
                  className="h-full w-full object-cover transition duration-700 hover:scale-105"
                  fallback={<Package className="h-20 w-20 text-text-secondary/40" />}
                />

                {product.stock > 0 && (
                  <div
                    className={`absolute ${
                      discountInfo.hasDiscount ? 'bottom-5 left-5' : 'left-5 top-5'
                    } rounded-full border border-white/50 bg-white/90 px-4 py-2 text-xs font-bold text-brand-teal shadow-sm backdrop-blur-md`}
                  >
                    Available
                  </div>
                )}

                {product.stock <= 0 && (
                  <div
                    className={`absolute ${
                      discountInfo.hasDiscount ? 'bottom-5 left-5' : 'left-5 top-5'
                    } rounded-full bg-red-500 px-4 py-2 text-xs font-bold text-white shadow-sm`}
                  >
                    Out of Stock
                  </div>
                )}

                <div className="absolute right-5 top-5 z-10">
                  <LiquidHeartButton
                    active={wishlist.has(product.id)}
                    label={
                      wishlist.has(product.id)
                        ? `Remove ${product.name} from wishlist`
                        : `Save ${product.name} to wishlist`
                    }
                    onToggle={() => {
                      const res = wishlist.toggle({
                        id: product.id,
                        name: product.name,
                        price,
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
            </TiltCard>

            {/* Image Thumbnails */}
            {images.length > 1 && (
              <div className="mt-4 flex gap-3">
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    onClick={() => setSelectedImage(image)}
                    className={`h-20 w-20 overflow-hidden rounded-xl border-2 transition-all duration-300 ${
                      selectedImage === image
                        ? 'border-brand-teal shadow-md'
                        : 'border-border-subtle hover:border-brand-aqua'
                    }`}
                  >
                    <img
                      src={image}
                      alt={`${product.name} view ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Information */}
          <div className="flex min-w-0 flex-col lg:min-h-[620px]">
            {/* Category */}
            {product.category?.name && (
              <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-brand-teal">
                {product.category.name}
              </p>
            )}

            {/* Product Name */}
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-text-heading sm:text-4xl">
              {product.name}
            </h1>

            {/* Brand */}
            {product.brand && (
              <p className="mt-3 text-base text-text-secondary">
                Brand:{' '}
                <span className="font-semibold text-text-heading">
                  {product.brand}
                </span>
              </p>
            )}

            {/* Price */}
            <div className="mt-7 border-b border-border-subtle pb-6">
              <div className="flex flex-wrap items-end gap-3">
                <PriceFlip
                  value={price}
                  className="text-4xl font-bold tracking-tight text-brand-teal"
                />

                {discountInfo.hasDiscount && (
                  <span className="pb-1 text-xl font-medium text-text-secondary line-through">
                    ৳{formatBDT(discountInfo.originalPrice)}
                  </span>
                )}

                <span className="pb-1 text-base text-text-secondary">
                  / {product.unit}
                </span>
              </div>

              {discountInfo.hasDiscount && (
                <p className="mt-2 text-sm font-bold text-[#e11d48]">
                  Save ৳{formatBDT(discountInfo.discountAmount)}
                </p>
              )}

              <div className="mt-3">
                {product.stock > 0 ? (
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-brand-teal">
                    <Check size={16} />
                    {product.stock} {product.unit} available
                  </span>
                ) : (
                  <span className="text-sm font-semibold text-red-500">
                    Currently unavailable
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="mt-6">
              <h2 className="mb-3 text-lg font-bold text-text-heading">
                Product Description
              </h2>

              <p className="whitespace-pre-line text-sm leading-7 text-text-secondary">
                {product.description ||
                  'No product description is available at the moment.'}
              </p>
            </div>

            {/* Quantity */}
            <div className="mt-8">
              <p className="mb-3 text-sm font-semibold text-text-heading">
                Quantity
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <QuantitySpring
                  value={quantity}
                  min={1}
                  max={Math.max(1, product.stock)}
                  disabled={isOutOfStock}
                  onDecrement={decreaseQuantity}
                  onIncrement={increaseQuantity}
                />

                <span className="inline-flex items-center gap-1.5 text-sm text-text-secondary">
                  <span>Total:</span>
                  <PriceFlip
                    value={price * quantity}
                    className="font-bold text-text-heading"
                  />
                </span>
              </div>
            </div>

            {/* Premium Add to Cart Button (Button to Progress + Flight) */}
            <div className="mt-7">
              <ProgressButton
                type="button"
                state={adding ? 'loading' : added ? 'success' : 'idle'}
                onClick={(e) => handleAddToCart(e.currentTarget)}
                disabled={isOutOfStock}
                loadingLabel="Adding to Cart..."
                successLabel="Added to Cart"
                idleContent={
                  <>
                    <ShoppingCart size={20} />
                    <span>Add to Cart</span>
                  </>
                }
                className="group h-14 w-full cursor-pointer rounded-2xl bg-gradient-to-r from-[#087F5B] via-[#07966E] to-[#0AA77B] px-6 text-base font-bold text-white shadow-[0_8px_24px_rgba(8,127,91,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_32px_rgba(8,127,91,0.32)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
              />

              {cartMessage && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-brand-teal/20 bg-soft-aqua p-3 text-sm text-brand-teal">
                  <span className="flex items-center gap-2">
                    <Check size={17} />
                    {cartMessage}
                  </span>

                  <Link
                    href="/cart"
                    className="shrink-0 font-bold underline underline-offset-4"
                  >
                    View Cart
                  </Link>
                </div>
              )}

              {cartError && (
                <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {cartError}
                </p>
              )}
            </div>

            {/* Benefits */}
            <div className="mt-auto grid grid-cols-1 gap-4 border-t border-border-subtle pt-7 sm:grid-cols-3 lg:pt-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
                  <Truck size={19} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-text-heading">
                    Fast Delivery
                  </p>
                  <p className="text-xs text-text-secondary">
                    At your doorstep
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
                  <ShieldCheck size={19} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-text-heading">
                    Quality Assured
                  </p>
                  <p className="text-xs text-text-secondary">
                    Trusted products
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
                  <ShoppingCart size={19} />
                </div>

                <div>
                  <p className="text-sm font-semibold text-text-heading">
                    Easy Shopping
                  </p>
                  <p className="text-xs text-text-secondary">Simple ordering</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <FoodPairingsSection productId={product.id} />
      </div>
    </main>
  );
}
