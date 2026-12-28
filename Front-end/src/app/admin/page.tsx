
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Package,
  ShoppingCart,
  Users,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle2,
  Truck,
  ArrowUpRight,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  extractApiErrorMessage,
  isAuthStatus,
  showAuthErrorAlert,
  showErrorAlert,
} from "@/lib/admin-alerts";

type Product = {
  id: string;
  name: string;
};

type Order = {
  id: string;
  order_number?: string;
  user_email?: string;
  recipient_name?: string;
  total_amount?: number | string;
  payment_status?: string;
  order_status?: string;
  created_at?: string;
};

type WeeklySaleDay = {
  date: Date;
  label: string;
  amount: number;
};

function getArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];

  if (data && typeof data === "object" && "data" in data) {
    const nested = (data as { data: unknown }).data;
    if (Array.isArray(nested)) return nested as T[];
  }

  return [];
}

function formatMoney(amount: number) {
  return `৳${amount.toLocaleString("en-BD", {
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [weeklySales, setWeeklySales] = useState<WeeklySaleDay[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);

    try {
      const [productResponse, orderResponse] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/orders", { cache: "no-store" }),
      ]);

      if (!productResponse.ok || !orderResponse.ok) {
        const failedResponse = !productResponse.ok
          ? productResponse
          : orderResponse;
        const failedPayload = await failedResponse.json().catch(() => null);
        const message = extractApiErrorMessage(
          failedPayload,
          "Unable to load dashboard data. Please check your admin login.",
        );

        if (isAuthStatus(failedResponse.status)) {
          await showAuthErrorAlert(message, failedResponse.status);
        } else {
          await showErrorAlert("Dashboard Load Failed", message);
        }
        return;
      }

      const [productData, orderData] = await Promise.all([
        productResponse.json(),
        orderResponse.json(),
      ]);

      setProducts(getArray<Product>(productData));
      setOrders(getArray<Order>(orderData));
    } catch (err) {
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = useMemo(() => {
    const customers = new Set(
      orders
        .map((order) => order.user_email?.toLowerCase())
        .filter(Boolean),
    );

    const paidRevenue = orders.reduce((total, order) => {
      if (order.payment_status?.toLowerCase() !== "paid") return total;
      return total + Number(order.total_amount || 0);
    }, 0);

    return [
      {
        title: "Total Products",
        value: products.length.toLocaleString(),
        icon: Package,
        color: "bg-blue-50 text-blue-600",
        note: "Products in store",
      },
      {
        title: "Total Orders",
        value: orders.length.toLocaleString(),
        icon: ShoppingCart,
        color: "bg-purple-50 text-purple-600",
        note: "All customer orders",
      },
      {
        title: "Customers (Ordered)",
        value: customers.size.toLocaleString(),
        icon: Users,
        color: "bg-orange-50 text-orange-600",
        note: "Unique customer emails in orders",
      },
      {
        title: "Paid Revenue",
        value: formatMoney(paidRevenue),
        icon: DollarSign,
        color: "bg-emerald-50 text-emerald-600",
        note: "Orders with paid payment status",
      },
    ];
  }, [products, orders]);

  const orderStatuses = [
    { name: "Pending", key: "pending", icon: Clock },
    { name: "Processing", key: "processing", icon: Package },
    { name: "Shipped", key: "shipped", icon: Truck },
    { name: "Delivered", key: "delivered", icon: CheckCircle2 },
  ];

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort(
          (a, b) =>
            new Date(b.created_at || 0).getTime() -
            new Date(a.created_at || 0).getTime(),
        )
        .slice(0, 5),
    [orders],
  );

  useEffect(() => {
    const days: WeeklySaleDay[] = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));

      return {
        date,
        label: date.toLocaleDateString("en", { weekday: "short" }),
        amount: 0,
      };
    });

    orders.forEach((order) => {
      if (order.payment_status?.toLowerCase() !== "paid" || !order.created_at) {
        return;
      }

      const orderDate = new Date(order.created_at);
      const day = days.find(
        (item) => item.date.toDateString() === orderDate.toDateString(),
      );

      if (day) day.amount += Number(order.total_amount || 0);
    });

    setWeeklySales(days);
  }, [orders]);

  const maxSales = Math.max(...weeklySales.map((day) => day.amount), 1);

  return (
    <div className="min-h-screen p-5 md:p-8 lg:p-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-medium text-teal-700">
            FreshMart BD / Admin
          </p>
          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your grocery store from one place.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <Link
            href="/admin/products"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            <Plus size={18} />
            Add Product
          </Link>
        </div>
      </header>

      <section className="relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-teal-800 to-teal-600 p-6 text-white md:p-8">
        <div className="relative z-10 max-w-xl">
          <p className="mb-2 text-sm font-medium text-teal-100">
            ADMIN CONTROL CENTER
          </p>
          <h2 className="text-2xl font-bold md:text-3xl">
            Welcome to FreshMart Admin!
          </h2>
          <p className="mt-3 text-sm leading-6 text-teal-50">
            Manage products, categories and customer orders from your admin
            dashboard.
          </p>
        </div>
        <div className="pointer-events-none absolute -right-8 -top-12 h-52 w-52 rounded-full border-[25px] border-white/10" />
      </section>

      <section className="mb-8">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">Store Overview</h2>
          <p className="text-sm text-slate-500">
            Your store performance at a glance.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>
                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <Icon size={21} />
                  </div>
                </div>

                <h3 className="mt-5 break-words text-2xl font-bold text-slate-900">
                  {loading ? "..." : stat.value}
                </h3>

                <p className="mt-2 text-xs text-slate-400">{stat.note}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-slate-900">Sales Overview</h2>
              <p className="mt-1 text-sm text-slate-500">
                Paid revenue during the last 7 days
              </p>
            </div>
            <TrendingUp className="text-teal-700" size={24} />
          </div>

          <div className="mt-8 flex h-52 items-end justify-around gap-3 border-b border-slate-100 pb-2">
            {loading || weeklySales.length === 0 ? (
              <p className="w-full self-center text-center text-sm text-slate-400">
                Loading sales data...
              </p>
            ) : (
              weeklySales.map((day) => (
                <div
                  key={day.label}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-[10px] text-slate-500">
                    {day.amount > 0 ? formatMoney(day.amount) : ""}
                  </span>
                  <div
                    className="w-full max-w-12 rounded-t-lg bg-teal-600 transition-all"
                    style={{
                      height: `${Math.max((day.amount / maxSales) * 75, 3)}%`,
                    }}
                  />
                  <span className="text-xs text-slate-500">{day.label}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-bold text-slate-900">Order Status</h2>
          <p className="mt-1 text-sm text-slate-500">
            Orders by current status
          </p>

          <div className="mt-6 space-y-5">
            {orderStatuses.map((status) => {
              const Icon = status.icon;
              const count = orders.filter(
                (order) =>
                  order.order_status?.toLowerCase() === status.key,
              ).length;

              return (
                <div
                  key={status.key}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                      <Icon size={18} />
                    </div>
                    <span className="text-sm font-medium text-slate-700">
                      {status.name}
                    </span>
                  </div>
                  <span className="text-sm font-bold text-slate-900">
                    {loading ? "—" : count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-slate-900">Recent Orders</h2>
            <p className="mt-1 text-sm text-slate-500">
              Latest customer orders
            </p>
          </div>

          <Link
            href="/admin/orders"
            className="flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900"
          >
            View All
            <ArrowUpRight size={16} />
          </Link>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-400">
            Loading orders...
          </p>
        ) : recentOrders.length === 0 ? (
          <div className="mt-6 flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center">
            <ShoppingCart size={32} className="text-slate-300" />
            <p className="mt-3 font-medium text-slate-600">No orders found</p>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                  <th className="px-3 py-3">Order</th>
                  <th className="px-3 py-3">Customer</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">Amount</th>
                  <th className="px-3 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-slate-50">
                    <td className="px-3 py-4 font-semibold text-slate-800">
                      {order.order_number || order.id.slice(0, 8)}
                    </td>
                    <td className="px-3 py-4 text-slate-600">
                      {order.recipient_name || order.user_email || "Customer"}
                    </td>
                    <td className="px-3 py-4 text-slate-500">
                      {order.created_at
                        ? new Date(order.created_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="px-3 py-4 font-medium text-slate-800">
                      {formatMoney(Number(order.total_amount || 0))}
                    </td>
                    <td className="px-3 py-4">
                      <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium capitalize text-teal-700">
                        {order.order_status || "Unknown"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
