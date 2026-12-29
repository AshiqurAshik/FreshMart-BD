import Link from 'next/link';

import {
  ArrowLeft,
  ShieldCheck,
  UserCog,
  Package,
  Layers,
  Warehouse,
  ClipboardList,
  LockKeyhole,
  Check,
  CircleAlert,
} from 'lucide-react';

import CreateAdminForm from '@/components/super_admin/CreateAdminForm';

const adminPermissions = [
  {
    title: 'Product Management',
    description:
      'Create, update and manage store products.',
    icon: Package,
  },
  {
    title: 'Category Management',
    description:
      'Organize and maintain product categories.',
    icon: Layers,
  },
  {
    title: 'Stock Management',
    description:
      'Monitor and update product availability.',
    icon: Warehouse,
  },
  {
    title: 'Order Management',
    description:
      'Review customer orders and update order status.',
    icon: ClipboardList,
  },
];

export default function CreateAdminPage() {
  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-teal">
            User Administration
          </p>

          <h2 className="mt-2 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            Create Admin Account
          </h2>

          <p className="mt-2 text-sm text-text-secondary">
            Add a new administrator to manage your store.
          </p>
        </div>

        <Link
          href="/super_admin/users"
          className="inline-flex w-fit items-center justify-center gap-2 rounded-xl border border-border-subtle bg-card-surface px-5 py-3.5 text-sm font-bold text-brand-teal shadow-sm transition hover:border-brand-teal hover:bg-soft-aqua"
        >
          <ArrowLeft size={18} />

          Back to Users
        </Link>
      </section>

      {/* Main Content */}
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Admin Creation Form */}
        <div className="min-w-0">
          <CreateAdminForm />
        </div>

        {/* Account Information Sidebar */}
        <aside className="space-y-6">
          {/* Assigned Account Settings */}
          <section className="overflow-hidden rounded-3xl border border-border-subtle bg-card-surface shadow-sm">
            <div className="relative overflow-hidden bg-text-heading p-6">
              {/* Decorative Background */}
              <div
                aria-hidden="true"
                className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-brand-aqua/10"
              />

              <div
                aria-hidden="true"
                className="absolute -bottom-16 right-16 h-32 w-32 rounded-full bg-brand-aqua/10"
              />

              <div className="relative">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-soft-aqua">
                  <ShieldCheck size={25} />
                </div>

                <h2 className="text-xl font-black text-white">
                  Account Settings
                </h2>

                <p className="mt-2 text-sm leading-6 text-white/80">
                  Default permissions for the new
                  administrator.
                </p>
              </div>
            </div>

            <div className="space-y-5 p-6">
              {/* Assigned Role */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft-aqua text-brand-teal">
                    <UserCog size={19} />
                  </div>

                  <span className="text-sm font-semibold text-text-secondary">
                    Assigned Role
                  </span>
                </div>

                <span className="rounded-full bg-soft-aqua px-3 py-1.5 text-xs font-bold text-brand-teal">
                  Admin
                </span>
              </div>

              {/* Account Status */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
                    <Check size={19} />
                  </div>

                  <span className="text-sm font-semibold text-text-secondary">
                    Account Status
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-xs font-bold text-success">
                  <span className="h-2 w-2 rounded-full bg-success" />

                  Active
                </span>
              </div>

              {/* Role Information */}
              <div className="flex items-start gap-3 border-t border-border-subtle pt-5">
                <LockKeyhole
                  size={17}
                  className="mt-0.5 shrink-0 text-brand-teal"
                />

                <p className="text-xs leading-5 text-text-secondary">
                  New accounts created here are assigned
                  the Admin role automatically.
                </p>
              </div>
            </div>
          </section>

          {/* Admin Permissions */}
          <section className="rounded-3xl border border-border-subtle bg-card-surface p-6 shadow-sm">
            <div className="mb-6">
              <h2 className="text-lg font-black text-text-heading">
                Admin Permissions
              </h2>

              <p className="mt-2 text-sm leading-6 text-text-secondary">
                Features available to administrators.
              </p>
            </div>

            <div className="space-y-5">
              {adminPermissions.map((permission) => {
                const Icon = permission.icon;

                return (
                  <div
                    key={permission.title}
                    className="flex items-start gap-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-soft-aqua text-brand-teal">
                      <Icon size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-text-heading">
                          {permission.title}
                        </h3>

                        <Check
                          size={16}
                          className="shrink-0 text-success"
                        />
                      </div>

                      <p className="mt-1 text-xs leading-5 text-text-secondary">
                        {permission.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Restricted Permissions */}
          <section className="rounded-3xl border border-warning/20 bg-warning-soft p-5">
            <div className="flex items-start gap-3">
              <CircleAlert
                size={21}
                className="mt-0.5 shrink-0 text-warning"
              />

              <div>
                <h3 className="text-sm font-bold text-warning">
                  Restricted Access
                </h3>

                <p className="mt-2 text-xs leading-5 text-warning">
                  Admins cannot create administrator
                  accounts, change user roles, manage
                  account status or delete user accounts.
                </p>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}