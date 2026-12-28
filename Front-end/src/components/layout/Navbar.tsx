'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, useRef, useCallback, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  ShoppingBag,
  UserRound,
  Menu,
  X,
  ArrowRight,
  Sparkles,
  Home,
  LayoutGrid,
  LayoutDashboard,
  Headset,
  PackageSearch,
  LogOut,
  ChevronDown,
} from 'lucide-react';

import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { auth } from '@/lib/firebase';

import { getCartCount, subscribeToCartUpdates } from '@/lib/cart';

const navLinks = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Products', href: '/products', icon: ShoppingBag },
  { label: 'Categories', href: '/categories', icon: LayoutGrid },
  { label: 'Contact', href: '/contact', icon: Headset },
];

const dashboardNavLink = {
  label: 'Dashboard',
  href: '/dashboard',
  icon: LayoutDashboard,
};

const announcements = [
  'Freshness delivered to your doorstep. Enjoy shopping with FreshMart BD!',
  'Same-day express delivery on fresh fruits, vegetables & daily essentials.',
  '100% farm-fresh quality guaranteed — straight from trusted growers to you.',
  'Free delivery on orders over ৳1,000 across Dhaka!',
];

function FreshMartLogoMark() {
  return (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-text-heading via-brand-teal-hover to-brand-teal text-white shadow-[0_8px_20px_var(--shadow-teal)] ring-1 ring-inset ring-white/25 transition-all duration-300 ease-out group-hover:-translate-y-0.5 group-hover:shadow-[0_12px_26px_var(--shadow-aqua)] sm:h-11 sm:w-11 sm:rounded-2xl">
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
          fill="#164E63"
          stroke="#CCFBF1"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 16C18.8 13.4 21 10.8 23.8 7.5"
          stroke="#00BFA6"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M10.5 7.5C10.5 7.5 7.5 10.8 7.5 12.8C7.5 14.4569 8.84315 15.8 10.5 15.8C12.1569 15.8 13.5 14.4569 13.5 12.8C13.5 10.8 10.5 7.5 10.5 7.5Z"
          fill="#00BFA6"
        />
      </svg>
    </span>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState(
    () => searchParams.get('search') || searchParams.get('q') || '',
  );
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  const [isFading, setIsFading] = useState(false);

  // Cart quantity
  const [cartCount, setCartCount] = useState(0);

  // Firebase authentication state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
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

  // Show Dashboard only after Firebase finishes checking and confirms a user
  const showDashboard = !authLoading && Boolean(currentUser);
  const visibleNavLinks = showDashboard
    ? [...navLinks, dashboardNavLink]
    : navLinks;

  const updatePill = useCallback(() => {
    const links = showDashboard ? [...navLinks, dashboardNavLink] : navLinks;
    const activeIndex = links.findIndex((link) => isActive(link.href));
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
  }, [isActive, showDashboard]);

  // Listen for Firebase authentication changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Keep navbar search input synced with URL query when on /products
  useEffect(() => {
    if (pathname === '/products') {
      const urlQuery = searchParams.get('search') || searchParams.get('q') || '';
      setSearchQuery(urlQuery);
    }
  }, [pathname, searchParams]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setSidebarOpen(false);
    if (trimmed) {
      router.push(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/products');
    }
  };

  // Load cart count for both logged-in (PostgreSQL) and guest (localStorage) carts
  const refreshCartCount = useCallback(async () => {
    try {
      const response = await fetch('/api/carts', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json().catch(() => null);
        const items = Array.isArray(data?.cart_items) ? data.cart_items : [];
        const total = items.reduce(
          (sum: number, item: { quantity?: number }) =>
            sum + Number(item.quantity || 0),
          0,
        );
        setCartCount(total);
        return;
      }

      // Guest visitor: fall back to localStorage count
      if (response.status === 401) {
        setCartCount(getCartCount());
      }
    } catch {
      setCartCount(getCartCount());
    }
  }, []);

  // Listen for cart updates and auth state changes
  useEffect(() => {
    refreshCartCount();

    const unsubscribe = subscribeToCartUpdates(() => {
      refreshCartCount();
    });

    return unsubscribe;
  }, [refreshCartCount, currentUser]);

  // Close account dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!accountMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target as Node)
      ) {
        setAccountMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAccountMenuOpen(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [accountMenuOpen]);

  // Logout from both NestJS session cookies and Firebase
  const handleLogout = async () => {
    if (logoutLoading) return;

    try {
      setLogoutLoading(true);
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      }).catch(() => null);
      await signOut(auth);
      setCurrentUser(null);
      setSidebarOpen(false);
      setAccountMenuOpen(false);
      window.dispatchEvent(new Event('freshmart-cart-updated'));
      window.location.href = '/';
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setLogoutLoading(false);
    }
  };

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
    setAccountMenuOpen(false);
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
      <header className="sticky top-0 z-50 w-full overflow-x-clip border-b border-border-subtle bg-card-surface/95 shadow-[0_8px_30px_var(--shadow-brand)] backdrop-blur-md">
        {/* Announcement Bar */}
        <div className="relative overflow-hidden bg-gradient-to-r from-text-heading via-brand-teal-hover to-brand-teal px-3 py-2 text-white sm:px-4">
          <div
            className={`mx-auto flex max-w-7xl items-center justify-center gap-1.5 text-center text-[11px] font-medium leading-snug tracking-wide transition-all duration-300 sm:gap-2 sm:text-[13px] ${
              isFading ? 'translate-y-1 opacity-0' : 'translate-y-0 opacity-100'
            }`}
          >
            <Sparkles size={13} className="shrink-0 text-soft-aqua" />
            <span className="line-clamp-1">
              {announcements[announcementIdx]}
            </span>
            <ArrowRight
              size={13}
              className="hidden shrink-0 text-soft-aqua md:block"
            />
          </div>
        </div>

        {/* Main Navbar */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3.5 lg:gap-4 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            aria-label="FreshMart BD Home"
            className="group flex min-w-0 shrink-0 items-center gap-2 sm:gap-3"
          >
            <FreshMartLogoMark />

            <span className="flex flex-col">
              <span className="flex items-center gap-1 leading-none sm:gap-1.5">
                <span className="text-lg font-black tracking-tight text-text-heading sm:text-[21px]">
                  FreshMart
                </span>
                <span className="rounded bg-soft-aqua px-1 py-0.5 text-[9px] font-black uppercase tracking-wider text-brand-teal ring-1 ring-border-subtle transition-colors duration-200 group-hover:bg-brand-teal group-hover:text-white group-hover:ring-brand-teal sm:rounded-md sm:px-1.5 sm:text-[10px] sm:tracking-widest">
                  BD
                </span>
              </span>

              <span className="mt-0.5 hidden text-[9px] font-bold uppercase tracking-[0.2em] text-brand-teal xl:mt-1 xl:block">
                Freshness Delivered
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav
            ref={navRef}
            aria-label="Main navigation"
            className="relative hidden shrink-0 items-center gap-1 rounded-full border border-border-subtle bg-page-bg p-1.5 shadow-[inset_0_1px_2px_var(--shadow-brand)] lg:flex"
          >
            <span
              aria-hidden="true"
              style={{
                transform: `translateX(${pillStyle.left}px)`,
                width: `${pillStyle.width}px`,
                opacity: pillStyle.opacity,
              }}
              className="pointer-events-none absolute bottom-1.5 left-0 top-1.5 rounded-full bg-brand-teal shadow-[0_4px_12px_var(--shadow-teal)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />

            {visibleNavLinks.map((link, index) => {
              const active = isActive(link.href);

              return (
                <Link
                  key={link.label}
                  ref={(el) => {
                    linkRefs.current[index] = el;
                  }}
                  href={link.href}
                  className={`relative z-10 whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-bold tracking-wide transition-colors duration-300 xl:px-4 ${
                    active
                      ? 'text-white'
                      : 'text-text-heading hover:text-brand-teal'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Search */}
          <form
            action="/products"
            onSubmit={handleSearchSubmit}
            className="group hidden h-10 min-w-[160px] max-w-[260px] flex-1 items-center rounded-full border border-border-subtle bg-page-bg pl-3.5 pr-1 transition-all duration-300 focus-within:border-brand-teal focus-within:bg-card-surface focus-within:shadow-[0_0_0_4px_rgba(15,118,110,0.12)] md:flex xl:max-w-[290px]"
          >
            <button
              type="submit"
              aria-label="Search products"
              className="flex shrink-0 cursor-pointer items-center justify-center text-brand-teal transition-colors duration-300 hover:text-brand-teal-hover"
            >
              <Search size={16} />
            </button>

            <input
              name="search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
              placeholder="Search groceries..."
              className="w-full min-w-0 bg-transparent px-2 text-xs font-medium text-text-body outline-none placeholder:text-text-secondary lg:text-sm [&::-webkit-search-cancel-button]:hidden"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  if (pathname === '/products') {
                    router.replace('/products', { scroll: false });
                  }
                }}
                aria-label="Clear search"
                className="mr-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-secondary transition hover:bg-soft-aqua/60 hover:text-brand-teal"
              >
                <X size={13} />
              </button>
            )}

            <button
              type="submit"
              aria-label="Submit search"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand-teal text-white shadow-xs transition-all duration-300 hover:bg-brand-teal-hover"
            >
              <ArrowRight size={14} />
            </button>
          </form>

          {/* Action Buttons */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Cart */}
            <Link
              href="/cart"
              aria-label={`Shopping cart, ${cartCount} items`}
              className="group relative flex h-9 items-center gap-1.5 rounded-full bg-brand-teal px-2.5 text-white shadow-[0_4px_14px_var(--shadow-teal)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-teal-hover hover:shadow-[0_6px_18px_var(--shadow-teal-lg)] sm:h-10 sm:gap-2 sm:px-4"
            >
              <ShoppingBag size={17} strokeWidth={2.2} />

              <span className="hidden text-sm font-bold tracking-wide sm:inline">
                Cart
              </span>

              <span
                key={cartCount}
                className="flex h-5 min-w-5 items-center justify-center rounded-full bg-card-surface px-1 text-[11px] font-black text-brand-teal shadow-2xs transition-transform duration-200 sm:px-1.5"
              >
                {cartCount}
              </span>
            </Link>

            {/* Account: Login button or profile dropdown */}
            {!authLoading && (
              <div ref={accountMenuRef} className="relative hidden lg:block">
                {currentUser ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setAccountMenuOpen((open) => !open)}
                      aria-label="Open account menu"
                      aria-haspopup="menu"
                      aria-expanded={accountMenuOpen}
                      className={`flex h-10 cursor-pointer items-center gap-2 rounded-full border px-3 text-text-heading transition-all duration-200 hover:border-brand-teal hover:bg-soft-aqua/50 hover:text-brand-teal ${
                        accountMenuOpen
                          ? 'border-brand-teal bg-soft-aqua/50 text-brand-teal'
                          : 'border-border-subtle bg-card-surface'
                      }`}
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
                        <UserRound size={16} strokeWidth={2.2} />
                      </span>
                      <span className="hidden max-w-[90px] truncate text-sm font-bold xl:inline">
                        {currentUser.displayName?.split(' ')[0] || 'Account'}
                      </span>
                      <ChevronDown
                        size={15}
                        className={`transition-transform duration-200 ${
                          accountMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence>
                      {accountMenuOpen && (
                        <motion.div
                          role="menu"
                          initial={{ opacity: 0, y: 8, scale: 0.97 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 8, scale: 0.97 }}
                          transition={{ duration: 0.16 }}
                          className="absolute right-0 top-[calc(100%+12px)] z-[70] w-56 origin-top-right rounded-2xl border border-border-subtle bg-card-surface p-2 shadow-[0_16px_40px_var(--shadow-brand-lg)]"
                        >
                          <div className="border-b border-border-subtle px-3 py-2.5">
                            <p className="text-sm font-bold text-text-heading">
                              {currentUser.displayName || 'My Account'}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-text-secondary">
                              {currentUser.email}
                            </p>
                          </div>

                          <Link
                            href="/account"
                            role="menuitem"
                            onClick={() => setAccountMenuOpen(false)}
                            className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-text-heading transition-colors hover:bg-soft-aqua/50 hover:text-brand-teal"
                          >
                            <UserRound size={17} className="text-brand-teal" />
                            My Profile
                          </Link>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleLogout}
                            disabled={logoutLoading}
                            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <LogOut size={17} />
                            {logoutLoading ? 'Logging out...' : 'Logout'}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <Link
                    href="/login"
                    className="flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-card-surface px-4 text-sm font-bold text-text-heading transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-teal hover:bg-soft-aqua/50 hover:text-brand-teal"
                  >
                    <UserRound size={17} />
                    Login
                  </Link>
                )}
              </div>
            )}

            {/* Mobile Menu Trigger */}
            <button
              type="button"
              aria-label="Open navigation sidebar"
              aria-expanded={sidebarOpen}
              aria-controls="mobile-nav-sidebar"
              onClick={() => setSidebarOpen(true)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-card-surface text-text-heading transition-all duration-300 hover:border-brand-teal hover:bg-soft-aqua/50 hover:text-brand-teal sm:h-10 sm:w-10 lg:hidden"
            >
              <Menu size={19} />
            </button>
          </div>
        </div>

        {/* Mobile Search */}
        <div className="px-3.5 pb-2.5 sm:px-6 sm:pb-3 md:hidden">
          <form
            action="/products"
            onSubmit={handleSearchSubmit}
            className="mx-auto flex h-10 max-w-7xl items-center rounded-full border border-border-subtle bg-page-bg pl-3.5 pr-1 transition-all duration-300 focus-within:border-brand-teal focus-within:bg-card-surface focus-within:shadow-[0_0_0_3px_rgba(15,118,110,0.1)]"
          >
            <button
              type="submit"
              aria-label="Search products"
              className="flex shrink-0 cursor-pointer items-center justify-center text-brand-teal"
            >
              <Search size={16} />
            </button>

            <input
              name="search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
              placeholder="Search fresh groceries..."
              className="w-full min-w-0 bg-transparent px-2 text-xs text-text-body outline-none placeholder:text-text-secondary sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />

            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  if (pathname === '/products') {
                    router.replace('/products', { scroll: false });
                  }
                }}
                aria-label="Clear search"
                className="mr-1 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-secondary transition hover:bg-soft-aqua/60 hover:text-brand-teal"
              >
                <X size={13} />
              </button>
            )}

            <button
              type="submit"
              aria-label="Search"
              className="shrink-0 cursor-pointer rounded-full bg-brand-teal px-3 py-1.5 text-xs font-bold text-white transition-all duration-300 hover:bg-brand-teal-hover"
            >
              Search
            </button>
          </form>
        </div>
      </header>

      {/* Mobile Sidebar */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {sidebarOpen && (
              <div className="fixed inset-0 z-[100] lg:hidden">
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  onClick={() => setSidebarOpen(false)}
                  aria-hidden="true"
                  className="fixed inset-0 bg-text-heading/45 backdrop-blur-xs"
                />

                {/* Sidebar Panel */}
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
                  className="fixed inset-y-0 right-0 flex w-[84%] max-w-[340px] flex-col border-l border-border-subtle bg-card-surface shadow-[-16px_0_44px_var(--shadow-brand-lg)]"
                >
                  {/* Sidebar Header */}
                  <div className="flex items-center justify-between border-b border-border-subtle bg-page-bg px-5 py-4">
                    <Link
                      href="/"
                      onClick={() => setSidebarOpen(false)}
                      className="group flex items-center gap-2.5"
                    >
                      <FreshMartLogoMark />

                      <span className="flex flex-col">
                        <span className="flex items-center gap-1.5 leading-none">
                          <span className="text-lg font-black tracking-tight text-text-heading">
                            FreshMart
                          </span>
                          <span className="rounded bg-soft-aqua px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest text-brand-teal ring-1 ring-border-subtle">
                            BD
                          </span>
                        </span>

                        <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.2em] text-brand-teal">
                          Freshness Delivered
                        </span>
                      </span>
                    </Link>

                    <button
                      type="button"
                      aria-label="Close navigation sidebar"
                      onClick={() => setSidebarOpen(false)}
                      className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border-subtle bg-card-surface text-text-heading transition-colors hover:border-brand-teal hover:bg-brand-teal hover:text-white"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* Sidebar Body */}
                  <div className="flex-1 overflow-y-auto px-5 py-5">
                    {/* Main Navigation */}
                    <div>
                      <p className="px-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-teal">
                        Menu
                      </p>

                      <nav
                        aria-label="Sidebar primary links"
                        className="mt-2.5 flex flex-col gap-1.5"
                      >
                        {visibleNavLinks.map((link) => {
                          const Icon = link.icon;
                          const active = isActive(link.href);

                          return (
                            <Link
                              key={link.label}
                              href={link.href}
                              onClick={() => setSidebarOpen(false)}
                              className={`flex items-center justify-between rounded-2xl px-3.5 py-3 text-sm font-bold transition-all duration-200 ${
                                active
                                  ? 'bg-brand-teal text-white shadow-[0_8px_18px_var(--shadow-teal)]'
                                  : 'text-text-heading hover:bg-soft-aqua/50 hover:text-brand-teal'
                              }`}
                            >
                              <span className="flex items-center gap-3">
                                <span
                                  className={`flex h-8 w-8 items-center justify-center rounded-xl ${
                                    active
                                      ? 'bg-white/15 text-soft-aqua'
                                      : 'bg-soft-aqua/60 text-brand-teal ring-1 ring-border-subtle'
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
                                    ? 'text-soft-aqua'
                                    : 'text-text-secondary'
                                }
                              />
                            </Link>
                          );
                        })}
                      </nav>
                    </div>

                    {/* Account & Orders */}
                    <div className="mt-6 border-t border-border-subtle pt-5">
                      <p className="px-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-brand-teal">
                        Account & Orders
                      </p>

                      <div className="mt-2.5 flex flex-col gap-1.5">
                        {!authLoading && (
                          <Link
                            href={currentUser ? '/account' : '/login'}
                            onClick={() => setSidebarOpen(false)}
                            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold text-text-heading transition-colors hover:bg-soft-aqua/50 hover:text-brand-teal"
                          >
                            <UserRound size={17} className="text-brand-teal" />
                            <span>{currentUser ? 'My Profile' : 'Login'}</span>
                          </Link>
                        )}

                        <Link
                          href="/orders"
                          onClick={() => setSidebarOpen(false)}
                          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-bold text-text-heading transition-colors hover:bg-soft-aqua/50 hover:text-brand-teal"
                        >
                          <PackageSearch
                            size={17}
                            className="text-brand-teal"
                          />
                          <span>Track an Order</span>
                        </Link>

                        {/* Mobile Logout */}
                        {!authLoading && currentUser && (
                          <button
                            type="button"
                            onClick={handleLogout}
                            disabled={logoutLoading}
                            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold text-red-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <LogOut size={17} />
                            <span>
                              {logoutLoading ? 'Logging out...' : 'Logout'}
                            </span>
                          </button>
                        )}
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
