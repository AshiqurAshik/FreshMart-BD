"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Heart, ShoppingBag, Star } from "lucide-react";

const products = [
  {
    id: "fresh-red-apples",
    name: "Fresh Red Apples",
    unit: "1 kg",
    price: "৳ 280",
    old: "৳ 320",
    discount: "-13%",
    rating: "4.9",
    tag: "Bestseller",
    image:
      "https://images.pexels.com/photos/102104/pexels-photo-102104.jpeg?auto=compress&cs=tinysrgb&w=700",
    hoverImage:
      "https://images.pexels.com/photos/209439/pexels-photo-209439.jpeg?auto=compress&cs=tinysrgb&w=700",
  },
  {
    id: "organic-broccoli",
    name: "Organic Broccoli",
    unit: "500 g",
    price: "৳ 95",
    old: "",
    discount: "",
    rating: "4.8",
    tag: "Farm Fresh",
    image:
      "https://images.pexels.com/photos/47347/broccoli-vegetable-food-healthy-47347.jpeg?auto=compress&cs=tinysrgb&w=700",
    hoverImage:
      "https://images.pexels.com/photos/1435904/pexels-photo-1435904.jpeg?auto=compress&cs=tinysrgb&w=700",
  },
  {
    id: "sweet-strawberries",
    name: "Sweet Strawberries",
    unit: "250 g",
    price: "৳ 220",
    old: "৳ 250",
    discount: "-12%",
    rating: "5.0",
    tag: "Popular",
    image:
      "https://images.pexels.com/photos/46174/strawberries-berries-fruit-freshness-46174.jpeg?auto=compress&cs=tinysrgb&w=700",
    hoverImage:
      "https://images.pexels.com/photos/89778/strawberries-fragrant-red-sweet-89778.jpeg?auto=compress&cs=tinysrgb&w=700",
  },
  {
    id: "fresh-whole-milk",
    name: "Fresh Whole Milk",
    unit: "1 litre",
    price: "৳ 90",
    old: "",
    discount: "",
    rating: "4.7",
    tag: "Daily Pick",
    image:
      "https://images.pexels.com/photos/248412/pexels-photo-248412.jpeg?auto=compress&cs=tinysrgb&w=700",
    hoverImage:
      "https://images.pexels.com/photos/416461/pexels-photo-416461.jpeg?auto=compress&cs=tinysrgb&w=700",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 28, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 340,
      damping: 26,
      mass: 0.85,
    },
  },
};

