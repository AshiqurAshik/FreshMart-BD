'use client';

import { useEffect, useState } from 'react';
import GlobalLoader from '@/components/ui/GlobalLoader';
import Link from 'next/link';

type Category = {
  id: string;
  name: string;
  image_url?: string | null;
};

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCategories() {
      try {
        const response = await fetch('/api/categories', {
          cache: 'no-store',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Failed to fetch categories.');
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error('Invalid categories response.');
        }

        setCategories(data);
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

    fetchCategories();

    return () => controller.abort();
  }, []);

  return (
    <main className="min-h-screen py-12">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h1 className="mb-8 text-3xl font-bold text-text-heading">
          All Categories
        </h1>

        {loading && (
          <div className="flex justify-center py-12">
            <GlobalLoader
              variant="inline"
              message="Loading categories..."
            />
          </div>
        )}

        {error && <p className="py-12 text-center text-red-500">{error}</p>}

        {!loading && !error && categories.length === 0 && (
          <p className="py-12 text-center text-gray-500">
            No categories found.
          </p>
        )}

        {!loading && !error && (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.id}`}
                className="group block overflow-hidden rounded-xl border border-gray-100 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-gray-50">
                  {category.image_url ? (
                    <img
                      src={category.image_url}
                      alt={category.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <span className="text-sm text-gray-400">No image</span>
                  )}
                </div>

                <div className="p-4">
                  <h2 className="font-semibold text-text-heading group-hover:text-green-600">
                    {category.name}
                  </h2>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
