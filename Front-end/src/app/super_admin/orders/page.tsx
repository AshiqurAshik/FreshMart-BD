'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  ShoppingBag,
  Clock3,
  CheckCircle2,
  Banknote,
  Search,
  RefreshCw,
  RotateCcw,
  Eye,
  Ban,
  X,
  CircleCheck,
  CircleAlert,
  LoaderCircle,
  MapPin,
  CreditCard,
} from 'lucide-react';

import Pagination from '@/components/super_admin/Pagination';
import { showWarningAlert } from '@/lib/admin-alerts';
import { formatCurrency } from '@/lib/super-admin-analytics-data';

const COD_PAYMENT_WARNING_TITLE = 'Payment Collection Required';
const COD_PAYMENT_WARNING_MESSAGE =
  'Please collect the cash payment from the customer and mark the payment as Paid before completing delivery.';
import {
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  type OrderStatus,
  type PaymentStatus,
  type StoreOrder,
} from '@/lib/super-admin-store-types';

function extractMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object' || !('message' in payload)) {
    return fallback;
  }
  const msg = (payload as { message?: unknown }).message;
  if (Array.isArray(msg)) {
    return msg.filter((x): x is string => typeof x === 'string').join(' ') || fallback;
  }
  return typeof msg === 'string' && msg.trim() !== '' ? msg : fallback;
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function formatLabel(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(dateString?: string): string {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-BD', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getOrderStatusBadge(status: OrderStatus): string {
  switch (status) {
    case 'delivered':
      return 'bg-success-soft text-success';
    case 'cancelled':
      return 'bg-error-soft text-error';
    case 'shipped':
    case 'processing':
      return 'bg-soft-aqua text-brand-teal';
    case 'confirmed':
      return 'bg-emerald-50 text-emerald-700';
    default:
      return 'bg-warning-soft text-warning';
  }
}

function getPaymentStatusBadge(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'bg-success-soft text-success';
    case 'failed':
      return 'bg-error-soft text-error';
    default:
      return 'bg-warning-soft text-warning';
  }
}

