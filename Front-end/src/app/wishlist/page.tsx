'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Heart,
  ShoppingCart,
  Trash2,
  ArrowRight,
  Search,
  ShoppingBag,
  Check,
  ArrowLeft,
} from 'lucide-react';

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  oldPrice?: number;
  image: string;
  inStock: boolean;
};

const initialWishlist: Product[] = [
  {
    id: 1,
    name: 'Fresh Red Apples',
    category: 'Fresh Fruits',
    price: 220,
    oldPrice: 260,
    image:
      'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=600&q=85',
    inStock: true,
  },
  {
    id: 2,
    name: 'Organic Fresh Milk',
    category: 'Dairy Products',
    price: 95,
    image:
      'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=600&q=85',
    inStock: true,
  },
  {
    id: 3,
    name: 'Fresh Green Broccoli',
    category: 'Vegetables',
    price: 80,
    oldPrice: 100,
    image:
      'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=600&q=85',
    inStock: true,
  },
  {
    id: 4,
    name: 'Natural Orange Juice',
    category: 'Beverages',
    price: 150,
    image:
      'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=600&q=85',
    inStock: false,
  },
];

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState(initialWishlist);
  const [search, setSearch] = useState('');
  const [addedItems, setAddedItems] = useState<number[]>([]);

  const filteredWishlist = useMemo(
    () =>
      wishlist.filter((product) =>
        product.name.toLowerCase().includes(search.toLowerCase()),
      ),
    [wishlist, search],
  );

  const removeItem = (id: number) => {
    setWishlist((prev) => prev.filter((item) => item.id !== id));
    setAddedItems((prev) => prev.filter((item) => item !== id));
  };

  const addToCart = (id: number) => {
    setAddedItems((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const totalValue = wishlist.reduce(
    (total, product) => total + product.price,
    0,
  );

  return (
    <main className="min-h-screen bg-page-bg">
      {/* Page Header */}
      <section className="border-b border-border-subtle bg-card-surface">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            href="/products"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-teal transition hover:text-brand-teal-hover"
          >
            <ArrowLeft size={17} />
            Continue shopping
          </Link>

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-soft-aqua text-brand-teal">
                  <Heart size={23} />
                </div>

                <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-teal">
                  Your favorites
                </p>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-text-heading sm:text-4xl">
                My Wishlist
              </h1>

              <p className="mt-2 text-sm text-text-secondary">
                Keep track of the products you love.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-page-bg px-5 py-4">
              <Heart size={20} className="text-brand-teal" />

              <div>
                <p className="text-2xl font-extrabold text-text-heading">
                  {wishlist.length}
                </p>
                <p className="text-xs font-medium text-text-secondary">
                  Saved products
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Wishlist Content */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {wishlist.length > 0 ? (
          <>
            {/* Toolbar */}
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-text-heading">
                  Saved items
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  {wishlist.length} products in your wishlist
                </p>
              </div>

              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search wishlist..."
                  className="h-11 w-full rounded-xl border border-border-subtle bg-card-surface pl-11 pr-4 text-sm text-text-body outline-none transition placeholder:text-text-secondary focus:border-brand-teal focus:ring-4 focus:ring-brand-teal/15"
                />
              </div>
            </div>

            {/* Product Grid */}
            {filteredWishlist.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredWishlist.map((product) => (
                  <article
                    key={product.id}
                    className="group overflow-hidden rounded-2xl border border-border-subtle bg-card-surface transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[0_12px_28px_var(--shadow-brand)]"
                  >
                    {/* Product Image */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-page-bg">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />

                      {/* Stock Status */}
                      <span
                        className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${
                          product.inStock
                            ? 'bg-soft-aqua text-text-heading'
                            : 'bg-card-surface text-text-secondary'
                        }`}
                      >
                        {product.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-card-surface text-text-secondary shadow-sm transition hover:bg-error-soft hover:text-error"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>

                    {/* Product Details */}
                    <div className="p-5">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
                        {product.category}
                      </p>

                      <h3 className="min-h-12 text-base font-bold text-text-heading transition hover:text-brand-teal">
                        {product.name}
                      </h3>

                      {/* Price */}
                      <div className="mt-3 flex items-center gap-2">
                        <span className="text-xl font-extrabold text-text-heading">
                          ৳{product.price}
                        </span>

                        {product.oldPrice && (
                          <span className="text-sm text-text-secondary line-through">
                            ৳{product.oldPrice}
                          </span>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="mt-5 flex gap-2">
                        <button
                          type="button"
                          disabled={!product.inStock}
                          onClick={() => addToCart(product.id)}
                          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-teal text-sm font-bold text-white transition hover:bg-brand-teal-hover disabled:cursor-not-allowed disabled:bg-border-subtle disabled:text-text-secondary"
                        >
                          {addedItems.includes(product.id) ? (
                            <>
                              <Check size={17} />
                              Added
                            </>
                          ) : (
                            <>
                              <ShoppingCart size={17} />
                              Add to Cart
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => removeItem(product.id)}
                          aria-label="Remove from wishlist"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle text-text-secondary transition hover:border-error-border hover:bg-error-soft hover:text-error"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-border-subtle bg-card-surface py-16 text-center">
                <Search size={32} className="mx-auto text-text-secondary" />
                <h3 className="mt-4 text-lg font-bold text-text-heading">
                  No products found
                </h3>
                <p className="mt-2 text-sm text-text-secondary">
                  Try searching with a different product name.
                </p>
              </div>
            )}

            {/* Wishlist Summary */}
            <div className="mt-10 flex flex-col justify-between gap-5 rounded-2xl border border-border-subtle bg-card-surface p-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-text-secondary">
                  Total wishlist value
                </p>

                <h3 className="mt-1 text-2xl font-extrabold text-text-heading">
                  ৳{totalValue.toLocaleString('en-BD')}
                </h3>
              </div>

              <Link
                href="/products"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-teal px-6 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
              >
                Explore more products
                <ArrowRight size={17} />
              </Link>
            </div>
          </>
        ) : (
          /* Empty Wishlist */
          <div className="flex min-h-[450px] flex-col items-center justify-center rounded-2xl border border-border-subtle bg-card-surface px-5 py-16 text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-soft-aqua">
              <Heart size={42} className="text-brand-teal" />
            </div>

            <h2 className="mt-7 text-2xl font-extrabold text-text-heading">
              Your wishlist is empty
            </h2>

            <p className="mt-3 max-w-sm text-sm leading-6 text-text-secondary">
              You haven't saved any products yet. Explore our collection and add
              your favorite items here.
            </p>

            <Link
              href="/products"
              className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-teal px-7 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
            >
              <ShoppingBag size={18} />
              Explore Products
            </Link>
          </div>
        )}
      </section>
    </main>
  );
}
