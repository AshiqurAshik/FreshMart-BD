import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Package } from 'lucide-react';
import { getApiBaseUrl } from '@/lib/auth-server';
import { formatBDT, getProductDiscountInfo } from '@/lib/discount';
import CircularDiscountBadge from '@/components/ui/CircularDiscountBadge';
import {
  FloatingBreadcrumb,
  ImageReveal,
  InteractiveEmptyState,
} from '@/components/motion/MotionPrimitives';

export const instant = false;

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
  category_id?: string;
  category?: {
    id: string;
    name: string;
  } | null;
};

type Category = {
  id: string;
  name: string;
};

export default async function CategoryProductsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const baseUrl = getApiBaseUrl();

  const [productsResponse, categoriesResponse] = await Promise.all([
    fetch(`${baseUrl}/products`, { cache: 'no-store' }),
    fetch(`${baseUrl}/categories`, { cache: 'no-store' }),
  ]);

  if (!productsResponse.ok || !categoriesResponse.ok) {
    throw new Error('Failed to load category products.');
  }

  const products: Product[] = await productsResponse.json();
  const categories: Category[] = await categoriesResponse.json();

  const selectedCategory = categories.find((category) => category.id === id);

  if (!selectedCategory) {
    notFound();
  }

  const filteredProducts = products.filter(
    (product) => product.category?.id === id || product.category_id === id,
  );

  return (
    <main className="min-h-screen py-12">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-5">
          <FloatingBreadcrumb
            items={[
              { label: 'Home', href: '/' },
              { label: 'Categories', href: '/categories' },
              { label: selectedCategory.name },
            ]}
          />
        </div>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-text-heading">
            {selectedCategory.name}
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            {filteredProducts.length} products found
          </p>
        </div>

        {filteredProducts.length === 0 ? (
          <InteractiveEmptyState
            icon={<Package size={32} />}
            title="No products in this category"
            description="Check back soon or browse other fresh categories."
            action={
              <Link
                href="/products"
                className="inline-flex items-center rounded-full bg-brand-teal px-5 py-2.5 text-xs font-bold text-white transition hover:bg-brand-teal-hover"
              >
                Browse All Products
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product) => {
              const discountInfo = getProductDiscountInfo(
                product.price,
                product.discount_percentage,
              );
              return (
              <Link
                key={product.id}
                href={`/products/${product.id}`}
                className="group relative block rounded-xl border border-gray-100 bg-white transition-all duration-300 hover:-translate-y-1 hover:rounded-2xl hover:border-brand-teal/40 hover:shadow-lg"
              >
                <CircularDiscountBadge
                  discountPercentage={discountInfo.discountPercentage}
                  size="md"
                />
                <div className="relative aspect-square overflow-hidden rounded-t-xl bg-gray-50 group-hover:rounded-t-2xl">
                  <ImageReveal
                    src={product.image_url}
                    alt={product.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    fallback={
                      <span className="text-gray-400">No image</span>
                    }
                  />
                </div>

                <div className="p-4">
                  {product.brand && (
                    <p className="mb-1 text-xs text-gray-500">
                      {product.brand}
                    </p>
                  )}

                  <h2 className="line-clamp-2 font-semibold text-text-heading">
                    {product.name}
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">{product.unit}</p>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <div className="flex flex-col">
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="font-bold text-text-heading">
                          ৳ {formatBDT(discountInfo.discountedPrice)}
                        </span>
                        {discountInfo.hasDiscount && (
                          <span className="text-xs text-gray-400 line-through">
                            ৳ {formatBDT(discountInfo.originalPrice)}
                          </span>
                        )}
                      </div>
                      {discountInfo.hasDiscount && (
                        <span className="mt-0.5 text-[11px] font-bold text-[#e11d48]">
                          Save ৳{formatBDT(discountInfo.discountAmount)}
                        </span>
                      )}
                    </div>

                    <span
                      className={`text-xs ${
                        product.stock > 0 ? 'text-green-600' : 'text-red-500'
                      }`}
                    >
                      {product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>
                </div>
              </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
