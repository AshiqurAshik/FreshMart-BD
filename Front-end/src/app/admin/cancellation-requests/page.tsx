"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Eye,
  FileText,
  Mail,
  Package,
  RefreshCw,
  Search,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import Swal from "sweetalert2";
import {
  closeAlert,
  confirmAction,
  extractApiErrorMessage,
  isAuthStatus,
  showAuthErrorAlert,
  showErrorAlert,
  showLoadingAlert,
  showSuccessAlert,
} from "@/lib/admin-alerts";

type CancellationStatus = "pending" | "approved" | "rejected";

type CancellationRequestItem = {
  id: string;
  order_id: string;
  user_id: string;
  order_number: string | null;
  customer_name: string;
  customer_email: string;
  order_date: string | null;
  total_amount: number | string;
  payment_method: string | null;
  payment_status: string | null;
  current_order_status: string | null;
  previous_order_status: string;
  reason: string;
  status: CancellationStatus;
  rejection_reason: string | null;
  reviewed_by: string | null;
  reviewer?: { id: string; name: string; email: string } | null;
  reviewed_at: string | null;
  stock_restored: boolean;
  created_at: string;
  updated_at: string;
};

const money = (value: number | string) =>
  `৳${Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const statusBadgeStyle: Record<CancellationStatus, string> = {
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  approved: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  rejected: "bg-red-50 text-red-700 ring-1 ring-red-200",
};

const orderStatusStyle: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  confirmed: "bg-blue-50 text-blue-700",
  processing: "bg-violet-50 text-violet-700",
  shipped: "bg-cyan-50 text-cyan-700",
  delivered: "bg-emerald-50 text-emerald-700",
  cancellation_requested: "bg-orange-50 text-orange-700",
  cancelled: "bg-red-50 text-red-700",
};

const formatOrderStatus = (status?: string | null) => {
  if (!status) return "Unknown";
  return status.replace(/_/g, " ");
};

export default function AdminCancellationRequestsPage() {
  const [requests, setRequests] = useState<CancellationRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | CancellationStatus>(
    "all",
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedRequest, setSelectedRequest] =
    useState<CancellationRequestItem | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/admin/cancellation-requests", {
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Failed to load cancellation requests.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Failed to Load Requests", message);
        }
        return;
      }

      const list: CancellationRequestItem[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.data)
          ? data.data
          : [];
      setRequests(list);
      setSelectedRequest((prev) =>
        prev ? list.find((item) => item.id === prev.id) ?? null : null,
      );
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
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    if (!selectedRequest) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busyId && !Swal.isVisible()) {
        setSelectedRequest(null);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedRequest, busyId]);

  const counts = useMemo(
    () => ({
      all: requests.length,
      pending: requests.filter((r) => r.status === "pending").length,
      approved: requests.filter((r) => r.status === "approved").length,
      rejected: requests.filter((r) => r.status === "rejected").length,
    }),
    [requests],
  );

  const filteredRequests = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return requests.filter((req) => {
      const matchesStatus =
        statusFilter === "all" || req.status === statusFilter;
      const matchesSearch =
        !keyword ||
        (req.order_number || "").toLowerCase().includes(keyword) ||
        req.order_id.toLowerCase().includes(keyword) ||
        req.customer_name.toLowerCase().includes(keyword) ||
        req.customer_email.toLowerCase().includes(keyword) ||
        req.reason.toLowerCase().includes(keyword);
      return matchesStatus && matchesSearch;
    });
  }, [requests, search, statusFilter]);

  async function handleApprove(item: CancellationRequestItem) {
    if (busyId || item.status !== "pending") return;

    const orderLabel = item.order_number || item.order_id.slice(0, 8);
    const confirmed = await confirmAction({
      title: "Approve Cancellation?",
      text: `Approve cancellation request for order ${orderLabel}? The order will be marked as cancelled and product stock will be restored once. Payment/refund info will be preserved.`,
      confirmButtonText: "Yes, approve cancellation",
      cancelButtonText: "Keep pending",
      icon: "warning",
      danger: true,
    });

    if (!confirmed) return;

    try {
      setBusyId(item.id);
      showLoadingAlert(
        "Approving Cancellation...",
        "Cancelling order and restoring product stock.",
      );

      const response = await fetch(
        `/api/admin/cancellation-requests/${encodeURIComponent(item.id)}/approve`,
        {
          method: "PATCH",
        },
      );

      const data = await response.json().catch(() => null);
      closeAlert();

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Unable to approve cancellation request.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Approval Failed", message);
        }
        return;
      }

      await showSuccessAlert(
        "Cancellation Approved",
        data?.message ||
          `Order ${orderLabel} has been cancelled and stock restored.`,
      );
      await fetchRequests();
    } catch (err) {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Approval failed.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(item: CancellationRequestItem) {
    if (busyId || item.status !== "pending") return;

    const orderLabel = item.order_number || item.order_id.slice(0, 8);
    const dialogResult = await Swal.fire({
      title: "Reject Cancellation Request?",
      text: `Order ${orderLabel} will be restored to its previous status ("${item.previous_order_status}"). Product stock will not be modified.`,
      input: "textarea",
      inputLabel: "Rejection Reason (required)",
      inputPlaceholder:
        "Explain why this cancellation request cannot be approved...",
      inputAttributes: {
        maxlength: "1000",
        "aria-label": "Rejection reason",
      },
      icon: "question",
      iconColor: "#0f766e",
      showCancelButton: true,
      confirmButtonText: "Reject Request",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
      customClass: {
        popup: "rounded-2xl border border-slate-200 shadow-xl",
        title: "text-slate-900 font-bold",
        input: "rounded-xl text-sm",
        confirmButton: "rounded-xl font-semibold",
        cancelButton: "rounded-xl font-semibold",
      },
      preConfirm: (value) => {
        const trimmed = typeof value === "string" ? value.trim() : "";
        if (!trimmed) {
          Swal.showValidationMessage("Please provide a rejection reason.");
          return false;
        }
        if (trimmed.length < 3) {
          Swal.showValidationMessage(
            "Rejection reason must be at least 3 characters.",
          );
          return false;
        }
        return trimmed;
      },
    });

    if (!dialogResult.isConfirmed || !dialogResult.value) return;

    try {
      setBusyId(item.id);
      showLoadingAlert(
        "Rejecting Request...",
        "Restoring order status and saving rejection reason.",
      );

      const response = await fetch(
        `/api/admin/cancellation-requests/${encodeURIComponent(item.id)}/reject`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            rejection_reason: String(dialogResult.value).trim(),
          }),
        },
      );

      const data = await response.json().catch(() => null);
      closeAlert();

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Unable to reject cancellation request.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Rejection Failed", message);
        }
        return;
      }

      await showSuccessAlert(
        "Cancellation Rejected",
        data?.message ||
          `Request rejected and order restored to "${item.previous_order_status}".`,
      );
      await fetchRequests();
    } catch (err) {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Rejection failed.",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <Link
              href="/admin/orders"
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-900"
            >
              <ArrowLeft size={14} />
              Back to Orders
            </Link>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Cancellation Requests
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review customer cancellation requests before cancelling orders or
              restoring stock.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchRequests}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              key: "pending" as const,
              label: "Pending Approval",
              value: counts.pending,
              icon: Clock,
              color: "bg-amber-50 text-amber-700",
            },
            {
              key: "approved" as const,
              label: "Approved",
              value: counts.approved,
              icon: CheckCircle2,
              color: "bg-emerald-50 text-emerald-700",
            },
            {
              key: "rejected" as const,
              label: "Rejected",
              value: counts.rejected,
              icon: XCircle,
              color: "bg-red-50 text-red-700",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <button
                key={stat.key}
                type="button"
                onClick={() => setStatusFilter(stat.key)}
                className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:border-teal-300 ${
                  statusFilter === stat.key
                    ? "border-teal-600 ring-2 ring-teal-100"
                    : "border-slate-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{stat.label}</p>
                    <h2 className="mt-2 text-3xl font-bold text-slate-900">
                      {loading ? "—" : stat.value}
                    </h2>
                  </div>
                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <Icon size={23} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Tabs & Search */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm md:flex-row md:items-center">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: "all", label: `All (${counts.all})` },
                { value: "pending", label: `Pending (${counts.pending})` },
                { value: "approved", label: `Approved (${counts.approved})` },
                { value: "rejected", label: `Rejected (${counts.rejected})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  statusFilter === tab.value
                    ? "bg-teal-700 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order, customer, email or reason..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            />
          </div>
        </div>

        {/* Requests List */}
        <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold text-slate-900">
              {statusFilter === "all"
                ? "All Cancellation Requests"
                : `${statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)} Requests`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {filteredRequests.length} request(s) found
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-20 text-sm text-slate-500">
              <RefreshCw size={20} className="animate-spin" />
              Loading cancellation requests...
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <AlertTriangle size={38} className="text-slate-300" />
              <h3 className="mt-4 font-semibold text-slate-700">
                No cancellation requests found
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Requests submitted by customers will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Order</th>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Order Date / Total</th>
                    <th className="px-5 py-4">Request Date</th>
                    <th className="px-5 py-4">Order Status</th>
                    <th className="px-5 py-4">Request Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRequests.map((item) => (
                    <tr key={item.id} className="align-middle hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">
                          {item.order_number || item.order_id.slice(0, 8)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          ID: {item.order_id.slice(0, 8)}...
                        </p>
                        {item.payment_method && (
                          <p className="mt-1 text-xs text-slate-500">
                            {item.payment_method} ({item.payment_status})
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {item.customer_name}
                        </p>
                        <p className="mt-1 break-all text-xs text-slate-500">
                          {item.customer_email}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">
                          {money(item.total_amount)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDateTime(item.order_date)}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-600">
                        {formatDateTime(item.created_at)}
                        {item.reviewed_at && (
                          <p className="mt-1 text-[11px] text-slate-400">
                            Reviewed: {formatDateTime(item.reviewed_at)}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                            orderStatusStyle[
                              item.current_order_status || ""
                            ] || "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {formatOrderStatus(item.current_order_status)}
                        </span>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Prev: {formatOrderStatus(item.previous_order_status)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusBadgeStyle[item.status]}`}
                        >
                          {item.status === "pending"
                            ? "Pending"
                            : item.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedRequest(item)}
                          className="inline-flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                        >
                          <Eye size={15} />
                          View Details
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

      {/* View Details Modal */}
      {selectedRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-6"
          onClick={() => !busyId && setSelectedRequest(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Cancellation request details for ${selectedRequest.order_number || selectedRequest.order_id}`}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Cancellation Request Details
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Order{" "}
                  {selectedRequest.order_number ||
                    selectedRequest.order_id.slice(0, 8)}
                </p>
              </div>
              <button
                type="button"
                disabled={busyId === selectedRequest.id}
                onClick={() => setSelectedRequest(null)}
                aria-label="Close cancellation request details"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-6 p-5 sm:p-6">
              {/* Order Information */}
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <Package size={16} className="text-teal-700" />
                  Order Information
                </h3>
                <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-400">Order ID</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">
                      {selectedRequest.order_number ||
                        selectedRequest.order_id.slice(0, 8)}
                    </p>
                    <p className="mt-0.5 break-all font-mono text-[11px] text-slate-400">
                      {selectedRequest.order_id}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Order Date</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                      <CalendarDays size={14} className="text-slate-400" />
                      {formatDateTime(selectedRequest.order_date)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Order Total</p>
                    <p className="mt-0.5 text-base font-bold text-teal-700">
                      {money(selectedRequest.total_amount)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Payment</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                      <CreditCard size={14} className="text-slate-400" />
                      <span>{selectedRequest.payment_method || "—"}</span>
                      {selectedRequest.payment_status && (
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold capitalize text-slate-600 ring-1 ring-slate-200">
                          {selectedRequest.payment_status}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs text-slate-400">
                      Current Order Status
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          orderStatusStyle[
                            selectedRequest.current_order_status || ""
                          ] || "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {formatOrderStatus(selectedRequest.current_order_status)}
                      </span>
                      <span className="text-xs text-slate-500">
                        Previous status:{" "}
                        <span className="font-semibold capitalize text-slate-700">
                          {formatOrderStatus(
                            selectedRequest.previous_order_status,
                          )}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Customer Information */}
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <UserRound size={16} className="text-teal-700" />
                  Customer Information
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                    <UserRound size={18} className="shrink-0 text-teal-700" />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">Customer Name</p>
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {selectedRequest.customer_name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
                    <Mail size={18} className="shrink-0 text-teal-700" />
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400">Customer Email</p>
                      <p className="break-all text-sm font-semibold text-slate-900">
                        {selectedRequest.customer_email || "—"}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* Cancellation Request Information */}
              <section>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <FileText size={16} className="text-teal-700" />
                  Cancellation Request Information
                </h3>
                <div className="space-y-4 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-400">Submitted On</p>
                      <p className="mt-0.5 text-sm font-semibold text-slate-800">
                        {formatDateTime(selectedRequest.created_at)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusBadgeStyle[selectedRequest.status]}`}
                    >
                      {selectedRequest.status === "pending"
                        ? "Pending Approval"
                        : selectedRequest.status}
                    </span>
                  </div>

                  <div>
                    <p className="mb-1.5 text-xs font-semibold text-slate-500">
                      Full Cancellation Reason
                    </p>
                    <div className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-800">
                      {selectedRequest.reason}
                    </div>
                  </div>
                </div>
              </section>

              {/* Admin Actions (Pending) or Final Decision (Approved / Rejected) */}
              {selectedRequest.status === "pending" ? (
                <section className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={busyId === selectedRequest.id}
                    onClick={() => handleReject(selectedRequest)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                  >
                    <XCircle size={17} />
                    Reject Cancellation
                  </button>
                  <button
                    type="button"
                    disabled={busyId === selectedRequest.id}
                    onClick={() => handleApprove(selectedRequest)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 size={17} />
                    Approve Cancellation
                  </button>
                </section>
              ) : (
                <section
                  className={`rounded-xl border p-4 ${
                    selectedRequest.status === "approved"
                      ? "border-emerald-200 bg-emerald-50"
                      : "border-red-200 bg-red-50"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {selectedRequest.status === "approved" ? (
                      <CheckCircle2
                        size={20}
                        className="mt-0.5 shrink-0 text-emerald-700"
                      />
                    ) : (
                      <XCircle
                        size={20}
                        className="mt-0.5 shrink-0 text-red-700"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1 text-sm">
                      <p
                        className={`font-bold ${
                          selectedRequest.status === "approved"
                            ? "text-emerald-900"
                            : "text-red-900"
                        }`}
                      >
                        Final Decision:{" "}
                        {selectedRequest.status === "approved"
                          ? "Approved"
                          : "Rejected"}
                      </p>
                      <p
                        className={`text-xs ${
                          selectedRequest.status === "approved"
                            ? "text-emerald-800"
                            : "text-red-800"
                        }`}
                      >
                        Decision date:{" "}
                        {formatDateTime(selectedRequest.reviewed_at)}
                      </p>
                      {selectedRequest.reviewer && (
                        <p
                          className={`text-xs ${
                            selectedRequest.status === "approved"
                              ? "text-emerald-800"
                              : "text-red-800"
                          }`}
                        >
                          Reviewed by: {selectedRequest.reviewer.name} (
                          {selectedRequest.reviewer.email})
                        </p>
                      )}
                      {selectedRequest.status === "approved" && (
                        <p className="text-xs font-medium text-emerald-800">
                          {selectedRequest.stock_restored
                            ? "Order cancelled and product stock restored."
                            : "Order cancelled."}
                        </p>
                      )}
                      {selectedRequest.status === "rejected" && (
                        <>
                          <p className="text-xs text-red-800">
                            Order restored to{" "}
                            <span className="font-semibold capitalize">
                              {formatOrderStatus(
                                selectedRequest.previous_order_status,
                              )}
                            </span>
                            . Product stock was not modified.
                          </p>
                          {selectedRequest.rejection_reason && (
                            <div className="mt-2 rounded-lg border border-red-200 bg-white/80 p-3 text-xs text-red-900">
                              <span className="font-semibold">
                                Rejection reason:{" "}
                              </span>
                              <span className="whitespace-pre-wrap break-words">
                                {selectedRequest.rejection_reason}
                              </span>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </section>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
