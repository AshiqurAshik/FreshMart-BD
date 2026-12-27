"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ChevronRight } from "lucide-react";

const categories = [
  {
    name: "Fruits",
    slug: "fruits",
    items: "Mangoes, apples & bananas",
    image:
      "https://images.pexels.com/photos/1132047/pexels-photo-1132047.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    name: "Vegetables",
    slug: "vegetables",
    items: "Fresh greens, potatoes & onions",
    image:
      "https://images.pexels.com/photos/1435904/pexels-photo-1435904.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    name: "Fish & Meat",
    slug: "fish-meat",
    items: "Fresh fish, chicken & beef",
    image:
      "https://images.pexels.com/photos/3655916/pexels-photo-3655916.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    name: "Milk & Eggs",
    slug: "milk-eggs",
    items: "Farm milk, eggs, butter & yogurt",
    image:
      "https://images.pexels.com/photos/248412/pexels-photo-248412.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    name: "Snacks",
    slug: "snacks",
    items: "Biscuits, chips & roasted nuts",
    image:
      "https://images.pexels.com/photos/1583884/pexels-photo-1583884.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    name: "Drinks",
    slug: "drinks",
    items: "Juices, tea, coffee & water",
    image:
      "https://images.pexels.com/photos/96974/pexels-photo-96974.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
];

const smoothEase: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function Categories() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.75, ease: smoothEase }}
        className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"
      >
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-teal">
            Daily Groceries
          </p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            Shop by Category
          </h2>
        </div>

        {/* Unhurried Sweep Button */}
        <Link
          href="/categories"
          className="group relative isolate inline-flex items-center gap-2 self-start overflow-hidden rounded-full border border-border-subtle bg-soft-aqua/50 px-5 py-2.5 text-sm font-bold text-brand-teal transition-[border-color,color,transform,box-shadow] duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-brand-teal-hover hover:text-white hover:shadow-[0_10px_24px_var(--shadow-teal)] active:scale-[0.98] sm:self-auto"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gradient-to-r from-brand-teal to-brand-teal-hover transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
          />
          <span>View All Categories</span>
          <ArrowRight
            size={15}
            className="transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1"
          />
        </Link>
      </motion.div>

      {/* Category Cards with Calm Entrance & Hover */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((item, index) => (
          <motion.div
            key={item.slug}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{
              duration: 0.7,
              delay: index * 0.09,
              ease: smoothEase,
            }}
          >
            <Link
              href={`/products?category=${item.slug}`}
              className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-border-subtle bg-card-surface p-3.5 shadow-[0_2px_10px_var(--shadow-brand)] transition-[transform,border-color,box-shadow,background-color] duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:border-brand-teal hover:bg-soft-aqua/30 hover:shadow-[0_16px_32px_var(--shadow-brand-md)]"
            >
              {/* Left Accent Bar */}
              <span className="absolute inset-y-0 left-0 w-1 origin-center scale-y-0 bg-gradient-to-b from-brand-teal to-brand-aqua transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-y-100" />

              {/* Thumbnail */}
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-page-bg ring-1 ring-border-subtle sm:h-24 sm:w-24">
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-106"
                />
              </div>

              {/* Text */}
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-extrabold text-text-heading transition-colors duration-500 group-hover:text-brand-teal sm:text-lg">
                  {item.name}
                </h3>
                <p className="mt-1 truncate text-xs font-medium text-text-secondary sm:text-sm">
                  {item.items}
                </p>
              </div>

              {/* Arrow Pill */}
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-brand-teal transition-[background-color,color,transform] duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:bg-brand-teal group-hover:text-white">
                <ChevronRight
                  size={18}
                  className="transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5"
                />
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}