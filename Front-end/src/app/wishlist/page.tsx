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
    <main className="min-h-screen bg-[#f5fbfc]">
      {/* Page Header */}
      <section className="border-b border-[#d4ecfa] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            href="/products"
            className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0b6fd0] transition hover:text-[#062867]"
          >
            <ArrowLeft size={17} />
            Continue shopping
          </Link>

          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf7fd] text-[#0b6fd0]">
                  <Heart size={23} />
                </div>

                <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#0b6fd0]">
                  Your favorites
                </p>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-[#041d4d] sm:text-4xl">
                My Wishlist
              </h1>

              <p className="mt-2 text-sm text-[#8ca5b8]">
                Keep track of the products you love.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#d4ecfa] bg-[#f5fbfc] px-5 py-4">
              <Heart size={20} className="text-[#0b6fd0]" />

              <div>
                <p className="text-2xl font-extrabold text-[#041d4d]">
                  {wishlist.length}
                </p>
                <p className="text-xs font-medium text-[#8ca5b8]">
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
                <h2 className="text-lg font-bold text-[#041d4d]">
                  Saved items
                </h2>
                <p className="mt-1 text-sm text-[#8ca5b8]">
                  {wishlist.length} products in your wishlist
                </p>
              </div>

              <div className="relative w-full sm:max-w-xs">
                <Search
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8ca5b8]"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search wishlist..."
                  className="h-11 w-full rounded-xl border border-[#d4ecfa] bg-white pl-11 pr-4 text-sm text-[#041d4d] outline-none transition placeholder:text-[#8ca5b8] focus:border-[#0b6fd0] focus:ring-4 focus:ring-[#0b6fd0]/10"
                />
              </div>
            </div>

            {/* Product Grid */}
            {filteredWishlist.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filteredWishlist.map((product) => (
                  <article
                    key={product.id}
                    className="group overflow-hidden rounded-2xl border border-[#d4ecfa] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-[#041d4d]/5"
                  >
                    {/* Product Image */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#edf7fd]">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />

                      {/* Stock Status */}
                      <span
                        className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${
                          product.inStock
                            ? 'bg-white text-[#0b6fd0]'
                            : 'bg-white text-[#8ca5b8]'
                        }`}
                      >
                        {product.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        aria-label={`Remove ${product.name} from wishlist`}
                        className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#64728b] shadow-sm transition hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>

                    {/* Product Details */}
                    <div className="p-5">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8ca5b8]">
                        {product.category}
                      </p>

                      <h3 className="min-h-12 text-base font-bold text-[#041d4d] transition hover:text-[#0b6fd0]">
                        {product.name}
                      </h3>

                      {/* Price */}
                      <div className="mt-3 flex items-center gap-2">
                        <span className="text-xl font-extrabold text-[#041d4d]">
                          ৳{product.price}
                        </span>

                        {product.oldPrice && (
                          <span className="text-sm text-[#8ca5b8] line-through">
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
                          className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#0b6fd0] text-sm font-bold text-white transition hover:bg-[#1a86eb] disabled:cursor-not-allowed disabled:bg-[#d4ecfa] disabled:text-[#8ca5b8]"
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
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#d4ecfa] text-[#8ca5b8] transition hover:border-red-200 hover:bg-red-50 hover:text-red-500"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#d4ecfa] bg-white py-16 text-center">
                <Search size={32} className="mx-auto text-[#8ca5b8]" />
                <h3 className="mt-4 text-lg font-bold text-[#041d4d]">
                  No products found
                </h3>
                <p className="mt-2 text-sm text-[#8ca5b8]">
                  Try searching with a different product name.
                </p>
              </div>
            )}

            {/* Wishlist Summary */}
            <div className="mt-10 flex flex-col justify-between gap-5 rounded-2xl border border-[#d4ecfa] bg-white p-6 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-medium text-[#8ca5b8]">
                  Total wishlist value
                </p>

                <h3 className="mt-1 text-2xl font-extrabold text-[#041d4d]">
                  ৳{totalValue.toLocaleString('en-BD')}
                </h3>
              </div>

              <Link
                href="/products"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0b6fd0] px-6 text-sm font-bold text-white transition hover:bg-[#1a86eb]"
              >
                Explore more products
                <ArrowRight size={17} />
              </Link>
            </div>
          </>
        ) : (
          /* Empty Wishlist */
          <div className="flex min-h-[450px] flex-col items-center justify-center rounded-2xl border border-[#d4ecfa] bg-white px-5 py-16 text-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#edf7fd]">
              <Heart size={42} className="text-[#0b6fd0]" />
            </div>

            <h2 className="mt-7 text-2xl font-extrabold text-[#041d4d]">
              Your wishlist is empty
            </h2>

            <p className="mt-3 max-w-sm text-sm leading-6 text-[#8ca5b8]">
              You haven't saved any products yet. Explore our collection and add
              your favorite items here.
            </p>

            <Link
              href="/products"
              className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0b6fd0] px-7 text-sm font-bold text-white transition hover:bg-[#1a86eb]"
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
