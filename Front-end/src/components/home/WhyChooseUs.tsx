"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  HeartHandshake,
  Leaf,
  Truck,
} from "lucide-react";
import {
  ImageReveal,
  MagneticElement,
  ScrollReveal,
} from "@/components/motion/MotionPrimitives";

const pillars = [
  {
    icon: Leaf,
    title: "Freshness first",
    text: "Farm-sorted produce and cold-chain essentials packed at dawn for peak crispness.",
  },
  {
    icon: BadgeCheck,
    title: "Quality you trust",
    text: "Every item passes a hand-checked inspection before leaving our Dhaka hub.",
  },
  {
    icon: Truck,
    title: "At your doorstep",
    text: "Temperature-controlled delivery across Dhaka in convenient 45-minute slots.",
  },
  {
    icon: HeartHandshake,
    title: "Here to help",
    text: "Responsive human support and instant replacements whenever something isn't right.",
  },
];

export default function WhyChooseUs() {
  return (
    <section className="relative border-y border-border-subtle bg-page-bg py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
          {/* Left Column: Editorial Headline + Quality Photography */}
          <ScrollReveal className="lg:col-span-5">
            <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-teal">
              The FreshMart Difference
            </span>

            <h2 className="mt-3 text-3xl font-black leading-[1.1] tracking-tight text-text-heading sm:text-4xl">
              Good food should feel this easy.
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-text-secondary sm:text-base">
              A smoother, fresher way to shop for the everyday essentials that
              make home feel like home—sourced responsibly and delivered cold.
            </p>

            {/* Framed Editorial Produce Photo */}
            <div className="relative mt-8 overflow-hidden rounded-3xl shadow-[0_18px_40px_var(--shadow-brand-md)] ring-1 ring-border-subtle">
              <ImageReveal
                src="https://images.pexels.com/photos/2255935/pexels-photo-2255935.jpeg?auto=compress&cs=tinysrgb&w=1200"
                alt="Freshly harvested organic vegetables and greens"
                className="h-64 w-full object-cover object-center transition-transform duration-700 hover:scale-105 sm:h-72"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-text-heading/80 via-transparent to-transparent"
              />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-extrabold text-white">
                    Daily Cold-Chain Sourcing
                  </p>
                  <p className="text-[11px] text-soft-aqua">
                    Farm-to-door in Dhaka
                  </p>
                </div>
                <MagneticElement strength={0.18} maxOffset={5}>
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-1.5 rounded-full bg-card-surface px-4 py-2 text-xs font-extrabold text-text-heading shadow-sm transition-colors hover:bg-soft-aqua"
                  >
                    <span>Shop Fresh</span>
                    <ArrowRight size={13} />
                  </Link>
                </MagneticElement>
              </div>
            </div>
          </ScrollReveal>

          {/* Right Column: Clean 2x2 Hairline-Divided Pillars */}
          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 divide-y divide-border-subtle border-y border-border-subtle sm:grid-cols-2 sm:divide-y-0">
              {pillars.map(({ icon: Icon, title, text }, idx) => (
                <ScrollReveal
                  key={title}
                  delay={idx * 0.08}
                  className={`group py-8 transition-colors duration-200 sm:p-8 ${
                    idx % 2 === 0 ? "sm:border-r sm:border-border-subtle" : ""
                  } ${idx < 2 ? "sm:border-b sm:border-border-subtle" : ""}`}
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-teal text-white shadow-[0_8px_18px_var(--shadow-teal)] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-105 group-hover:bg-brand-teal-hover">
                    <Icon size={22} strokeWidth={2.1} />
                  </div>

                  <h3 className="mt-6 text-lg font-extrabold tracking-tight text-text-heading">
                    {title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">
                    {text}
                  </p>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}