export default function SuperAdminOrdersPage() {
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [search, setSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [selectedOrder, setSelectedOrder] = useState<StoreOrder | null>(null);
  const [nextOrderStatus, setNextOrderStatus] = useState<OrderStatus>('pending');
  const [nextPaymentStatus, setNextPaymentStatus] = useState<PaymentStatus>('pending');
  const [statusError, setStatusError] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<StoreOrder | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const detailDialogRef = useRef<HTMLDialogElement>(null);
  const cancelDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = detailDialogRef.current;
    if (selectedOrder) dialog?.showModal();
    else dialog?.close();
  }, [selectedOrder]);

  useEffect(() => {
    const dialog = cancelDialogRef.current;
    if (cancelTarget) dialog?.showModal();
    else dialog?.close();
  }, [cancelTarget]);

  const fetchOrders = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);

    try {
      const response = await fetch('/api/orders', {
        cache: 'no-store',
        credentials: 'include',
      });
      const payload = await readJson(response);

      if (!response.ok) {
        setLoadError(extractMessage(payload, 'Unable to load orders.'));
        return;
      }

      const raw = Array.isArray(payload) ? payload : [];
      const normalized: StoreOrder[] = raw.map((order: StoreOrder) => ({
        ...order,
        subtotal: Number(order.subtotal) || 0,
        delivery_charge: Number(order.delivery_charge) || 0,
        product_discount_amount: Number(order.product_discount_amount) || 0,
        promo_code: order.promo_code ?? null,
        promo_discount_amount: Number(order.promo_discount_amount) || 0,
        discount_amount: Number(order.discount_amount) || 0,
        total_amount: Number(order.total_amount) || 0,
        items: Array.isArray(order.items) ? order.items : [],
      }));

      setOrders(normalized);
      setLoadError('');
    } catch {
      setLoadError('Unable to connect to the server. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!active) return;
      await fetchOrders(false);
    }
    init();
    return () => {
      active = false;
    };
  }, [fetchOrders]);

  const summary = useMemo(() => {
    let pending = 0;
    let delivered = 0;
    let revenue = 0;

    for (const order of orders) {
      if (order.order_status === 'pending') pending += 1;
      if (order.order_status === 'delivered') delivered += 1;
      if (order.order_status !== 'cancelled') revenue += order.total_amount;
    }

    return {
      total: orders.length,
      pending,
      delivered,
      revenue,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesSearch =
        keyword === '' ||
        order.order_number.toLowerCase().includes(keyword) ||
        order.recipient_name.toLowerCase().includes(keyword) ||
        order.user_email.toLowerCase().includes(keyword) ||
        order.phone.toLowerCase().includes(keyword);

      const matchesOrderStatus =
        orderStatusFilter === 'all' || order.order_status === orderStatusFilter;

      const matchesPaymentStatus =
        paymentStatusFilter === 'all' ||
        order.payment_status === paymentStatusFilter;

      return matchesSearch && matchesOrderStatus && matchesPaymentStatus;
    });
  }, [orders, search, orderStatusFilter, paymentStatusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / itemsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const currentOrders = filteredOrders.slice(
    (safeCurrentPage - 1) * itemsPerPage,
    safeCurrentPage * itemsPerPage,
  );

  const hasFilters =
    search.trim() !== '' ||
    orderStatusFilter !== 'all' ||
    paymentStatusFilter !== 'all';

  const openOrderModal = (order: StoreOrder) => {
    setSelectedOrder(order);
    setNextOrderStatus(order.order_status);
    setNextPaymentStatus(order.payment_status);
    setStatusError('');
  };

  const canCancelOrder = (order: StoreOrder) =>
    !['delivered', 'cancelled', 'shipped'].includes(order.order_status);

  const isTerminalOrder = (order: StoreOrder) =>
    order.order_status === 'delivered' || order.order_status === 'cancelled';

  const handleUpdateStatus = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedOrder || savingStatus) return;

    const isCodOrder = selectedOrder.payment_method?.toUpperCase() === 'COD';
    if (
      isCodOrder &&
      nextOrderStatus === 'delivered' &&
      nextPaymentStatus === 'pending'
    ) {
      setStatusError(COD_PAYMENT_WARNING_MESSAGE);
      await showWarningAlert(
        COD_PAYMENT_WARNING_TITLE,
        COD_PAYMENT_WARNING_MESSAGE,
        { target: detailDialogRef.current ?? undefined },
      );
      return;
    }

    try {
      setSavingStatus(true);
      setStatusError('');

      const response = await fetch(
        `/api/orders/${encodeURIComponent(selectedOrder.id)}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            order_status: nextOrderStatus,
            payment_status: nextPaymentStatus,
          }),
        },
      );

      const payload = await readJson(response);

      if (!response.ok) {
        const message = extractMessage(payload, 'Unable to update order status.');
        setStatusError(message);
        if (message === COD_PAYMENT_WARNING_MESSAGE) {
          await showWarningAlert(COD_PAYMENT_WARNING_TITLE, message, {
            target: detailDialogRef.current ?? undefined,
          });
        }
        return;
      }

      const orderNo = selectedOrder.order_number;
      setSelectedOrder(null);
      setSuccessMessage(`Order #${orderNo} updated successfully.`);
      setErrorMessage('');
      await fetchOrders(true);
    } catch {
      setStatusError('Network error. Please try again.');
    } finally {
      setSavingStatus(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget || cancelling) return;

    try {
      setCancelling(true);
      setCancelError('');

      const response = await fetch(
        `/api/orders/${encodeURIComponent(cancelTarget.id)}/cancel`,
        {
          method: 'PATCH',
          credentials: 'include',
        },
      );

      const payload = await readJson(response);

      if (!response.ok) {
        setCancelError(extractMessage(payload, 'Unable to cancel order.'));
        return;
      }

      const cancelledNo = cancelTarget.order_number;
      setCancelTarget(null);
      setSuccessMessage(`Order #${cancelledNo} cancelled successfully.`);
      setErrorMessage('');
      await fetchOrders(true);
    } catch {
      setCancelError('Network error. Please try again.');
    } finally {
      setCancelling(false);
    }
  };

  const inputStyle =
    'w-full rounded-xl border border-border-subtle bg-page-bg px-4 py-3 text-sm text-text-heading outline-none transition placeholder:text-text-secondary/60 focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua';

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand-teal">
            Store Management
          </p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
            Order &amp; Payment Management
          </h2>
          <p className="mt-2 text-sm text-text-secondary">
            Review customer orders, track payment statuses, and update fulfillment.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchOrders(true)}
          disabled={loading || refreshing}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-border-subtle bg-card-surface px-5 py-3 text-sm font-bold text-text-heading shadow-sm transition hover:border-brand-teal/40 hover:bg-soft-aqua hover:text-brand-teal disabled:opacity-60"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh Orders'}
        </button>
      </section>

      {/* KPI Cards */}
      {!loading && !loadError && (
        <section className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
          <div className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
              <ShoppingBag size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Total Orders
            </p>
            <p className="mt-1.5 text-2xl font-black text-text-heading">
              {summary.total}
            </p>
          </div>

          <div className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-warning-soft text-warning">
              <Clock3 size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Pending Orders
            </p>
            <p className="mt-1.5 text-2xl font-black text-text-heading">
              {summary.pending}
            </p>
          </div>

          <div className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-success-soft text-success">
              <CheckCircle2 size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Delivered
            </p>
            <p className="mt-1.5 text-2xl font-black text-text-heading">
              {summary.delivered}
            </p>
          </div>

          <div className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
              <Banknote size={22} />
            </div>
            <p className="text-xs font-bold uppercase tracking-wide text-text-secondary">
              Gross Revenue
            </p>
            <p className="mt-1.5 text-2xl font-black text-text-heading">
              {formatCurrency(summary.revenue)}
            </p>
          </div>
        </section>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-success/20 bg-success-soft px-5 py-4 text-success"
        >
          <div className="flex items-center gap-3 text-sm font-semibold">
            <CircleCheck size={20} className="shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss success"
            className="rounded-lg p-1 hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-error-border bg-error-soft px-5 py-4 text-error"
        >
          <div className="flex items-center gap-3 text-sm font-semibold">
            <CircleAlert size={20} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage('')}
            aria-label="Dismiss error"
            className="rounded-lg p-1 hover:bg-white"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Main Orders Table */}
      <section className="overflow-hidden rounded-3xl border border-border-subtle bg-card-surface shadow-sm">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <LoaderCircle size={30} className="animate-spin text-brand-teal" />
            <p className="mt-3 text-sm font-semibold text-text-secondary">
              Loading orders...
            </p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <CircleAlert size={36} className="text-error" />
            <p className="mt-3 text-sm font-semibold text-text-heading">{loadError}</p>
            <button
              type="button"
              onClick={() => fetchOrders(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-bold text-white"
            >
              <RefreshCw size={15} />
              Retry
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-black text-text-heading">All Orders</h3>
                  <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                    {filteredOrders.length}
                  </span>
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setOrderStatusFilter('all');
                      setPaymentStatusFilter('all');
                      setCurrentPage(1);
                    }}
                    className="flex items-center gap-1.5 text-sm font-bold text-brand-teal"
                  >
                    <RotateCcw size={15} />
                    Clear Filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_190px_190px]">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                  />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search by order #, recipient, email or phone..."
                    className="w-full rounded-xl border border-border-subtle bg-page-bg py-3 pl-11 pr-4 text-sm text-text-heading outline-none transition focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua"
                  />
                </div>

                <select
                  value={orderStatusFilter}
                  aria-label="Filter by order status"
                  onChange={(e) => {
                    setOrderStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className={inputStyle}
                >
                  <option value="all">All Order Statuses</option>
                  {ORDER_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {formatLabel(status)}
                    </option>
                  ))}
                </select>

                <select
                  value={paymentStatusFilter}
                  aria-label="Filter by payment status"
                  onChange={(e) => {
                    setPaymentStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  className={inputStyle}
                >
                  <option value="all">All Payment Statuses</option>
                  {PAYMENT_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {formatLabel(status)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {currentOrders.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                <ShoppingBag size={36} className="text-brand-teal" />
                <p className="mt-3 text-base font-bold text-text-heading">
                  No orders found
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left">
                  <thead className="bg-page-bg">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Order
                      </th>
                      <th className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Customer
                      </th>
                      <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Total
                      </th>
                      <th className="px-4 py-4 text-center text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Payment
                      </th>
                      <th className="px-4 py-4 text-center text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Status
                      </th>
                      <th className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-border-subtle last:border-0 hover:bg-page-bg"
                      >
                        <td className="px-6 py-4">
                          <p className="text-sm font-bold text-text-heading">
                            #{order.order_number}
                          </p>
                          <p className="mt-0.5 text-xs text-text-secondary">
                            {formatDate(order.created_at)}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-sm font-bold text-text-heading">
                            {order.recipient_name}
                          </p>
                          <p className="mt-0.5 text-xs text-text-secondary">
                            {order.phone} · {order.items.length} item(s)
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-right text-sm font-bold text-text-heading">
                          {formatCurrency(order.total_amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-xs font-bold text-text-heading">
                              {order.payment_method}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${getPaymentStatusBadge(order.payment_status)}`}
                            >
                              {formatLabel(order.payment_status)}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-center">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getOrderStatusBadge(order.order_status)}`}
                          >
                            {formatLabel(order.order_status)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openOrderModal(order)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-soft-aqua px-3 py-2 text-xs font-bold text-brand-teal transition hover:bg-brand-teal hover:text-white"
                            >
                              <Eye size={14} />
                              Manage
                            </button>

                            {canCancelOrder(order) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCancelError('');
                                  setCancelTarget(order);
                                }}
                                aria-label={`Cancel order ${order.order_number}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-error-soft text-error transition hover:bg-error hover:text-white"
                              >
                                <Ban size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {filteredOrders.length > 0 && (
              <Pagination
                currentPage={safeCurrentPage}
                totalPages={totalPages}
                totalItems={filteredOrders.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={(value) => {
                  setItemsPerPage(value);
                  setCurrentPage(1);
                }}
              />
            )}
          </>
        )}
      </section>

      {/* Order Details & Status Modal */}
      <dialog
        ref={detailDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (!savingStatus) setSelectedOrder(null);
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-3xl border border-border-subtle bg-card-surface p-0 shadow-2xl backdrop:bg-black/40 open:flex open:flex-col"
      >
        {selectedOrder && (
          <>
            <div className="flex shrink-0 items-center justify-between border-b border-border-subtle bg-card-surface px-6 py-4">
              <div>
                <h3 className="text-xl font-black text-text-heading">
                  Order #{selectedOrder.order_number}
                </h3>
                <p className="mt-0.5 text-xs text-text-secondary">
                  Placed on {formatDate(selectedOrder.created_at)}
                </p>
              </div>
              <button
                type="button"
                disabled={savingStatus}
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error"
              >
                <X size={20} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overflow-x-hidden p-6">
              {/* Customer & Payment Info */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border-subtle bg-page-bg p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-teal">
                    <MapPin size={14} />
                    Delivery Details
                  </div>
                  <p className="text-sm font-bold text-text-heading">
                    {selectedOrder.recipient_name}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {selectedOrder.user_email}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-text-heading">
                    {selectedOrder.phone}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-text-secondary">
                    {selectedOrder.delivery_address}, {selectedOrder.area},{' '}
                    {selectedOrder.city} ({formatLabel(selectedOrder.delivery_zone)})
                  </p>
                  {selectedOrder.customer_note && (
                    <p className="mt-2 rounded-lg bg-white px-2.5 py-1.5 text-xs text-text-secondary">
                      Note: {selectedOrder.customer_note}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-border-subtle bg-page-bg p-4">
                  <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-teal">
                    <CreditCard size={14} />
                    Payment Summary
                  </div>
                  <div className="space-y-1.5 text-xs text-text-secondary">
                    <div className="flex justify-between">
                      <span>Method</span>
                      <span className="font-bold text-text-heading">
                        {selectedOrder.payment_method}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-semibold text-text-heading">
                        {formatCurrency(selectedOrder.subtotal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery Charge</span>
                      <span className="font-semibold text-text-heading">
                        {formatCurrency(selectedOrder.delivery_charge)}
                      </span>
                    </div>
                    {Number(selectedOrder.product_discount_amount ?? 0) > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Product Discounts</span>
                        <span className="font-semibold">
                          -{formatCurrency(Number(selectedOrder.product_discount_amount))}
                        </span>
                      </div>
                    )}
                    {Number(selectedOrder.promo_discount_amount ?? 0) > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>
                          Promo
                          {selectedOrder.promo_code
                            ? ` (${selectedOrder.promo_code})`
                            : ''}
                        </span>
                        <span className="font-semibold">
                          -{formatCurrency(Number(selectedOrder.promo_discount_amount))}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Total Discount</span>
                      <span className="font-semibold text-text-heading">
                        -{formatCurrency(selectedOrder.discount_amount)}
                      </span>
                    </div>
                    <div className="mt-2 flex justify-between border-t border-border-subtle pt-2 text-sm font-black text-text-heading">
                      <span>Total</span>
                      <span>{formatCurrency(selectedOrder.total_amount)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-text-secondary">
                  Items ({selectedOrder.items.length})
                </h4>
                <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle">
                  {selectedOrder.items.map((item, idx) => (
                    <div
                      key={`${item.product_id}-${idx}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-text-heading">
                          {item.name}
                        </p>
                        <p className="text-xs text-text-secondary">
                          {item.quantity} × {formatCurrency(item.price)} / {item.unit}
                        </p>
                      </div>
                      <p className="shrink-0 font-bold text-text-heading">
                        {formatCurrency(Number(item.price) * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Status Update Form */}
              <form
                onSubmit={handleUpdateStatus}
                className="space-y-4 rounded-2xl border border-border-subtle bg-page-bg p-4"
              >
                <h4 className="text-sm font-black text-text-heading">
                  Update Order &amp; Payment Status
                </h4>

                {isTerminalOrder(selectedOrder) && (
                  <p className="rounded-xl bg-warning-soft px-3 py-2 text-xs font-semibold text-warning">
                    This order is already {selectedOrder.order_status} and cannot be
                    modified further.
                  </p>
                )}

                {statusError && (
                  <div className="rounded-xl border border-error-border bg-error-soft p-3 text-sm font-semibold text-error">
                    {statusError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-text-heading">
                      Order Status
                    </label>
                    <select
                      value={nextOrderStatus}
                      disabled={isTerminalOrder(selectedOrder) || savingStatus}
                      onChange={(e) =>
                        setNextOrderStatus(e.target.value as OrderStatus)
                      }
                      className={inputStyle}
                    >
                      {ORDER_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {formatLabel(status)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-text-heading">
                      Payment Status
                    </label>
                    <select
                      value={nextPaymentStatus}
                      disabled={isTerminalOrder(selectedOrder) || savingStatus}
                      onChange={(e) =>
                        setNextPaymentStatus(e.target.value as PaymentStatus)
                      }
                      className={inputStyle}
                    >
                      {PAYMENT_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {formatLabel(status)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={savingStatus}
                    onClick={() => setSelectedOrder(null)}
                    className="rounded-xl border border-border-subtle bg-white px-5 py-2.5 text-sm font-bold text-text-secondary hover:bg-page-bg"
                  >
                    Close
                  </button>
                  {!isTerminalOrder(selectedOrder) && (
                    <button
                      type="submit"
                      disabled={savingStatus}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-teal px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-teal-hover disabled:opacity-60"
                    >
                      {savingStatus && (
                        <LoaderCircle size={16} className="animate-spin" />
                      )}
                      Save Status
                    </button>
                  )}
                </div>
              </form>
            </div>
          </>
        )}
      </dialog>

      {/* Cancel Order Confirmation Modal */}
      <dialog
        ref={cancelDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          if (!cancelling) setCancelTarget(null);
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-border-subtle bg-card-surface p-6 shadow-2xl backdrop:bg-black/40"
      >
        <h3 className="text-xl font-black text-text-heading">Cancel Order?</h3>
        <p className="mt-2 text-sm text-text-secondary">
          Are you sure you want to cancel order{' '}
          <span className="font-bold text-text-heading">
            #{cancelTarget?.order_number}
          </span>
          ? This action cannot be undone.
        </p>

        {cancelError && (
          <div className="mt-4 rounded-xl bg-error-soft p-3 text-sm font-semibold text-error">
            {cancelError}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={cancelling}
            onClick={() => setCancelTarget(null)}
            className="rounded-xl border border-border-subtle px-5 py-2.5 text-sm font-bold text-text-secondary hover:bg-page-bg"
          >
            Keep Order
          </button>
          <button
            type="button"
            disabled={cancelling}
            onClick={handleConfirmCancel}
            className="inline-flex items-center gap-2 rounded-xl bg-error px-5 py-2.5 text-sm font-bold text-white hover:bg-error-hover disabled:opacity-60"
          >
            {cancelling && <LoaderCircle size={16} className="animate-spin" />}
            Cancel Order
          </button>
        </div>
      </dialog>
    </div>
  );
}