export default function FeaturedProducts() {
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [addedIds, setAddedIds] = useState<string[]>([]);

  const toggleWishlist = (id: string) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddToCart = (id: string) => {
    if (!addedIds.includes(id)) {
      setAddedIds((prev) => [...prev, id]);
      setTimeout(() => {
        setAddedIds((prev) => prev.filter((item) => item !== id));
      }, 1500);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"
      >
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-teal">
            Handpicked For You
          </p>
          <h2 className="mt-1 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            Featured Products
          </h2>
        </div>

        {/* Category-Matched Sweep Button */}
        <Link
          href="/shop"
          className="group relative isolate inline-flex items-center gap-2 self-start overflow-hidden rounded-full border border-border-subtle bg-soft-aqua/50 px-5 py-2.5 text-sm font-bold text-brand-teal transition-[border-color,color,box-shadow] duration-300 ease-out hover:border-brand-teal-hover hover:text-white hover:shadow-[0_10px_24px_var(--shadow-teal)] active:scale-[0.97] sm:self-auto"
        >
          <span
            aria-hidden="true"
            className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gradient-to-r from-brand-teal to-brand-teal-hover transition-transform duration-300 ease-out group-hover:scale-x-100"
          />
          <span>Shop All Products</span>
          <ArrowRight
            size={15}
            className="transition-transform duration-300 ease-out group-hover:translate-x-1"
          />
        </Link>
      </motion.div>

      {/* Spring-Animated Product Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {products.map((product) => {
          const isSaved = wishlist.includes(product.id);
          const isAdded = addedIds.includes(product.id);

          return (
            <motion.article
              key={product.id}
              variants={cardVariants}
              whileHover={{
                y: -6,
                transition: { type: "spring", stiffness: 400, damping: 25 },
              }}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border-subtle bg-card-surface shadow-[0_4px_20px_var(--shadow-brand)] transition-[border-color,box-shadow] duration-300 ease-out hover:border-brand-teal hover:shadow-[0_20px_38px_var(--shadow-brand-md)]"
            >
              {/* Top Showcase */}
              <div className="p-3 pb-0">
                <div className="relative aspect-[4/3.8] w-full overflow-hidden rounded-xl bg-page-bg ring-1 ring-border-subtle">
                  <Link
                    href={`/shop/${product.id}`}
                    className="relative block h-full w-full"
                  >
                    {/* Primary Image */}
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-108 group-hover:opacity-0"
                    />
                    {/* Secondary Hover Image */}
                    <img
                      src={product.hoverImage}
                      alt={`${product.name} alternate view`}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full scale-100 object-cover opacity-0 transition-[opacity,transform] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 group-hover:opacity-100"
                    />
                  </Link>

                  {/* Top-Left Badges */}
                  <div className="pointer-events-none absolute left-2.5 top-2.5 flex items-center gap-1.5">
                    <span className="rounded-full bg-text-heading/90 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-soft-aqua backdrop-blur-md">
                      {product.tag}
                    </span>
                    {product.discount && (
                      <span className="rounded-full bg-offer-amber px-2 py-1 text-[10px] font-black text-offer-amber-text">
                        {product.discount}
                      </span>
                    )}
                  </div>

                  {/* Spring Wishlist Heart */}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.8 }}
                    whileHover={{ scale: 1.08 }}
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={`Add ${product.name} to wishlist`}
                    className={`absolute right-2.5 top-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border backdrop-blur-md transition-colors duration-200 ${
                      isSaved
                        ? "border-error-border bg-error-soft text-error"
                        : "border-white/70 bg-card-surface/90 text-text-secondary hover:border-brand-teal hover:bg-card-surface hover:text-error"
                    }`}
                  >
                    <Heart
                      size={14}
                      className={isSaved ? "fill-error" : ""}
                    />
                  </motion.button>

                  {/* Bottom-Left Unit Tag with Hover Nudge */}
                  <span className="pointer-events-none absolute bottom-2.5 left-2.5 rounded-lg border border-border-subtle bg-card-surface/95 px-2.5 py-0.5 text-[11px] font-bold text-text-heading backdrop-blur-sm transition-transform duration-300 ease-out group-hover:-translate-y-0.5">
                    {product.unit}
                  </span>
                </div>

                {/* Title & Rating */}
                <div className="px-1 pb-3.5 pt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link href={`/shop/${product.id}`} className="min-w-0">
                      <h3 className="truncate text-base font-extrabold text-text-heading transition-colors duration-200 group-hover:text-brand-teal">
                        {product.name}
                      </h3>
                    </Link>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-page-bg px-2 py-0.5 text-xs font-bold text-text-heading ring-1 ring-border-subtle">
                      <Star
                        size={11}
                        className="fill-brand-teal text-brand-teal"
                      />
                      {product.rating}
                    </span>
                  </div>
                </div>
              </div>

              {/* Footer Bar */}
              <div className="flex items-center justify-between gap-2 border-t border-border-subtle bg-page-bg px-4 py-3">
                <div className="flex flex-col">
                  <span className="text-base font-black leading-none text-text-heading">
                    {product.price}
                  </span>
                  {product.old ? (
                    <span className="mt-1 text-[11px] font-semibold leading-none text-text-secondary line-through">
                      {product.old}
                    </span>
                  ) : (
                    <span className="mt-1 text-[10px] font-semibold leading-none text-brand-teal">
                      Fresh stock
                    </span>
                  )}
                </div>

                {/* Primary Add-to-Cart Button */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={() => handleAddToCart(product.id)}
                  aria-label={`Add ${product.name} to cart`}
                  className={`group/btn relative isolate inline-flex cursor-pointer items-center gap-1.5 overflow-hidden rounded-full px-4 py-2 text-xs font-bold text-white transition-[transform,box-shadow] duration-300 ease-out ${
                    isAdded
                      ? "bg-success shadow-[0_6px_16px_rgba(21,128,61,0.24)]"
                      : "bg-brand-teal shadow-[0_6px_16px_var(--shadow-teal)] hover:shadow-[0_10px_22px_var(--shadow-teal-lg)]"
                  }`}
                >
                  {!isAdded && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 origin-left scale-x-0 bg-brand-teal-hover transition-transform duration-300 ease-out group-hover/btn:scale-x-100"
                    />
                  )}
                  <AnimatePresence mode="wait" initial={false}>
                    {isAdded ? (
                      <motion.span
                        key="added"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <Check size={14} strokeWidth={2.75} />
                        <span>Added</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="add"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center gap-1.5"
                      >
                        <ShoppingBag size={13} strokeWidth={2.4} />
                        <span>Add to Cart</span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              </div>
            </motion.article>
          );
        })}
      </motion.div>
    </section>
  );
}