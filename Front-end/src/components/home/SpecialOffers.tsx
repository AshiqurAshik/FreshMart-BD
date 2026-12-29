"use client";

import Link from "next/link";
import { useId, useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Leaf,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { MagneticElement } from "@/components/motion/MotionPrimitives";

export default function SpecialOffers() {
  const clipId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], [-18, 18]);

  return (
    <section ref={sectionRef} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Borderless Sculpted Banner with Ocean-Sky Wash */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="group relative overflow-hidden rounded-[2.4rem] border border-border-subtle bg-gradient-to-br from-soft-aqua via-page-bg to-soft-aqua shadow-[0_24px_56px_var(--shadow-brand-md)] transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_30px_68px_var(--shadow-teal)]"
      >
        {/* Ambient Aqua & Teal Light Orbs */}
        <motion.div
          aria-hidden="true"
          animate={
            reduced
              ? undefined
              : { x: [0, 22, 0], y: [0, 14, 0], scale: [1, 1.06, 1] }
          }
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand-aqua/20 blur-3xl"
        />
        <motion.div
          aria-hidden="true"
          animate={
            reduced
              ? undefined
              : { x: [0, -18, 0], y: [0, -16, 0], scale: [1, 1.08, 1] }
          }
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-brand-teal/12 blur-3xl"
        />

        {/* Subtle Architectural Grid Lines on Left Edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-[linear-gradient(to_right,rgba(15,118,110,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,118,110,0.05)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_right,black,transparent)]"
        />

        <div className="grid grid-cols-1 items-center lg:grid-cols-12">
          {/* Left Editorial Content */}
          <div className="relative z-10 px-6 py-9 sm:px-10 sm:py-11 lg:col-span-6 lg:py-12 lg:pl-12 lg:pr-6">
            {/* Top Eyebrow & Live Timer Pill */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-offer-amber px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-offer-amber-text shadow-2xs">
                <Sparkles size={12} className="text-offer-amber-text" />
                <span>Weekly Harvest Drop</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-card-surface/90 px-3 py-1 text-xs font-bold text-text-heading">
                <Clock size={12} className="text-brand-teal" />
                <span>Ends Sunday</span>
              </span>
            </div>

            {/* Headline */}
            <h2 className="mt-4 text-3xl font-black leading-[1.06] tracking-tight text-text-heading sm:text-4xl lg:text-[2.5rem]">
              A little more fresh.
              <br />
              <span className="bg-gradient-to-r from-brand-teal to-brand-teal-hover bg-clip-text text-transparent">
                A little less spend.
              </span>
            </h2>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-text-secondary">
              12 hand-sorted seasonal fruits, greens, and farm dairy staples
              packed at dawn—delivered chilled across Dhaka.
            </p>

            {/* Frosted Glass Price & Trust Bar */}
            <div className="mt-5 inline-flex flex-wrap items-center gap-3.5 rounded-2xl border border-border-subtle bg-card-surface/90 px-4 py-3 shadow-[0_8px_24px_var(--shadow-brand)] backdrop-blur-md">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black tracking-tight text-text-heading">
                  ৳ 890
                </span>
                <span className="text-xs font-semibold text-text-secondary line-through">
                  ৳ 1,190
                </span>
                <span className="rounded-full bg-offer-amber px-2.5 py-0.5 text-[11px] font-extrabold text-offer-amber-text">
                  Save ৳300
                </span>
              </div>

              <span className="hidden h-4 w-px bg-border-subtle sm:block" />

              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-heading">
                <ShieldCheck size={14} className="text-brand-teal" />
                <span>45-min Dhaka delivery</span>
              </span>
            </div>

            {/* Primary CTA Button */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <MagneticElement strength={0.2} maxOffset={6}>
                <Link
                  href="/products"
                  className="group/btn relative isolate inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-brand-teal px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_12px_26px_var(--shadow-teal)] transition-[transform,box-shadow] duration-300 ease-out hover:shadow-[0_16px_32px_var(--shadow-teal-lg)] active:scale-[0.97]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 origin-left scale-x-0 bg-brand-teal-hover transition-transform duration-300 ease-out group-hover/btn:scale-x-100"
                  />
                  <span>Claim Weekly Offer</span>
                  <ArrowRight
                    size={15}
                    className="text-soft-aqua transition-transform duration-300 ease-out group-hover/btn:translate-x-1 group-hover/btn:text-white"
                  />
                </Link>
              </MagneticElement>

              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-text-secondary">
                <Leaf size={13} className="text-brand-teal" />
                <span>Morning harvest batch</span>
              </span>
            </div>
          </div>

          {/* Right Sculpted Wave-Cut Image */}
          <div className="relative h-64 w-full sm:h-80 lg:col-span-6 lg:h-full lg:min-h-[385px]">
            {/* Hidden ClipPath Definition */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute h-0 w-0"
              viewBox="0 0 100 100"
            >
              <defs>
                <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                  <path d="M 0.16,0 Q 0.02,0.5 0.18,1 L 1,1 L 1,0 Z" />
                </clipPath>
              </defs>
            </svg>

            {/* Clipped Produce Photograph with subtle scroll parallax */}
            <div
              style={{ clipPath: `url(#${clipId})` }}
              className="relative h-full w-full overflow-hidden bg-soft-aqua"
            >
              <motion.img
                style={reduced ? undefined : { y: imageY }}
                src="https://images.pexels.com/photos/1132047/pexels-photo-1132047.jpeg?auto=compress&cs=tinysrgb&w=1400"
                alt="Colorful fresh market fruits and produce basket"
                loading="lazy"
                className="h-[112%] w-full -translate-y-[6%] object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
              {/* Soft Vignette for Floating Card Legibility */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-text-heading/55 via-transparent to-black/10"
              />
            </div>

            {/* Borderless Floating Bundle Card Over Image Corner */}
            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-3 rounded-2xl border border-border-subtle bg-card-surface/95 px-4 py-2.5 shadow-[0_14px_32px_var(--shadow-brand-lg)] backdrop-blur-md transition-transform duration-300 group-hover:-translate-y-0.5">
              <div className="text-left">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-teal">
                  Family Crate
                </p>
                <p className="text-xs font-bold text-text-secondary">
                  12 Fresh Items
                </p>
              </div>
              <span className="h-7 w-px bg-border-subtle" />
              <div className="rounded-xl bg-offer-amber px-2.5 py-1 text-right text-offer-amber-text">
                <p className="text-base font-black leading-none">
                  25%
                </p>
                <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wider">
                  OFF
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}