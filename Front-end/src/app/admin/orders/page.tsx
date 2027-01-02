"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  ShoppingBag,
  Clock,
  CheckCircle,
  Truck,
  Eye,
  X,
  Package,
  MapPin,
  Phone,
  Mail,
  CalendarDays,
} from "lucide-react";
import {
  closeAlert,
  confirmAction,
  extractApiErrorMessage,
  isAuthStatus,
  showAuthErrorAlert,
  showErrorAlert,
  showLoadingAlert,
  showSuccessAlert,
  showWarningAlert,
} from "@/lib/admin-alerts";

const COD_PAYMENT_WARNING_TITLE = "Payment Collection Required";
const COD_PAYMENT_WARNING_MESSAGE =
  "Please collect the cash payment from the customer and mark the payment as Paid before completing delivery.";

const isCodPendingPayment = (order: Pick<Order, "payment_method" | "payment_status">) =>
  order.payment_method?.toUpperCase() === "COD" &&
  order.payment_status?.toLowerCase() === "pending";

type OrderItem = {
  product_id: string;
  name: string;
  brand?: string;
  image_url?: string;
  price: number;
  quantity: number;
  unit: string;
};

type Order = {
  id: string;
  order_number: string;
  user_email: string;
  items: OrderItem[];
  recipient_name: string;
  phone: string;
  delivery_address: string;
  area: string;
  city: string;
  delivery_zone: string;
  subtotal: number;
  delivery_charge: number;
  product_discount_amount?: number;
  promo_code?: string | null;
  promo_discount_amount?: number;
  discount_amount: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  customer_note?: string;
  created_at?: string;
};

const statuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancellation_requested",
  "cancelled",
];

const editableStatuses = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const paymentStatuses = ["pending", "paid", "failed"];

