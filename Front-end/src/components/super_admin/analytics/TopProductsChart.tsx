import {
  Trophy,
  Package,
} from 'lucide-react';

import type {
  TopProduct,
} from '@/lib/super-admin-analytics-types';

import {
  formatCurrency,
} from '@/lib/super-admin-analytics-data';

type TopProductsChartProps = {
  products: TopProduct[];
};

export default function TopProductsChart({
  products,
}: TopProductsChartProps) {
  const sortedProducts = [...products]
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 5);

  const highestSales = Math.max(
    0,
    ...sortedProducts.map(
      (product) => product.sales
    )
  );

  const barColors = [
    'bg-brand-teal',
    'bg-teal-600',
    'bg-teal-500',
    'bg-teal-400',
    'bg-teal-300',
  ];

  return (
    <section className="flex h-full min-w-0 flex-col rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm sm:p-6">
      {/* Header */}

      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
            <Trophy size={23} />
          </div>

          <div>
            <h3 className="text-lg font-black text-text-heading">
              Top Selling Products
            </h3>

            <p className="mt-1 text-sm text-text-secondary">
              Best performing products by sales.
            </p>
          </div>
        </div>

        <span className="rounded-full bg-soft-aqua px-4 py-2 text-xs font-bold text-brand-teal">
          Top 5 Products
        </span>
      </div>

      {/* Product Chart */}

      {sortedProducts.length === 0 ? (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-page-bg">
          <Package
            size={36}
            className="text-text-secondary"
          />

          <p className="text-sm text-text-secondary">
            No product sales available.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {sortedProducts.map(
            (product, index) => {
              const percentage =
                highestSales > 0
                  ? (product.sales /
                      highestSales) *
                    100
                  : 0;

              return (
                <div
                  key={product.id}
                  className="group"
                >
                  {/* Product Information */}

                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {/* Product Rank */}

                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-black ${
                          index === 0
                            ? 'bg-warning-soft text-warning'
                            : 'bg-soft-aqua text-brand-teal'
                        }`}
                      >
                        {index + 1}
                      </div>

                      {/* Product Name */}

                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-text-heading">
                          {product.name}
                        </h4>

                        <p className="mt-1 text-xs text-text-secondary">
                          {product.quantity.toLocaleString(
                            'en-BD'
                          )}{' '}
                          {product.unit} sold
                        </p>
                      </div>
                    </div>

                    {/* Sales Amount */}

                    <p className="text-sm font-black text-text-heading">
                      {formatCurrency(
                        product.sales
                      )}
                    </p>
                  </div>

                  {/* Horizontal Sales Bar */}

                  <div
                    role="img"
                    aria-label={`${product.name}, ${formatCurrency(
                      product.sales
                    )}`}
                    title={`${product.name} — ${formatCurrency(
                      product.sales
                    )}`}
                    className="h-3 overflow-hidden rounded-full bg-page-bg"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-500 group-hover:opacity-80 ${
                        barColors[index]
                      }`}
                      style={{
                        width: `${percentage}%`,
                      }}
                    />
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}

      {/* Chart Footer */}

      <div className="mt-auto pt-6">
        <div className="flex items-center gap-2 border-t border-border-subtle pt-4">
          <span className="h-3 w-3 rounded-full bg-brand-teal" />

          <p className="text-xs font-semibold text-text-secondary">
            Product sales amount in BDT
          </p>
        </div>
      </div>
    </section>
  );
}