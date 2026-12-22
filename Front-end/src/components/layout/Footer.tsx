import Link from "next/link";
import {
  MapPin,
  Phone,
  Mail,
  ArrowRight,
  Home,
  ShoppingBag,
  LayoutGrid,
  Sparkles,
  UserRound,
  PackageSearch,
  Headset,
  Heart,
  ShieldCheck,
  Clock,
} from "lucide-react";

const exploreLinks = [
  { label: "Home", href: "/", icon: Home },
  { label: "Shop All", href: "/shop", icon: ShoppingBag },
  { label: "Categories", href: "/categories", icon: LayoutGrid },
  { label: "Special Offers", href: "/shop", icon: Sparkles },
];

const customerCareLinks = [
  { label: "My Account", href: "/account", icon: UserRound },
  { label: "Wishlist", href: "/wishlist", icon: Heart },
  { label: "Track an Order", href: "/orders", icon: PackageSearch },
  { label: "Contact & Support", href: "/contact", icon: Headset },
];

function FreshMartFooterLogoMark() {
  return (
    <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B6FD0] via-[#1A86EB] to-[#42BCCB] text-white shadow-[0_10px_24px_rgba(26,134,235,0.34)] ring-1 ring-inset ring-white/25 transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:shadow-[0_14px_28px_rgba(66,188,203,0.4)]">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-6 w-6"
        aria-hidden="true"
      >
        {/* Sculpted Harvest Bowl / Dew Arc */}
        <path
          d="M5.5 16.5C5.5 22.8513 10.201 27.5 16 27.5C21.799 27.5 26.5 22.8513 26.5 16.5H5.5Z"
          fill="white"
          fillOpacity="0.18"
          stroke="white"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Crisp Botanical Leaf Rising From Center */}
        <path
          d="M16 16.5C16 10.8 19.6 6.2 25 5.5C25 11.4 21.4 16.5 16 16.5Z"
          fill="#062867"
          stroke="#BBEDEC"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Inner Leaf Vein */}
        <path
          d="M16.5 16C18.8 13.4 21 10.8 23.8 7.5"
          stroke="#42BCCB"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Fresh Dew Drop Accent */}
        <path
          d="M10.5 7.5C10.5 7.5 7.5 10.8 7.5 12.8C7.5 14.4569 8.84315 15.8 10.5 15.8C12.1569 15.8 13.5 14.4569 13.5 12.8C13.5 10.8 10.5 7.5 10.5 7.5Z"
          fill="#BBEDEC"
        />
      </svg>
    </span>
  );
}

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[#062867] text-white">
      {/* Top Ocean Gradient Accent Line */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0B6FD0] via-[#42BCCB] to-[#BBEDEC]" />

      {/* Subtle Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#1A86EB]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-[#42BCCB]/10 blur-3xl"
      />

      {/* Main Footer Grid */}
      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1.25fr] lg:gap-12 lg:px-8">
        {/* Brand Column */}
        <div>
          <Link
            href="/"
            aria-label="FreshMart BD Home"
            className="group inline-flex items-center gap-3"
          >
            <FreshMartFooterLogoMark />

            <span className="flex flex-col">
              <span className="flex items-center gap-1.5 leading-none">
                <span className="text-[21px] font-black tracking-tight text-white">
                  FreshMart
                </span>
                <span className="rounded-md bg-white/12 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-[#BBEDEC] ring-1 ring-white/20 transition-colors duration-200 group-hover:bg-[#42BCCB] group-hover:text-[#062867] group-hover:ring-[#42BCCB]">
                  BD
                </span>
              </span>
              <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#42BCCB]">
                Freshness Delivered
              </span>
            </span>
          </Link>

          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/70">
            Good food, good mood. Bringing farm-fresh produce and everyday
            essentials straight to your doorstep across Dhaka.
          </p>

          {/* Trust Micro-Badges */}
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-[#BBEDEC]">
              <ShieldCheck size={13} className="text-[#42BCCB]" />
              100% Quality Checked
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-[#BBEDEC]">
              <Clock size={13} className="text-[#42BCCB]" />
              Same-Day Delivery
            </span>
          </div>

          {/* Social Links */}
          <div className="mt-6 flex items-center gap-2.5">
            <a
              aria-label="FreshMart BD on Facebook"
              href="#"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#42BCCB] hover:bg-[#1A86EB] hover:text-white hover:shadow-[0_6px_16px_rgba(26,134,235,0.35)]"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22h3.4z" />
              </svg>
            </a>

            <a
              aria-label="FreshMart BD on Instagram"
              href="#"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#42BCCB] hover:bg-[#1A86EB] hover:text-white hover:shadow-[0_6px_16px_rgba(26,134,235,0.35)]"
            >
              <svg
                className="h-4 w-4 stroke-current"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>

            <a
              aria-label="FreshMart BD on WhatsApp"
              href="#"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#42BCCB] hover:bg-[#1A86EB] hover:text-white hover:shadow-[0_6px_16px_rgba(26,134,235,0.35)]"
            >
              <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.17-4.94-4.36-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.69-.17 1.37z" />
              </svg>
            </a>
          </div>
        </div>

        {/* Explore Links */}
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#42BCCB]">
            Explore
          </h3>

          <ul className="mt-6 space-y-3.5 text-sm text-white/75">
            {exploreLinks.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <Link
                  href={href}
                  className="group inline-flex items-center gap-2.5 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  <Icon
                    size={15}
                    className="shrink-0 text-[#42BCCB]/80 transition-colors group-hover:text-[#BBEDEC]"
                  />
                  <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Customer Care Links */}
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#42BCCB]">
            Customer Care
          </h3>

          <ul className="mt-6 space-y-3.5 text-sm text-white/75">
            {customerCareLinks.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <Link
                  href={href}
                  className="group inline-flex items-center gap-2.5 transition-all duration-200 hover:translate-x-1 hover:text-white"
                >
                  <Icon
                    size={15}
                    className="shrink-0 text-[#42BCCB]/80 transition-colors group-hover:text-[#BBEDEC]"
                  />
                  <span>{label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Get in Touch */}
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#42BCCB]">
            Get in Touch
          </h3>

          <ul className="mt-6 space-y-4 text-sm text-white/75">
            <li className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#42BCCB]">
                <MapPin size={16} />
              </span>
              <span>Dhaka, Bangladesh</span>
            </li>

            <li>
              <a
                href="tel:+8801000000000"
                className="group flex items-center gap-3 transition-colors hover:text-white"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#42BCCB] transition-colors group-hover:border-[#42BCCB]/50 group-hover:bg-[#1A86EB]/20">
                  <Phone size={16} />
                </span>
                <span>+880 1XXX-XXXXXX</span>
              </a>
            </li>

            <li>
              <a
                href="mailto:hello@freshmart.bd"
                className="group flex items-center gap-3 transition-colors hover:text-white"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#42BCCB] transition-colors group-hover:border-[#42BCCB]/50 group-hover:bg-[#1A86EB]/20">
                  <Mail size={16} />
                </span>
                <span>hello@freshmart.bd</span>
              </a>
            </li>
          </ul>

          <Link
            href="/contact"
            className="group mt-6 inline-flex items-center gap-2 rounded-full border border-[#42BCCB]/40 bg-white/5 px-4 py-2.5 text-xs font-bold tracking-wide text-[#BBEDEC] transition-all duration-300 hover:border-[#42BCCB] hover:bg-gradient-to-r hover:from-[#0B6FD0] hover:to-[#1A86EB] hover:text-white hover:shadow-[0_6px_16px_rgba(11,111,208,0.3)]"
          >
            <span>Contact our team</span>
            <ArrowRight
              size={14}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="relative border-t border-white/10 bg-[#041D4D]/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-white/60 sm:px-6 md:flex-row lg:px-8">
          <p>© 2026 FreshMart BD. All rights reserved.</p>
          <p className="font-medium tracking-wide text-[#BBEDEC]/75">
            Freshness you can trust, every day.
          </p>
        </div>
      </div>
    </footer>
  );
}