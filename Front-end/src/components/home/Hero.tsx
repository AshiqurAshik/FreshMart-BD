"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

const bannerSlides = [
  {
    src: "/banner3.png",
    initial: { opacity: 0, scale: 1.08, x: 40, y: 0 },
    exit: { opacity: 0, scale: 1.03, x: -30, y: 0 },
  },
  {
    src: "/banner4.png",
    initial: { opacity: 0, scale: 1.08, x: 0, y: 35 },
    exit: { opacity: 0, scale: 1.03, x: 0, y: -25 },
  },
  {
    src: "/banner5.png",
    initial: { opacity: 0, scale: 1.08, x: -40, y: 0 },
    exit: { opacity: 0, scale: 1.03, x: 30, y: 0 },
  },
  {
    src: "/banner6.png",
    initial: { opacity: 0, scale: 1.09, x: 0, y: -35 },
    exit: { opacity: 0, scale: 1.03, x: 0, y: 25 },
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.65,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

export default function Hero() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % bannerSlides.length);
    }, 2500);

    return () => clearInterval(timer);
  }, [isPaused]);

  const prevSlide = () => {
    setCurrentIndex(
      (prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length
    );
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % bannerSlides.length);
  };

  const currentSlide = bannerSlides[currentIndex];

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="group/hero relative isolate overflow-hidden bg-[#062867]"
    >
      {/* Multi-Directional Cinematic Banner Transitions */}
      <AnimatePresence initial={false}>
        <motion.div
          key={currentSlide.src}
          initial={currentSlide.initial}
          animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
          exit={currentSlide.exit}
          transition={{
            opacity: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
            scale: { duration: 2.6, ease: "easeOut" },
            x: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
            y: { duration: 0.85, ease: [0.22, 1, 0.36, 1] },
          }}
          aria-hidden="true"
          style={{ backgroundImage: `url('${currentSlide.src}')` }}
          className="absolute inset-0 -z-20 bg-cover bg-center bg-no-repeat will-change-transform"
        />
      </AnimatePresence>

      {/* Clean Left-Side Scrim Only Behind Text */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-black/45 via-black/15 to-transparent" />

      {/* Main Content with Staggered Entrance */}
      <div className="mx-auto flex min-h-[540px] max-w-7xl items-center px-5 pb-24 pt-16 sm:px-8 md:min-h-[600px] lg:min-h-[660px] lg:px-8">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="max-w-lg"
        >
          {/* Floating Badge */}
          <motion.div
            variants={itemVariants}
            className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-[#BBEDEC]/35 bg-[#062867]/60 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#BBEDEC] shadow-sm backdrop-blur-md"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#42BCCB] opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#42BCCB]" />
            </span>
            Freshness delivered daily
          </motion.div>

          {/* Headline */}
          <motion.h1
            variants={itemVariants}
            className="text-4xl font-black leading-[1.08] tracking-[-0.025em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)] sm:text-5xl lg:text-[58px]"
          >
            Fresh groceries.
            <br />
            <span className="text-[#42BCCB]">Happier living.</span>
          </motion.h1>

          {/* Description */}
          <motion.p
            variants={itemVariants}
            className="mt-5 max-w-[430px] text-[15px] font-normal leading-7 text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.35)] sm:text-[17px] sm:leading-8"
          >
            Discover fresh fruits and everyday groceries. Shop your favourites
            and get them delivered right to your doorstep.
          </motion.p>

          {/* Spring-Physics CTA Buttons */}
          <motion.div
            variants={itemVariants}
            className="mt-8 flex flex-wrap items-center gap-3.5"
          >
            <motion.div
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
            >
              <Link
                href="/shop"
                className="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#0B6FD0] to-[#1A86EB] px-7 py-3.5 text-sm font-bold text-white shadow-[0_8px_24px_rgba(11,111,208,0.35)] transition-colors duration-300 hover:from-[#1A86EB] hover:to-[#42BCCB] hover:shadow-[0_12px_28px_rgba(26,134,235,0.45)]"
              >
                Shop groceries
                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </motion.div>

            <motion.div
              whileHover={{ y: -2, scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: "spring", stiffness: 400, damping: 22 }}
            >
              <Link
                href="/categories"
                className="inline-flex items-center gap-2 rounded-full border border-[#BBEDEC]/40 bg-[#062867]/50 px-7 py-3.5 text-sm font-bold text-white backdrop-blur-md transition-colors duration-300 hover:border-[#42BCCB] hover:bg-[#062867]/75"
              >
                Explore categories
              </Link>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottom Slide Controls with Morphing Spring Pill */}
      <div className="absolute bottom-6 left-0 right-0 z-10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-8">
          {/* Slide Indicators */}
          <div
            role="tablist"
            aria-label="Banner slides"
            className="flex items-center gap-2 rounded-full border border-white/20 bg-[#062867]/55 px-3 py-2 backdrop-blur-md"
          >
            {bannerSlides.map((slide, index) => {
              const active = index === currentIndex;
              return (
                <button
                  key={slide.src}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show banner ${index + 1}`}
                  onClick={() => setCurrentIndex(index)}
                  className="relative flex h-2.5 items-center justify-center focus:outline-none"
                >
                  {active ? (
                    <motion.span
                      layoutId="activeBannerPill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 30,
                      }}
                      className="block h-2 w-8 rounded-full bg-[#42BCCB] shadow-[0_0_12px_rgba(66,188,203,0.85)]"
                    />
                  ) : (
                    <span className="block h-2 w-2 rounded-full bg-white/50 transition-colors hover:bg-white/85" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Prev / Next Arrows */}
          <div className="hidden items-center gap-2 sm:flex">
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              onClick={prevSlide}
              aria-label="Previous banner"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#BBEDEC]/35 bg-[#062867]/55 text-white backdrop-blur-md transition-colors duration-300 hover:border-[#42BCCB] hover:bg-[#0B6FD0]"
            >
              <ChevronLeft size={18} />
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
              onClick={nextSlide}
              aria-label="Next banner"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#BBEDEC]/35 bg-[#062867]/55 text-white backdrop-blur-md transition-colors duration-300 hover:border-[#42BCCB] hover:bg-[#0B6FD0]"
            >
              <ChevronRight size={18} />
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}