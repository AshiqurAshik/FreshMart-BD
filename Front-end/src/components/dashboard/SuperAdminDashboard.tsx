import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  LayoutDashboard,
  Package,
  ShieldCheck,
} from 'lucide-react';
import type { ServerSessionUser } from '@/lib/auth-server';

const adminLinks = [
  {
    title: 'Admin Overview',
    description: 'Open the main store administration workspace.',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    title: 'Manage Products',
    description: 'Create, update, and organize store inventory.',
    href: '/admin/products',
    icon: Package,
  },
  {
    title: 'Manage Orders',
    description: 'Review incoming orders and track fulfillment status.',
    href: '/admin/orders',
    icon: ClipboardList,
  },
  {
    title: 'Super Admin Panel',
    description: 'Access elevated super administrator controls.',
    href: '/super_admin',
    icon: ShieldCheck,
  },
];

export default function SuperAdminDashboard({
  user,
}: {
  user: ServerSessionUser;
}) {
  return (
    <main className="min-h-screen bg-[#F5F8F2] py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Welcome Banner */}
        <section className="rounded-3xl border border-[#193F2D]/15 bg-[#193F2D] p-6 text-white shadow-[0_16px_38px_rgba(25,63,45,0.2)] sm:p-8">
          <div className="mb-5 flex items-center gap-2.5">
            <img
              src="/images/freshmart-logo.png"
              alt="FreshMartBD"
              className="h-11 w-11 object-contain"
            />
            <span className="text-xl font-black tracking-tight">
              <span className="text-white">FreshMart</span>
              <span className="text-[#A9D58D]">BD</span>
            </span>
          </div>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A9D58D]/25 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9D58D]">
                <ShieldCheck size={13} />
                Super Admin Dashboard
              </span>
              <h1 className="mt-3 text-3xl font-black tracking-tight text-white">
                Welcome, {user.name}
              </h1>
              <p className="mt-1.5 text-sm text-white/75">
                Signed in as verified super administrator ({user.email}).
              </p>
            </div>

            <Link
              href="/admin/products"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#A9D58D] px-6 py-3 text-sm font-bold text-[#193F2D] transition hover:bg-white"
            >
              Manage Products
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        {/* Admin Controls */}
        <section className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {adminLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-2xl border border-[#193F2D]/10 bg-[#FFFFFF] p-6 shadow-[0_8px_24px_rgba(25,63,45,0.04)] transition hover:-translate-y-0.5 hover:border-[#245B3C]"
              >
                <div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F5F8F2] text-[#193F2D] transition group-hover:bg-[#A9D58D]/35">
                    <Icon size={20} strokeWidth={2.2} />
                  </span>
                  <h2 className="mt-4 text-base font-bold text-[#193F2D]">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#829084]">
                    {item.description}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#245B3C]">
                  Open
                  <ArrowRight
                    size={14}
                    className="transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            );
          })}
        </section>
      </div>
    </main>
  );
}
