'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  Heart,
  UserRound,
  Menu,
  X,
  ArrowRight,
  Sparkles,
  Home,
  LayoutGrid,
  Headset,
  PackageSearch,
} from 'lucide-react';

const navLinks = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Shop', href: '/shop', icon: ShoppingBag },
  { label: 'Categories', href: '/categories', icon: LayoutGrid },
  { label: 'Contact', href: '/contact', icon: Headset },
];

const announcements = [
  'Freshness delivered to your doorstep. Enjoy shopping with FreshMart BD!',
  'Same-day express delivery on fresh fruits, vegetables & daily essentials.',
  '100% farm-fresh quality guaranteed — straight from trusted growers to you.',
  'Free delivery on orders over ৳1,000 across Dhaka!',
];

function FreshMartLogoMark() {
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0B6FD0] via-[#1A86EB] to-[#42BCCB] text-white shadow-[0_8px_20px_rgba(26,134,235,0.3)] ring-1 ring-inset ring-white/25 transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:shadow-[0_12px_26px_rgba(66,188,203,0.38)] sm:h-11 sm:w-11 sm:rounded-2xl">
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-5 w-5 sm:h-6 sm:w-6"
        aria-hidden="true"
      >
        <path
          d="M5.5 16.5C5.5 22.8513 10.201 27.5 16 27.5C21.799 27.5 26.5 22.8513 26.5 16.5H5.5Z"
          fill="white"
          fillOpacity="0.18"
          stroke="white"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M16 16.5C16 10.8 19.6 6.2 25 5.5C25 11.4 21.4 16.5 16 16.5Z"
          fill="#062867"
          stroke="#BBEDEC"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 16C18.8 13.4 21 10.8 23.8 7.5"
          stroke="#42BCCB"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M10.5 7.5C10.5 7.5 7.5 10.8 7.5 12.8C7.5 14.4569 8.84315 15.8 10.5 15.8C12.1569 15.8 13.5 14.4569 13.5 12.8C13.5 10.8 10.5 7.5 10.5 7.5Z"
          fill="#BBEDEC"
        />
      </svg>
    </span>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [isFading, setIsFading] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    opacity: number;
  }>({ left: 0, width: 0, opacity: 0 });

  const isActive = useCallback(
    (href: string) => {
      if (href === '/') return pathname === '/';
      return pathname === href || pathname.startsWith(`${href}/`);
    },
    [pathname],
  );

  const updatePill = useCallback(() => {
    const activeIndex = navLinks.findIndex((link) => isActive(link.href));
    const activeEl = linkRefs.current[activeIndex];

    if (activeEl) {
      setPillStyle({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        opacity: 1,
      });
    } else {
      setPillStyle((prev) => ({ ...prev, opacity: 0 }));
    }
  }, [isActive]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const frame = requestAnimationFrame(updatePill);
    window.addEventListener('resize', updatePill);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', updatePill);
    };
  }, [updatePill]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        setAnnouncementIdx((prev) => (prev + 1) % announcements.length);
        setIsFading(false);
      }, 250);
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 w-full overflow-x-clip border-b border-[#C6E6E1]/60 bg-white/95 shadow-[0_8px_30px_rgba(6,40,103,0.05)] backdrop-blur-md">
        {/* Rotating Announcement Bar */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#062867] via-[#0B6FD0] to-[#1A86EB] px-3 py-2 text-white sm:px-4">
          <div
            className={`mx-auto flex max-w-7xl items-center justify-center gap-1.5 text-center text-[11px] font-medium leading-snug tracking-wide transition-all duration-300 sm:gap-2 sm:text-[13px] ${
              isFading ? 'translate-y-1 opacity-0' : 'translate-y-0 opacity-100'
            }`}
          >
            <Sparkles size={13} className="shrink-0 text-[#BBEDEC]" />
            <span className="line-clamp-1">
              {announcements[announcementIdx]}
            </span>
            <ArrowRight
              size={13}
              className="hidden shrink-0 text-[#BBEDEC] md:block"
            />
          </div>
        </div>

        {/* Main Navbar Row */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-4 sm:px-6 sm:py-3.5 lg:gap-6 lg:px-8">
          {/* Brand Logo: FreshMart BD */}
          <Link
            href="/"
            aria-label="FreshMart BD Home"
            className="group flex min-w-0 shrink-0 items-center gap-2 sm:gap-3"
          >
            <FreshMartLogoMark />

            <span className="flex flex-col">
              <span className="flex items-center gap-1 leading-none sm:gap-1.5">
                <span className="text-lg font-black tracking-tight text-[#062867] sm:text-[21px]">
                  FreshMart
                </span>
                <span className="rounded bg-[#F5FBFC] px-1 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#0B6FD0] ring-1 ring-[#C6E6E1] transition-colors duration-200 group-hover:bg-[#062867] group-hover:text-white group-hover:ring-[#062867] sm:rounded-md sm:px-1.5 sm:text-[10px] sm:tracking-widest">
                  BD
                </span>
              </span>
              <span className="mt-0.5 hidden text-[9px] font-bold uppercase tracking-[0.2em] text-[#0B6FD0]/75 sm:mt-1 sm:block">
                Freshness Delivered
              </span>
            </span>
          </Link>

          {/* Desktop Navigation with Smooth Sliding Pill */}
          <nav
            ref={navRef}
            aria-label="Main navigation"
            className="relative hidden shrink-0 items-center gap-1 rounded-full border border-[#C6E6E1]/80 bg-[#F5FBFC]/90 p-1.5 shadow-[inset_0_1px_2px_rgba(6,40,103,0.03)] lg:flex"
          >
            <span
              aria-hidden="true"
              style={{
                transform: `translateX(${pillStyle.left}px)`,
                width: `${pillStyle.width}px`,
                opacity: pillStyle.opacity,
              }}
              className="pointer-events-none absolute bottom-1.5 left-0 top-1.5 rounded-full bg-gradient-to-r from-[#0B6FD0] to-[#1A86EB] shadow-[0_4px_12px_rgba(11,111,208,0.28)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />

            {navLinks.map((link, index) => {
              const active = isActive(link.href);

              return (
                <Link
                  key={link.label}
                  ref={(el) => {
                    linkRefs.current[index] = el;
                  }}
                  href={link.href}
                  className={`relative z-10 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-bold tracking-wide transition-colors duration-300 xl:px-5 ${
                    active
                      ? 'text-white'
                      : 'text-[#062867]/80 hover:text-[#0B6FD0]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Tablet & Desktop Search */}
          <form
            action="/shop"
            className="group hidden min-w-0 max-w-[260px] flex-1 items-center rounded-full border border-[#C6E6E1] bg-[#F5FBFC]/70 py-1 pl-3.5 pr-1 transition-all duration-300 focus-within:border-[#1A86EB] focus-within:bg-white focus-within:shadow-[0_0_0_4px_rgba(26,134,235,0.1)] md:flex xl:max-w-[300px]"
          >
            <Search
              size={16}
              className="shrink-0 text-[#42BCCB] transition-colors duration-300 group-focus-within:text-[#1A86EB]"
            />
            <input
              name="q"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
              placeholder="Search groceries..."
              className="w-full min-w-0 bg-transparent pl-2 text-xs font-medium text-[#062867] outline-none placeholder:text-[#8CA5B8] lg:text-sm"
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0B6FD0] text-white shadow-xs transition-all duration-300 hover:bg-[#062867] lg:h-8 lg:w-8"
            >
              <ArrowRight size={14} />
            </button>
          </form>

          {/* Action Buttons */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <Link
              href="/login"
              aria-label="My account"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#C6E6E1] bg-white text-[#062867] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#1A86EB] hover:bg-[#F5FBFC] hover:text-[#0B6FD0] hover:shadow-sm sm:flex sm:h-10 sm:w-10"
            >
              <UserRound size={18} strokeWidth={2.1} />
            </Link>

            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#C6E6E1] bg-white text-[#062867] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#42BCCB] hover:bg-[#F5FBFC] hover:text-[#0B6FD0] hover:shadow-sm sm:h-10 sm:w-10"
            >
              <Heart size={18} strokeWidth={2.1} />
            </Link>

            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="group relative flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B6FD0] to-[#1A86EB] px-2.5 text-white shadow-[0_4px_14px_rgba(11,111,208,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:from-[#062867] hover:to-[#0B6FD0] hover:shadow-[0_6px_18px_rgba(6,40,103,0.3)] sm:h-10 sm:gap-2 sm:px-4"
            >
              <ShoppingBag size={17} strokeWidth={2.2} />
              <span className="hidden text-sm font-bold tracking-wide sm:inline">
                Cart
              </span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-black text-[#0B6FD0] shadow-2xs sm:px-1.5">
                0
              </span>
            </Link>

            {/* Sidebar Drawer Trigger (< lg) */}
            <button
              type="button"
              aria-label="Open navigation sidebar"
              aria-expanded={sidebarOpen}
              aria-controls="mobile-nav-sidebar"
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#C6E6E1] bg-white text-[#062867] transition-all duration-300 hover:border-[#0B6FD0] hover:bg-[#F5FBFC] hover:text-[#0B6FD0] sm:h-10 sm:w-10 lg:hidden"
            >
              <Menu size={19} />
            </button>
          </div>
        </div>

        {/* Mobile Search Bar (< md) */}
        <div className="px-3.5 pb-2.5 sm:px-6 sm:pb-3 md:hidden">
          <form
            action="/shop"
            className="mx-auto flex max-w-7xl items-center rounded-full border border-[#C6E6E1] bg-[#F5FBFC] py-1 pl-3.5 pr-1 transition-all duration-300 focus-within:border-[#1A86EB] focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(26,134,235,0.08)]"
          >
            <Search size={16} className="shrink-0 text-[#42BCCB]" />
            <input
              name="q"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
              placeholder="Search fresh groceries..."
              className="w-full min-w-0 bg-transparent pl-2 text-xs text-[#062867] outline-none placeholder:text-[#8CA5B8] sm:text-sm"
            />
            <button
              type="submit"
              aria-label="Search"
              className="shrink-0 cursor-pointer rounded-full bg-[#0B6FD0] px-3 py-1.5 text-xs font-bold text-white transition-all duration-300 hover:bg-[#062867]"
            >
              Search
            </button>
          </form>
        </div>
      </header>

      {/* Slide-Over Navigation Sidebar (< lg) */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {sidebarOpen && (
              <div className="fixed inset-0 z-[100] lg:hidden">
                {/* Dimmed Ocean Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  onClick={() => setSidebarOpen(false)}
                  aria-hidden="true"
                  className="fixed inset-0 bg-[#062867]/45 backdrop-blur-xs"
                />

                {/* Right-Aligned Sidebar Panel */}
                <motion.aside
                  id="mobile-nav-sidebar"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Navigation menu"
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={{
                    type: 'spring',
                    stiffness: 360,
                    damping: 34,
                    mass: 0.85,
                  }}
                  className="fixed inset-y-0 right-0 flex w-[84%] max-w-[340px] flex-col border-l border-[#C6E6E1] bg-white shadow-[-16px_0_44px_rgba(6,40,103,0.18)]"
                >
                  {/* Sidebar Header */}
                  <div className="flex items-center justify-between border-b border-[#C6E6E1]/80 bg-[#F5FBFC] px-5 py-4">
                    <Link
                      href="/"
                      onClick={() => setSidebarOpen(false)}
                      className="group flex items-center gap-2.5"
                    >
                      <FreshMartLogoMark />
                      <span className="flex flex-col">
                        <span className="flex items-center gap-1.5 leading-none">
                          <span className="text-lg font-black tracking-tight text-[#062867]">
                            FreshMart
                          </span>
                          <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-[#0B6FD0] ring-1 ring-[#C6E6E1]">
                            BD
                          </span>
                        </span>
                        <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-[#0B6FD0]/75">
                          Freshness Delivered
                        </span>
                      </span>
                    </Link>

                    <button
                      type="button"
                      aria-label="Close navigation sidebar"
                      onClick={() => setSidebarOpen(false)}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#C6E6E1] bg-white text-[#062867] transition-colors hover:border-[#0B6FD0] hover:bg-[#062867] hover:text-white"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* Scrollable Sidebar Body */}
                  <div className="flex-1 overflow-y-auto px-5 py-5">
                    <div>
                      <p className="px-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0B6FD0]">
                        Menu
                      </p>

                      <nav
                        aria-label="Sidebar primary links"
                        className="mt-2.5 flex flex-col gap-1.5"
                      >
                        {navLinks.map((link) => {
                          const Icon = link.icon;
                          const active = isActive(link.href);

                          return (
                            <Link
                              key={link.label}
                              href={link.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`flex items-center justify-between rounded-2xl px-3.5 py-3 text-sm font-bold transition-all duration-200 ${
                                active
                                  ? 'bg-[#062867] text-white shadow-[0_8px_18px_rgba(6,40,103,0.18)]'
                                  : 'text-[#062867] hover:bg-[#F5FBFC] hover:text-[#0B6FD0]'
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <span
                                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                    active
                                      ? 'bg-white/15 text-[#BBEDEC]'
                                      : 'bg-[#F5FBFC] text-[#0B6FD0] ring-1 ring-[#C6E6E1]/80'
                                  }`}
                                >
                                  <Icon size={16} strokeWidth={2.2} />
                                </span>
                                <span>{link.label}</span>
                              </span>

                              <ArrowRight
                                size={15}
                                className={
                                  active
                                    ? 'text-[#BBEDEC]'
                                    : 'text-[#062867]/40'
                                }
                              />
                            </Link>
                          );
                        })}
                      </nav>
                    </div>

                    <div className="mt-6 border-t border-[#C6E6E1]/80 pt-5">
                      <p className="px-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0B6FD0]">
                        Account & Orders
                      </p>

                      <div className="mt-2.5 flex flex-col gap-1.5">
                        <Link
                          href="/account"
                          onClick={() => setSidebarOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#062867] transition-colors hover:bg-[#F5FBFC] hover:text-[#0B6FD0]"
                        >
                          <UserRound size={17} className="text-[#0B6FD0]" />
                          <span>My Account</span>
                        </Link>

                        <Link
                          href="/wishlist"
                          onClick={() => setSidebarOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#062867] transition-colors hover:bg-[#F5FBFC] hover:text-[#0B6FD0]"
                        >
                          <Heart size={17} className="text-[#0B6FD0]" />
                          <span>Saved Wishlist</span>
                        </Link>

                        <Link
                          href="/orders"
                          onClick={() => setSidebarOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#062867] transition-colors hover:bg-[#F5FBFC] hover:text-[#0B6FD0]"
                        >
                          <PackageSearch size={17} className="text-[#0B6FD0]" />
                          <span>Track an Order</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
