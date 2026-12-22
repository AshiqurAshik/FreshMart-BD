"use client";

import Link from "next/link";
import { useId } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Leaf,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default function SpecialOffers() {
  const clipId = useId();

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Borderless Sculpted Banner with Ocean-Sky Wash */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ type: "spring", stiffness: 320, damping: 28 }}
        className="group relative overflow-hidden rounded-[2.4rem] bg-gradient-to-br from-[#D4ECFA] via-[#EDF7FD] to-[#D8EFFB] shadow-[0_24px_56px_rgba(6,40,103,0.12)] transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-[0_30px_68px_rgba(11,111,208,0.18)]"
      >
        {/* Ambient Ocean & Teal Light Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#1A86EB]/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-[#42BCCB]/20 blur-3xl"
        />

        {/* Subtle Architectural Grid Lines on Left Edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-[linear-gradient(to_right,rgba(11,111,208,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(11,111,208,0.04)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:linear-gradient(to_right,black,transparent)]"
        />

        <div className="grid grid-cols-1 items-center lg:grid-cols-12">
          {/* Left Editorial Content */}
          <div className="relative z-10 px-6 py-9 sm:px-10 sm:py-11 lg:col-span-6 lg:py-12 lg:pl-12 lg:pr-6">
            {/* Top Eyebrow & Live Timer Pill */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0B6FD0] shadow-2xs backdrop-blur-md">
                <Sparkles size={12} className="text-[#42BCCB]" />
                <span>Weekly Harvest Drop</span>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#062867]/[0.06] px-3 py-1 text-xs font-bold text-[#062867]/80">
                <Clock size={12} className="text-[#0B6FD0]" />
                <span>Ends Sunday</span>
              </span>
            </div>

            {/* Headline */}
            <h2 className="mt-4 text-3xl font-black leading-[1.06] tracking-tight text-[#062867] sm:text-4xl lg:text-[2.5rem]">
              A little more fresh.
              <br />
              <span className="bg-gradient-to-r from-[#0B6FD0] to-[#1A86EB] bg-clip-text text-transparent">
                A little less spend.
              </span>
            </h2>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#062867]/75">
              12 hand-sorted seasonal fruits, greens, and farm dairy staples
              packed at dawn—delivered chilled across Dhaka.
            </p>

            {/* Frosted Glass Price & Trust Bar */}
            <div className="mt-5 inline-flex flex-wrap items-center gap-3.5 rounded-2xl bg-white/85 px-4 py-3 shadow-[0_8px_24px_rgba(6,40,103,0.06)] backdrop-blur-md">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black tracking-tight text-[#062867]">
                  ৳ 890
                </span>
                <span className="text-xs font-semibold text-[#062867]/40 line-through">
                  ৳ 1,190
                </span>
                <span className="rounded-full bg-gradient-to-r from-[#BBEDEC] to-[#C6E6E1] px-2.5 py-0.5 text-[11px] font-extrabold text-[#062867]">
                  Save ৳300
                </span>
              </div>

              <span className="hidden h-4 w-px bg-[#062867]/15 sm:block" />

              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#062867]/80">
                <ShieldCheck size={14} className="text-[#0B6FD0]" />
                <span>45-min Dhaka delivery</span>
              </span>
            </div>

            {/* Always-Dark CTA Button */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                href="/shop"
                className="group/btn relative isolate inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-[#062867] px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_12px_26px_rgba(6,40,103,0.24)] transition-[transform,box-shadow] duration-300 ease-out hover:shadow-[0_16px_32px_rgba(11,111,208,0.34)] active:scale-[0.97]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 -z-10 origin-left scale-x-0 bg-gradient-to-r from-[#0B6FD0] to-[#1A86EB] transition-transform duration-300 ease-out group-hover/btn:scale-x-100"
                />
                <span>Claim Weekly Offer</span>
                <ArrowRight
                  size={15}
                  className="text-[#42BCCB] transition-transform duration-300 ease-out group-hover/btn:translate-x-1 group-hover/btn:text-white"
                />
              </Link>

              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#062867]/65">
                <Leaf size={13} className="text-[#0B6FD0]" />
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

            {/* Clipped Produce Photograph */}
            <div
              style={{ clipPath: `url(#${clipId})` }}
              className="relative h-full w-full overflow-hidden bg-[#D4ECFA]"
            >
              <img
                src="https://images.pexels.com/photos/1132047/pexels-photo-1132047.jpeg?auto=compress&cs=tinysrgb&w=1400"
                alt="Colorful fresh market fruits and produce basket"
                loading="lazy"
                className="h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
              />
              {/* Soft Vignette for Floating Card Legibility */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#062867]/45 via-transparent to-black/10"
              />
            </div>

            {/* Borderless Floating Bundle Card Over Image Corner */}
            <div className="absolute bottom-4 right-4 z-20 flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-2.5 shadow-[0_14px_32px_rgba(6,40,103,0.22)] backdrop-blur-md transition-transform duration-300 group-hover:-translate-y-0.5">
              <div className="text-left">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#0B6FD0]">
                  Family Crate
                </p>
                <p className="text-xs font-bold text-[#062867]/75">
                  12 Fresh Items
                </p>
              </div>
              <span className="h-7 w-px bg-[#062867]/15" />
              <div className="text-right">
                <p className="text-base font-black leading-none text-[#062867]">
                  25%
                </p>
                <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0B6FD0]">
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