const money = (value: number | string) =>
  `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const statusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-violet-50 text-violet-700",
  shipped: "bg-cyan-50 text-cyan-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancellation_requested: "bg-orange-50 text-orange-700",
  cancelled: "bg-red-50 text-red-700",
};

const formatStatusLabel = (status: string) => status.replace(/_/g, " ");

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        statusStyle[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {formatStatusLabel(status)}
    </span>
  );
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch("/api/admin/orders", {
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Failed to load orders.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Failed to Load Orders", message);
        }
        return;
      }

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : [];

      setOrders(list);
    } catch (err) {
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const keyword = search.toLowerCase();

      const matchesSearch =
        order.order_number?.toLowerCase().includes(keyword) ||
        order.recipient_name?.toLowerCase().includes(keyword) ||
        order.user_email?.toLowerCase().includes(keyword) ||
        order.phone?.toLowerCase().includes(keyword);

      const matchesStatus =
        filter === "all" || order.order_status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, filter]);

  const stats = useMemo(
    () => [
      {
        label: "Total Orders",
        value: orders.length,
        icon: ShoppingBag,
        color: "bg-teal-50 text-teal-700",
      },
      {
        label: "Pending",
        value: orders.filter((o) => o.order_status === "pending").length,
        icon: Clock,
        color: "bg-amber-50 text-amber-700",
      },
      {
        label: "Delivered",
        value: orders.filter((o) => o.order_status === "delivered").length,
        icon: CheckCircle,
        color: "bg-emerald-50 text-emerald-700",
      },
      {
        label: "Shipped",
        value: orders.filter((o) => o.order_status === "shipped").length,
        icon: Truck,
        color: "bg-blue-50 text-blue-700",
      },
    ],
    [orders],
  );

  async function updateOrder(
    order: Order,
    field: "order_status" | "payment_status",
    value: string,
  ) {
    if (updatingId) return;

    const currentValue =
      field === "order_status" ? order.order_status : order.payment_status;

    if (value === currentValue) return;

    if (
      field === "order_status" &&
      value === "delivered" &&
      isCodPendingPayment(order)
    ) {
      await showWarningAlert(
        COD_PAYMENT_WARNING_TITLE,
        COD_PAYMENT_WARNING_MESSAGE,
      );
      return;
    }

    const fieldLabel =
      field === "order_status" ? "order status" : "payment status";
    const isDestructive =
      field === "order_status" && value === "cancelled";
    const isCodPaymentConfirmation =
      field === "payment_status" &&
      value === "paid" &&
      isCodPendingPayment(order);

    const confirmed = await confirmAction({
      title: isCodPaymentConfirmation
        ? "Confirm Payment Collection?"
        : `Change ${field === "order_status" ? "Order Status" : "Payment Status"}?`,
      text: isCodPaymentConfirmation
        ? `Confirm that cash payment of ${money(order.total_amount)} has been collected for ${order.order_number} and mark the payment as Paid?`
        : `Update ${order.order_number} ${fieldLabel} from "${currentValue}" to "${value}"?`,
      confirmButtonText: isDestructive
        ? "Yes, cancel order"
        : isCodPaymentConfirmation
          ? "Yes, mark as Paid"
          : "Yes, update",
      cancelButtonText: isCodPaymentConfirmation ? "Cancel" : "Keep current",
      icon: isDestructive ? "warning" : "question",
      danger: isDestructive,
    });

    if (!confirmed) return;

    try {
      setUpdatingId(order.id);
      showLoadingAlert(
        "Updating Order...",
        "Please wait while we update the status.",
      );

      const body = {
        order_status:
          field === "order_status" ? value : order.order_status,
        payment_status:
          field === "payment_status" ? value : order.payment_status,
      };

      const response = await fetch(
        `/api/admin/orders/${order.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        },
      );

      const data = await response.json().catch(() => null);
      closeAlert();

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Unable to update order.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else if (message === COD_PAYMENT_WARNING_MESSAGE) {
          await showWarningAlert(COD_PAYMENT_WARNING_TITLE, message);
        } else {
          await showErrorAlert("Update Failed", message);
        }
        return;
      }

      setOrders((previous) =>
        previous.map((item) =>
          item.id === order.id
            ? {
                ...item,
                order_status: body.order_status,
                payment_status: body.payment_status,
              }
            : item,
        ),
      );

      setSelectedOrder((previous) =>
        previous?.id === order.id
          ? {
              ...previous,
              order_status: body.order_status,
              payment_status: body.payment_status,
            }
          : previous,
      );

      await showSuccessAlert(
        field === "payment_status"
          ? "Payment Status Updated"
          : "Order Status Updated",
        `Order ${order.order_number} ${fieldLabel} updated to "${value}".`,
      );
    } catch (err) {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Update failed.",
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const terminalStatus = (status: string) =>
    status === "delivered" || status === "cancelled";

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-teal-700">
              FreshMart Administration
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Orders Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage customer orders and delivery status.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/cancellation-requests"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 shadow-sm hover:bg-amber-100"
            >
              Cancellation Requests
            </Link>
            <button
              onClick={fetchOrders}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
              Refresh Orders
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{stat.label}</p>
                    <h2 className="mt-2 text-3xl font-bold text-slate-900">
                      {stat.value}
                    </h2>
                  </div>
                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <Icon size={23} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Search and Filter */}
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order ID, customer, email or phone..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-600"
            >
              <option value="all">All Orders</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {formatStatusLabel(status)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Orders Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-bold text-slate-900">All Orders</h2>
              <p className="mt-1 text-xs text-slate-500">
                {filteredOrders.length} order(s) found
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-500">
              <RefreshCw size={20} className="animate-spin" />
              Loading orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <ShoppingBag size={40} className="text-slate-300" />
              <h3 className="mt-4 font-semibold text-slate-700">
                No orders found
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Orders will appear here when available.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Order</th>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Date</th>
                    <th className="px-5 py-4">Total</th>
                    <th className="px-5 py-4">Payment</th>
                    <th className="px-5 py-4">Order Status</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-800">
                          {order.order_number}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {order.items?.length || 0} item(s)
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {order.recipient_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {order.user_email}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString()
                          : "—"}
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-800">
                        {money(order.total_amount)}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-700">
                          {order.payment_method}
                        </p>
                        <StatusBadge status={order.payment_status} />
                        {isCodPendingPayment(order) &&
                          !terminalStatus(order.order_status) &&
                          order.order_status !== "cancellation_requested" && (
                            <button
                              type="button"
                              disabled={updatingId === order.id}
                              onClick={() =>
                                updateOrder(order, "payment_status", "paid")
                              }
                              className="mt-1.5 block rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              Mark as Paid
                            </button>
                          )}
                      </td>

                      <td className="px-5 py-4">
                        {order.order_status === "cancellation_requested" ? (
                          <div className="flex flex-col items-start gap-1">
                            <StatusBadge status={order.order_status} />
                            <Link
                              href="/admin/cancellation-requests"
                              className="text-[11px] font-semibold text-teal-700 hover:underline"
                            >
                              Review request
                            </Link>
                          </div>
                        ) : (
                          <select
                            value={order.order_status}
                            disabled={
                              updatingId === order.id ||
                              terminalStatus(order.order_status)
                            }
                            onChange={(e) =>
                              updateOrder(order, "order_status", e.target.value)
                            }
                            className="max-w-36 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold capitalize outline-none focus:border-teal-600 disabled:cursor-not-allowed disabled:bg-slate-100"
                          >
                            {editableStatuses.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        )}
                        {updatingId === order.id && (
                          <p className="mt-1 text-xs text-teal-700">
                            Updating...
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                        >
                          <Eye size={15} />
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Order Details
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {selectedOrder.order_number}
                </p>
              </div>

              <button
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6 p-5">

              {/* Customer */}
              <section>
                <h3 className="mb-3 font-bold text-slate-800">
                  Customer Information
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                    <Package className="text-teal-700" size={19} />
                    <div>
                      <p className="text-xs text-slate-400">Customer</p>
                      <p className="text-sm font-semibold">
                        {selectedOrder.recipient_name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                    <Phone className="text-teal-700" size={19} />
                    <div>
                      <p className="text-xs text-slate-400">Phone</p>
                      <p className="text-sm font-semibold">
                        {selectedOrder.phone}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 sm:col-span-2">
                    <Mail className="text-teal-700" size={19} />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">Email</p>
                      <p className="break-all text-sm font-semibold">
                        {selectedOrder.user_email}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Delivery */}
              <section>
                <h3 className="mb-3 font-bold text-slate-800">
                  Delivery Information
                </h3>

                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="flex gap-3">
                    <MapPin size={20} className="shrink-0 text-teal-700" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        {selectedOrder.delivery_address}
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {selectedOrder.area}, {selectedOrder.city}
                      </p>
                      <p className="mt-2 text-xs capitalize text-slate-500">
                        {selectedOrder.delivery_zone?.replace("_", " ")}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Products */}
              <section>
                <h3 className="mb-3 font-bold text-slate-800">
                  Ordered Products
                </h3>

                <div className="overflow-x-auto rounded-xl border border-slate-100">
                  <table className="w-full min-w-[450px] text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500">
                      <tr>
                        <th className="px-4 py-3 text-left">Product</th>
                        <th className="px-4 py-3 text-center">Quantity</th>
                        <th className="px-4 py-3 text-right">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedOrder.items || []).map((item, index) => (
                        <tr key={`${item.product_id}-${index}`}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-800">
                              {item.name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {item.brand || ""}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-center">
                            {item.quantity} {item.unit}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold">
                            {money(item.price * item.quantity)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Payment Summary */}
              <section>
                <h3 className="mb-3 font-bold text-slate-800">
                  Payment Summary
                </h3>

                <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Subtotal</span>
                    <span>{money(selectedOrder.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Delivery Charge</span>
                    <span>{money(selectedOrder.delivery_charge)}</span>
                  </div>
                  {Number(selectedOrder.product_discount_amount ?? 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Product Discounts</span>
                      <span>
                        -{money(Number(selectedOrder.product_discount_amount))}
                      </span>
                    </div>
                  )}
                  {Number(selectedOrder.promo_discount_amount ?? 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>
                        Promo Discount
                        {selectedOrder.promo_code
                          ? ` (${selectedOrder.promo_code})`
                          : ""}
                      </span>
                      <span>
                        -{money(Number(selectedOrder.promo_discount_amount))}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Discount</span>
                    <span>{money(selectedOrder.discount_amount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold">
                    <span>Total</span>
                    <span className="text-teal-700">
                      {money(selectedOrder.total_amount)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span className="text-slate-500">Payment Method</span>
                    <span className="font-semibold">
                      {selectedOrder.payment_method}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Status</span>
                    <span className="font-semibold capitalize">
                      {selectedOrder.payment_status}
                    </span>
                  </div>
                </div>
              </section>

              {/* Status Update */}
              <section>
                <h3 className="mb-3 font-bold text-slate-800">
                  Update Order Status
                </h3>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-500">
                      Order Status
                    </label>
                    {selectedOrder.order_status === "cancellation_requested" ? (
                      <div className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-2.5 text-xs text-orange-800">
                        <p className="font-semibold">
                          Pending Cancellation Request
                        </p>
                        <Link
                          href="/admin/cancellation-requests"
                          className="mt-1 inline-block font-semibold text-teal-700 hover:underline"
                        >
                          Open Cancellation Requests to approve or reject
                        </Link>
                      </div>
                    ) : (
                      <select
                        value={selectedOrder.order_status}
                        disabled={
                          updatingId === selectedOrder.id ||
                          terminalStatus(selectedOrder.order_status)
                        }
                        onChange={(e) =>
                          updateOrder(
                            selectedOrder,
                            "order_status",
                            e.target.value,
                          )
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm capitalize outline-none focus:border-teal-600 disabled:bg-slate-100"
                      >
                        {editableStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-semibold text-slate-500">
                      Payment Status
                    </label>
                    <select
                      value={selectedOrder.payment_status}
                      disabled={updatingId === selectedOrder.id}
                      onChange={(e) =>
                        updateOrder(
                          selectedOrder,
                          "payment_status",
                          e.target.value,
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm capitalize outline-none focus:border-teal-600 disabled:bg-slate-100"
                    >
                      {paymentStatuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {selectedOrder.customer_note && (
                <section>
                  <h3 className="mb-2 font-bold text-slate-800">
                    Customer Note
                  </h3>
                  <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                    {selectedOrder.customer_note}
                  </p>
                </section>
              )}

              {selectedOrder.created_at && (
                <p className="flex items-center gap-2 text-xs text-slate-400">
                  <CalendarDays size={15} />
                  Ordered on{" "}
                  {new Date(selectedOrder.created_at).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}