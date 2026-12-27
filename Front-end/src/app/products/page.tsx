'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  Search,
  SlidersHorizontal,
  ArrowUpDown,
  Package,
  Leaf,
  X,
} from 'lucide-react';

type Product = {
  id: string;
  name: string;
  brand?: string | null;
  image_url?: string | null;
  secondary_img_url?: string | null;
  price: number | string;
  stock: number;
  unit: string;
};

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');

  useEffect(() => {
    const controller = new AbortController();

    async function loadProducts() {
      try {
        const response = await fetch('/api/products', {
          cache: 'no-store',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Failed to load products.');
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error('Invalid products response.');
        }

        setProducts(data);
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => controller.abort();
  }, []);

  const filteredProducts = products
    .filter((product) =>
      `${product.name} ${product.brand || ''}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    )
    .sort((a, b) => {
      if (sort === 'price-low') {
        return Number(a.price) - Number(b.price);
      }

      if (sort === 'price-high') {
        return Number(b.price) - Number(a.price);
      }

      if (sort === 'name') {
        return a.name.localeCompare(b.name);
      }

      return 0;
    });

  return (
    <main className="min-h-screen bg-[#f7faf6] pb-20">
      {/* Header */}
      <section className="border-b border-[#e8eee6] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium text-[#23834d]">
                <Leaf size={16} />
                FreshMart BD / Shop
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-[#183c2b] sm:text-4xl">
                Explore Products
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-gray-500 sm:text-base">
                Discover fresh groceries and everyday essentials, carefully
                selected for your home.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[#f1f8f0] px-5 py-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#23834d]">
                <Package size={21} />
              </div>

              <div>
                <p className="text-2xl font-bold text-[#183c2b]">
                  {products.length}
                </p>
                <p className="text-xs text-gray-500">Available products</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {/* Search and Sort */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or brands..."
              className="h-12 w-full rounded-xl border border-[#e5ebe2] bg-white pl-11 pr-10 text-sm text-[#183c2b] outline-none transition focus:border-[#398c56] focus:ring-4 focus:ring-[#398c56]/10"
            />

            {search && (
              <button
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
              >
                <X size={17} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-12 items-center gap-2 rounded-xl border border-[#e5ebe2] bg-white px-4">
              <SlidersHorizontal size={17} className="text-[#398c56]" />
              <span className="text-sm font-medium text-gray-600">Sort by</span>
            </div>

            <div className="relative">
              <ArrowUpDown
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="h-12 appearance-none rounded-xl border border-[#e5ebe2] bg-white pl-9 pr-9 text-sm font-medium text-[#183c2b] outline-none focus:border-[#398c56]"
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Products Heading */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#183c2b]">All Products</h2>

            <p className="mt-1 text-xs text-gray-500">
              Showing {filteredProducts.length} products
            </p>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse overflow-hidden rounded-2xl bg-white"
              >
                <div className="aspect-square bg-gray-100" />
                <div className="space-y-3 p-4">
                  <div className="h-3 w-1/3 rounded bg-gray-100" />
                  <div className="h-4 w-3/4 rounded bg-gray-100" />
                  <div className="h-4 w-1/2 rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-2xl border border-red-100 bg-white py-16 text-center">
            <p className="font-medium text-red-500">{error}</p>

            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#23834d] px-5 py-2 text-sm text-white"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && filteredProducts.length === 0 && (
          <div className="rounded-2xl border border-[#e8eee6] bg-white py-20 text-center">
            <Package size={38} className="mx-auto text-gray-300" />

            <h3 className="mt-4 text-lg font-semibold text-[#183c2b]">
              No products found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Try another product name or search term.
            </p>
          </div>
        )}

        {/* Product Cards */}
        {!loading && !error && filteredProducts.length > 0 && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e9eee7] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#c9dfca] hover:shadow-[0_16px_40px_rgba(30,90,50,0.09)]"
              >
                {/* Product Image */}
                <Link
                  href={`/products/${product.id}`}
                  className="relative block aspect-square overflow-hidden bg-[#f3f7f1]"
                >
                  {product.image_url ? (
                    <>
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className={`h-full w-full object-cover transition-all duration-500 ${
                          product.secondary_img_url
                            ? 'group-hover:opacity-0'
                            : 'group-hover:scale-105'
                        }`}
                      />

                      {product.secondary_img_url && (
                        <img
                          src={product.secondary_img_url}
                          alt={product.name}
                          className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
                        />
                      )}
                    </>
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
                      <Package size={32} />
                      <span className="text-xs">No image available</span>
                    </div>
                  )}

                  <div className="absolute left-3 top-3">
                    <span
                      className={`rounded-full px-3 py-1.5 text-[10px] font-bold tracking-wide shadow-sm ${
                        product.stock > 0
                          ? 'bg-white/95 text-[#23834d]'
                          : 'bg-red-50 text-red-600'
                      }`}
                    >
                      {product.stock > 0 ? 'AVAILABLE' : 'SOLD OUT'}
                    </span>
                  </div>
                </Link>

                {/* Product Information */}
                <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                  <div className="mb-2 min-h-4">
                    {product.brand && (
                      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7c987e]">
                        {product.brand}
                      </p>
                    )}
                  </div>

                  <Link href={`/products/${product.id}`}>
                    <h3 className="line-clamp-2 min-h-11 text-sm font-semibold leading-5 text-[#183c2b] transition-colors group-hover:text-[#23834d] sm:text-base">
                      {product.name}
                    </h3>
                  </Link>

                  <p className="mt-1 text-xs text-gray-400">{product.unit}</p>

                  {/* Price and Stock */}
                  <div className="mt-auto pt-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <p className="text-lg font-bold tracking-tight text-[#183c2b]">
                        ৳{Number(product.price).toLocaleString('en-BD')}
                      </p>

                      <span
                        className={`text-[10px] font-medium ${
                          product.stock > 0 ? 'text-[#23834d]' : 'text-red-500'
                        }`}
                      >
                        {product.stock > 0
                          ? `${product.stock} in stock`
                          : 'Unavailable'}
                      </span>
                    </div>

                    {/* ADD TO CART BUTTON */}
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => {
                        // Cart API integration will be added next.
                      }}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1f7543] text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:bg-[#185d35] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
                    >
                      <ShoppingCart size={17} />
                      Add to Cart
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
