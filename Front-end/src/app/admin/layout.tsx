
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "firebase/auth";
import {
  LayoutDashboard,
  Package,
  Tags,
  ShoppingCart,
  Ban,
  Leaf,
  ChevronRight,
  ChevronDown,
  UserRound,
  KeyRound,
  Settings,
  LogOut,
  UtensilsCrossed,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import {
  closeAlert,
  confirmLogout,
  showLoadingAlert,
} from "@/lib/admin-alerts";

type AdminProfile = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  account_status: string;
};

const menuItems = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Categories", href: "/admin/categories", icon: Tags },
  { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
  {
    name: "Cancellation Requests",
    href: "/admin/cancellation-requests",
    icon: Ban,
  },
  {
    name: "Food Pairings",
    href: "/admin/food-pairings",
    icon: UtensilsCrossed,
  },
];

function formatRole(role: string) {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getInitials(name?: string) {
  if (!name?.trim()) return "";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        setProfileLoading(true);
        setProfileError("");

        const response = await fetch("/api/admin/profile", {
          cache: "no-store",
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(data?.message || "Unable to load profile.");
        }

        if (active && data?.user) {
          setProfile(data.user);
        }
      } catch (err) {
        if (active) {
          setProfile(null);
          setProfileError(
            err instanceof Error ? err.message : "Unable to load profile.",
          );
        }
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();

    const handleProfileUpdated = (event: Event) => {
      const updated = (event as CustomEvent<AdminProfile>).detail;
      if (updated?.id) {
        setProfile(updated);
        setProfileError("");
      }
    };

    window.addEventListener("admin-profile-updated", handleProfileUpdated);

    return () => {
      active = false;
      window.removeEventListener(
        "admin-profile-updated",
        handleProfileUpdated,
      );
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  async function handleLogout() {
    if (loggingOut) return;

    const confirmed = await confirmLogout();
    if (!confirmed) return;

    try {
      setLoggingOut(true);
      showLoadingAlert("Logging out...", "Please wait a moment.");

      await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      }).catch(() => undefined);

      await signOut(auth).catch(() => undefined);

      setProfile(null);
      setMenuOpen(false);
      closeAlert();
      router.replace("/login");
      router.refresh();
    } finally {
      closeAlert();
      setLoggingOut(false);
    }
  }

  const currentPageTitle =
    pathname.startsWith("/admin/profile")
      ? "Profile"
      : menuItems.find((item) =>
          item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href),
        )?.name ?? "Admin Panel";

  const initials = getInitials(profile?.name);

  return (
    <div className="min-h-screen bg-slate-50 md:flex">
      {/* Sidebar */}
      <aside className="w-full border-r border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">
        <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
            <Leaf size={23} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-900">
              FreshMart
            </h2>
            <p className="text-xs font-medium text-teal-700">
              Admin Panel
            </p>
          </div>
        </div>

        <div className="p-4">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Main Menu
          </p>

          <nav className="flex gap-2 overflow-x-auto md:flex-col">
            {menuItems.map((item) => {
              const Icon = item.icon;

              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center justify-between rounded-xl px-3 py-3 text-sm font-medium transition ${
                    active
                      ? "bg-teal-50 text-teal-800"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon size={19} />
                    {item.name}
                  </span>

                  {active && <ChevronRight size={16} />}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Admin Navbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-5 backdrop-blur md:h-20 md:px-8 lg:px-10">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-800">
              {currentPageTitle}
            </p>
            <p className="hidden text-xs text-slate-400 sm:block">
              FreshMart BD Administration
            </p>
          </div>

          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Open admin profile menu"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className={`flex items-center gap-2.5 rounded-full border px-2 py-1.5 transition hover:border-teal-600 hover:bg-teal-50/50 ${
                menuOpen
                  ? "border-teal-600 bg-teal-50/60"
                  : "border-slate-200 bg-white"
              }`}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                {initials || <UserRound size={17} />}
              </span>

              <span className="hidden max-w-[140px] truncate text-left text-sm font-semibold text-slate-800 sm:block">
                {profileLoading ? "Loading..." : profile?.name || "Admin"}
              </span>

              <ChevronDown
                size={16}
                className={`mr-1 text-slate-500 transition-transform ${
                  menuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Admin profile menu"
                className="absolute right-0 top-[calc(100%+10px)] z-50 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
              >
                <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-4">
                  {profileLoading ? (
                    <p className="text-sm text-slate-500">
                      Loading account details...
                    </p>
                  ) : profile ? (
                    <div className="flex items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">
                        {initials || <UserRound size={18} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {profile.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {profile.email}
                        </p>
                        <span className="mt-2 inline-flex rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800 ring-1 ring-teal-200">
                          {formatRole(profile.role)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-red-600">
                      {profileError || "Not authenticated. Please login again."}
                    </p>
                  )}
                </div>

                <div className="p-2">
                  <Link
                    href="/admin/profile"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-teal-50 hover:text-teal-800"
                  >
                    <UserRound size={17} className="text-teal-700" />
                    My Profile
                  </Link>

                  <Link
                    href="/admin/profile?tab=password"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-teal-50 hover:text-teal-800"
                  >
                    <KeyRound size={17} className="text-teal-700" />
                    Change Password
                  </Link>

                  <Link
                    href="/admin/profile?tab=settings"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-teal-50 hover:text-teal-800"
                  >
                    <Settings size={17} className="text-teal-700" />
                    Account Settings
                  </Link>
                </div>

                <div className="border-t border-slate-100 p-2">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    <LogOut size={17} />
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
