'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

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

  // Get dynamic route parameter
  useEffect(() => {
    let active = true;

    params.then(({ slug }) => {
      if (active) {
        setSlug(slug);
      }
    });

    return () => {
      active = false;
    };
  }, [params]);

  // Fetch product details
  useEffect(() => {
    if (!slug) return;

    const controller = new AbortController();

    async function fetchProduct() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(`/api/products/${slug}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Product not found.');
        }

        const data = await response.json();
        setProduct(data);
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

    fetchProduct();

    return () => controller.abort();
  }, [slug]);

  // Loading state
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Loading product...</p>
      </main>
    );
  }

  // Error state
  if (error || !product) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center">
        <h1 className="text-2xl font-bold text-text-heading">
          Product Not Found
        </h1>

        <p className="mt-2 text-gray-500">
          {error || 'This product could not be found.'}
        </p>

        <Link href="/products" className="mt-5 text-brand-teal hover:underline">
          Back to Products
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen py-12">
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* Product Image */}
        <div className="overflow-hidden rounded-2xl bg-gray-50">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="aspect-square w-full object-cover"
            />
          ) : (
            <div className="flex aspect-square items-center justify-center text-gray-400">
              No image available
            </div>
          )}
        </div>

        {/* Product Information */}
        <div className="flex flex-col justify-center">
          <Link
            href="/products"
            className="mb-8 text-sm text-brand-teal hover:underline"
          >
            ← Back to Products
          </Link>

          {product.category?.name && (
            <p className="mb-3 text-sm font-medium text-brand-teal">
              {product.category.name}
            </p>
          )}

          <h1 className="text-3xl font-bold text-text-heading sm:text-4xl">
            {product.name}
          </h1>

          {product.brand && (
            <p className="mt-3 text-gray-500">{product.brand}</p>
          )}

          <p className="mt-6 text-3xl font-bold text-text-heading">
            ৳ {Number(product.price).toLocaleString('en-BD')}
          </p>

          <p className="mt-2 text-sm text-gray-500">Per {product.unit}</p>

          <p
            className={`mt-5 text-sm font-medium ${
              product.stock > 0 ? 'text-green-600' : 'text-red-500'
            }`}
          >
            {product.stock > 0
              ? `${product.stock} available in stock`
              : 'Currently out of stock'}
          </p>

          {product.description && (
            <div className="mt-8 border-t border-gray-100 pt-6">
              <h2 className="mb-3 text-lg font-semibold text-text-heading">
                Description
              </h2>

              <p className="leading-7 text-gray-600">{product.description}</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
