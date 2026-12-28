'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CalendarDays,
  CheckCircle2,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Eye,
  LayoutDashboard,
  ListChecks,
  Loader2,
  MapPin,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  Truck,
  UserRound,
  Wallet,
  X,
} from 'lucide-react';
import Swal from 'sweetalert2';
import type { ServerSessionUser } from '@/lib/auth-server';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { notify } from '@/components/ui/ToastProvider';
import {
  fetchStoreProducts,
  type GeneratedShoppingItem,
  type StoreProduct,
} from '@/lib/tiny-plates';
import MealPlannerSection, {
  type MealPlanMap,
} from '@/components/dashboard/MealPlannerSection';
import PantryCookSection from '@/components/dashboard/PantryCookSection';
import ShoppingListsSection, {
  type SavedShoppingList,
} from '@/components/dashboard/ShoppingListsSection';

type SectionId =
  | 'overview'
  | 'orders'
  | 'addresses'
  | 'meal-planner'
  | 'pantry'
  | 'shopping-lists';

type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancellation_requested'
  | 'cancelled';

type CancellationRequestStatus = 'pending' | 'approved' | 'rejected';

type CancellationRequestRecord = {
  id: string;
  order_id: string;
  user_id?: string;
  reason: string;
  previous_order_status: string;
  status: CancellationRequestStatus;
  rejection_reason?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  stock_restored?: boolean;
  created_at?: string;
  updated_at?: string;
};

type OrderItem = {
  product_id: string;
  name: string;
  brand?: string;
  image_url?: string;
  price: number;
  quantity: number;
  unit: string;
};

type OrderRecord = {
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
  subtotal: number | string;
  delivery_charge: number | string;
  discount_amount: number | string;
  total_amount: number | string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  customer_note?: string | null;
  cancellation_request?: CancellationRequestRecord | null;
  created_at?: string;
  updated_at?: string;
};

type AddressRecord = {
  id: string;
  full_name: string;
  phone: string;
  address_line: string;
  area: string;
  city: string;
  postal_code: string | null;
  delivery_zone: 'inside_dhaka' | 'outside_dhaka' | string;
  is_default: boolean;
  created_at?: string;
};

type AddressFormValues = {
  full_name: string;
  phone: string;
  address_line: string;
  area: string;
  city: string;
  postal_code: string;
  delivery_zone: 'inside_dhaka' | 'outside_dhaka';
  is_default: boolean;
};

const EMPTY_ADDRESS_FORM: AddressFormValues = {
  full_name: '',
  phone: '',
  address_line: '',
  area: '',
  city: 'Dhaka',
  postal_code: '',
  delivery_zone: 'inside_dhaka',
  is_default: false,
};

const ORDER_STATUSES: Array<{ value: 'all' | OrderStatus; label: string }> = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancellation_requested', label: 'Cancellation Requested' },
  { value: 'cancelled', label: 'Cancelled' },
];

const ELIGIBLE_CANCELLATION_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
];

const SEEN_CANCEL_NOTIFICATIONS_KEY = 'fm_seen_cancel_notifications_v1';

const CANCELLATION_REASONS = [
  'Ordered by mistake',
  'Delivery is taking too long',
  'Changed my mind',
  'Ordered the wrong product',
  'Payment issue',
  'Other',
] as const;

const OTHER_REASON_MAX_LENGTH = 500;

const PROGRESS_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
];

const ORDERS_PER_PAGE = 8;

function formatCurrency(value: number | string) {
  const num = Number(value);
  if (Number.isNaN(num)) return `৳${value}`;
  return `৳${num.toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;
}

function formatDate(dateStr?: string) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-BD', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function countOrderItems(order: OrderRecord) {
  if (!Array.isArray(order.items)) return 0;
  return order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

function normalizeStatus(status?: string): OrderStatus {
  const s = (status || '').toLowerCase();
  if (
    s === 'pending' ||
    s === 'confirmed' ||
    s === 'processing' ||
    s === 'shipped' ||
    s === 'delivered' ||
    s === 'cancellation_requested' ||
    s === 'cancelled'
  ) {
    return s;
  }
  return 'pending';
}

function formatOrderStatusLabel(status: OrderStatus): string {
  if (status === 'cancellation_requested') return 'Cancellation Requested';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function getCancellationStatusLabel(
  request?: CancellationRequestRecord | null,
): string {
  if (!request) return 'No Request';
  if (request.status === 'pending') return 'Pending Approval';
  if (request.status === 'approved') return 'Approved';
  return 'Rejected';
}

function cancellationBadgeClasses(request?: CancellationRequestRecord | null) {
  if (!request) {
    return 'bg-[#F5F8F2] text-[#829084] border-[#193F2D]/10';
  }
  if (request.status === 'pending') {
    return 'bg-[#FEF3C7]/80 text-[#92400E] border-[#D97706]/30';
  }
  if (request.status === 'approved') {
    return 'bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/20';
  }
  return 'bg-[#FFF1F2] text-[#BE123C] border-[#BE123C]/20';
}

function canRequestCancellation(order: OrderRecord): boolean {
  const status = normalizeStatus(order.order_status);
  if (!ELIGIBLE_CANCELLATION_STATUSES.includes(status)) return false;
  if (order.cancellation_request) return false;
  return true;
}

function statusBadgeClasses(status: OrderStatus) {
  switch (status) {
    case 'delivered':
      return 'bg-[#A9D58D]/30 text-[#193F2D] border-[#245B3C]/20';
    case 'shipped':
      return 'bg-[#E6F4F1] text-[#0F766E] border-[#0F766E]/20';
    case 'processing':
      return 'bg-[#EEF5E9] text-[#245B3C] border-[#245B3C]/20';
    case 'confirmed':
      return 'bg-[#FEF3C7]/70 text-[#92400E] border-[#B45309]/20';
    case 'cancellation_requested':
      return 'bg-[#FEF3C7] text-[#B45309] border-[#D97706]/30';
    case 'cancelled':
      return 'bg-[#FEF2F2] text-[#DC2626] border-[#DC2626]/20';
    default:
      return 'bg-[#F5F8F2] text-[#475569] border-[#193F2D]/15';
  }
}

export default function CustomerDashboard({
  user,
}: {
  user: ServerSessionUser;
}) {
  const [activeSection, setActiveSection] = useState<SectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Orders state (PostgreSQL)
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersError, setOrdersError] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [cancelSubmittingId, setCancelSubmittingId] = useState<string | null>(
    null,
  );
  const [cancelModalOrder, setCancelModalOrder] = useState<OrderRecord | null>(
    null,
  );
  const [cancelSelectedReason, setCancelSelectedReason] = useState('');
  const [cancelOtherReason, setCancelOtherReason] = useState('');
  const [cancelFormError, setCancelFormError] = useState('');

  // Addresses state (PostgreSQL)
  const [addresses, setAddresses] = useState<AddressRecord[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(true);
  const [addressesError, setAddressesError] = useState('');
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<AddressRecord | null>(
    null,
  );
  const [addressForm, setAddressForm] =
    useState<AddressFormValues>(EMPTY_ADDRESS_FORM);
  const [addressSaving, setAddressSaving] = useState(false);
  const [busyAddressId, setBusyAddressId] = useState<string | null>(null);

  // Food & Meal Tools state (Tiny Plates + real FreshMart products)
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>([]);
  const [mealPlan, setMealPlan] = useState<MealPlanMap>({});
  const [shoppingLists, setShoppingLists] = useState<SavedShoppingList[]>([]);

  useEffect(() => {
    fetchStoreProducts()
      .then(setStoreProducts)
      .catch(() => setStoreProducts([]));
  }, []);

  const handleCreateShoppingListFromPlan = (
    title: string,
    items: GeneratedShoppingItem[],
  ) => {
    const newList: SavedShoppingList = {
      id: `list-${Date.now()}`,
      name: title,
      items: items.map((item, idx) => ({
        id: `item-${Date.now()}-${idx}`,
        name: item.name,
        quantity: item.quantityText || '1',
        completed: false,
      })),
    };
    setShoppingLists((prev) => [newList, ...prev]);
    setActiveSection('shopping-lists');
  };

  const loadOrders = useCallback(async () => {
    try {
      setOrdersLoading(true);
      setOrdersError('');

      const response = await fetch('/api/orders/my-orders', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to load your orders.');
      }

      const list: OrderRecord[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.orders)
          ? data.orders
          : [];

      // Sort newest first by created_at
      list.sort((a, b) => {
        const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
        const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
        return tb - ta;
      });

      setOrders(list);

      // Notify customer about newly approved or rejected cancellation decisions
      try {
        const rawSeen = window.localStorage.getItem(
          SEEN_CANCEL_NOTIFICATIONS_KEY,
        );
        const seenList: string[] = rawSeen ? JSON.parse(rawSeen) : [];
        const seenSet = new Set(Array.isArray(seenList) ? seenList : []);
        let changed = false;

        for (const order of list) {
          const req = order.cancellation_request;
          if (!req || req.status === 'pending') continue;
          const marker = `${req.id}:${req.status}:${req.reviewed_at || req.updated_at || ''}`;
          if (seenSet.has(marker)) continue;

          seenSet.add(marker);
          changed = true;

          if (req.status === 'approved') {
            notify.success(
              `Your cancellation request for order ${order.order_number} was approved. Status is now Cancelled.`,
              { title: 'Cancellation Approved', duration: 7000 },
            );
          } else if (req.status === 'rejected') {
            const reasonSuffix = req.rejection_reason
              ? ` Reason: ${req.rejection_reason}`
              : '';
            notify.warning(
              `Your cancellation request for order ${order.order_number} was rejected.${reasonSuffix}`,
              { title: 'Cancellation Rejected', duration: 8000 },
            );
          }
        }

        if (changed) {
          window.localStorage.setItem(
            SEEN_CANCEL_NOTIFICATIONS_KEY,
            JSON.stringify(Array.from(seenSet).slice(-100)),
          );
        }
      } catch {
        // Ignore storage access errors
      }
    } catch (err) {
      setOrdersError(
        err instanceof Error ? err.message : 'Unable to load your orders.',
      );
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const loadAddresses = useCallback(async () => {
    try {
      setAddressesLoading(true);
      setAddressesError('');

      const response = await fetch('/api/addresses', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to load your addresses.');
      }

      const list: AddressRecord[] = Array.isArray(data)
        ? data
        : Array.isArray(data?.addresses)
          ? data.addresses
          : [];

      // Keep default address first
      list.sort((a, b) => Number(b.is_default) - Number(a.is_default));
      setAddresses(list);
    } catch (err) {
      setAddressesError(
        err instanceof Error ? err.message : 'Unable to load your addresses.',
      );
    } finally {
      setAddressesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    loadAddresses();
  }, [loadOrders, loadAddresses]);

  // Real order statistics
  const stats = useMemo(() => {
    let pending = 0;
    let completed = 0;
    let totalSpent = 0;

    for (const order of orders) {
      const status = normalizeStatus(order.order_status);
      if (status === 'delivered') {
        completed += 1;
      } else if (status !== 'cancelled') {
        pending += 1;
      }
      if (status !== 'cancelled') {
        totalSpent += Number(order.total_amount || 0);
      }
    }

    return {
      total: orders.length,
      pending,
      completed,
      totalSpent,
    };
  }, [orders]);

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const filteredOrders = useMemo(() => {
    const query = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const status = normalizeStatus(order.order_status);
      const matchesStatus = statusFilter === 'all' || status === statusFilter;
      const matchesQuery =
        !query ||
        order.order_number?.toLowerCase().includes(query) ||
        order.id?.toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [orders, orderSearch, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / ORDERS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [orderSearch, statusFilter]);

  const refreshOrderCancellationStatus = useCallback(async (orderId: string) => {
    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(orderId)}/cancellation-request`,
        {
          method: 'GET',
          cache: 'no-store',
          credentials: 'include',
        },
      );
      if (!response.ok) return;
      const data = await response.json().catch(() => null);
      if (!data || typeof data !== 'object') return;

      const updatedStatus =
        typeof data.order_status === 'string' ? data.order_status : undefined;
      const updatedRequest: CancellationRequestRecord | null =
        data.cancellation_request ?? null;

      setOrders((prev) =>
        prev.map((item) =>
          item.id === orderId
            ? {
                ...item,
                order_status: updatedStatus ?? item.order_status,
                cancellation_request: updatedRequest,
              }
            : item,
        ),
      );
      setSelectedOrder((prev) =>
        prev?.id === orderId
          ? {
              ...prev,
              order_status: updatedStatus ?? prev.order_status,
              cancellation_request: updatedRequest,
            }
          : prev,
      );
    } catch {
      // Keep existing order snapshot if background refresh fails
    }
  }, []);

  const handleOpenOrderDetails = useCallback(
    (order: OrderRecord) => {
      setSelectedOrder(order);
      void refreshOrderCancellationStatus(order.id);
    },
    [refreshOrderCancellationStatus],
  );

  const handleRequestCancellation = (order: OrderRecord) => {
    if (cancelSubmittingId || !canRequestCancellation(order)) return;
    setCancelSelectedReason('');
    setCancelOtherReason('');
    setCancelFormError('');
    setCancelModalOrder(order);
  };

  const closeCancelModal = useCallback(() => {
    if (cancelSubmittingId) return;
    setCancelModalOrder(null);
    setCancelSelectedReason('');
    setCancelOtherReason('');
    setCancelFormError('');
  }, [cancelSubmittingId]);

  useEffect(() => {
    if (!cancelModalOrder) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !cancelSubmittingId) {
        closeCancelModal();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [cancelModalOrder, cancelSubmittingId, closeCancelModal]);

  const handleSubmitCancellationRequest = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    const order = cancelModalOrder;
    if (!order || cancelSubmittingId || !canRequestCancellation(order)) return;

    if (!cancelSelectedReason) {
      setCancelFormError('Please select a cancellation reason.');
      return;
    }

    let finalReason: string = cancelSelectedReason;
    if (cancelSelectedReason === 'Other') {
      const trimmedOther = cancelOtherReason.trim();
      if (!trimmedOther) {
        setCancelFormError('Please explain why you want to cancel.');
        return;
      }
      if (trimmedOther.length > OTHER_REASON_MAX_LENGTH) {
        setCancelFormError(
          `Explanation cannot exceed ${OTHER_REASON_MAX_LENGTH} characters.`,
        );
        return;
      }
      finalReason = `Other: ${trimmedOther}`;
    }

    setCancelFormError('');

    try {
      setCancelSubmittingId(order.id);
      const response = await fetch(
        `/api/orders/${encodeURIComponent(order.id)}/cancellation-request`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: finalReason }),
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const msg = Array.isArray(data?.message)
          ? data.message.join(' ')
          : data?.message || 'Unable to submit cancellation request.';
        throw new Error(msg);
      }

      const createdRequest: CancellationRequestRecord | null =
        data?.cancellation_request ?? null;
      const updatedOrderStatus: string =
        data?.order?.order_status || 'cancellation_requested';

      setOrders((prev) =>
        prev.map((item) =>
          item.id === order.id
            ? {
                ...item,
                order_status: updatedOrderStatus,
                cancellation_request: createdRequest,
              }
            : item,
        ),
      );

      setSelectedOrder((prev) =>
        prev?.id === order.id
          ? {
              ...prev,
              order_status: updatedOrderStatus,
              cancellation_request: createdRequest,
            }
          : prev,
      );

      setCancelModalOrder(null);
      setCancelSelectedReason('');
      setCancelOtherReason('');

      notify.success(
        'Cancellation Pending Admin Approval. We will notify you once an admin reviews your request.',
        { title: 'Request Submitted', duration: 6000 },
      );

      await Swal.fire({
        icon: 'success',
        iconColor: '#245B3C',
        title: 'Cancellation Pending Admin Approval',
        text: `Your cancellation request for order ${order.order_number} has been submitted and is awaiting admin approval.`,
        confirmButtonColor: '#193F2D',
        confirmButtonText: 'OK',
        customClass: {
          popup: 'rounded-2xl border border-[#193F2D]/15 shadow-xl',
          title: 'text-[#193F2D] font-black',
          confirmButton: 'rounded-xl font-bold',
        },
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to submit cancellation request.';
      setCancelFormError(msg);
      notify.error(msg);
      await Swal.fire({
        icon: 'error',
        iconColor: '#dc2626',
        title: 'Request Failed',
        text: msg,
        confirmButtonColor: '#193F2D',
        customClass: {
          popup: 'rounded-2xl border border-[#193F2D]/15 shadow-xl',
          title: 'text-[#193F2D] font-black',
          confirmButton: 'rounded-xl font-bold',
        },
      });
    } finally {
      setCancelSubmittingId(null);
    }
  };

  const openAddAddress = () => {
    setEditingAddress(null);
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      full_name: user.name || '',
      phone: user.phone || '',
      is_default: addresses.length === 0,
    });
    setAddressModalOpen(true);
  };

  const openEditAddress = (address: AddressRecord) => {
    setEditingAddress(address);
    setAddressForm({
      full_name: address.full_name,
      phone: address.phone,
      address_line: address.address_line,
      area: address.area,
      city: address.city,
      postal_code: address.postal_code || '',
      delivery_zone:
        address.delivery_zone === 'outside_dhaka'
          ? 'outside_dhaka'
          : 'inside_dhaka',
      is_default: address.is_default,
    });
    setAddressModalOpen(true);
  };

  const handleSaveAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (addressSaving) return;

    try {
      setAddressSaving(true);
      const payload = {
        full_name: addressForm.full_name.trim(),
        phone: addressForm.phone.trim(),
        address_line: addressForm.address_line.trim(),
        area: addressForm.area.trim(),
        city: addressForm.city.trim(),
        postal_code: addressForm.postal_code.trim() || null,
        delivery_zone: addressForm.delivery_zone,
        is_default: addressForm.is_default,
      };

      const endpoint = editingAddress
        ? `/api/addresses/${encodeURIComponent(editingAddress.id)}`
        : '/api/addresses';
      const method = editingAddress ? 'PATCH' : 'POST';

      const response = await fetch(endpoint, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const msg = Array.isArray(data?.message)
          ? data.message.join(' ')
          : data?.message || 'Unable to save address.';
        throw new Error(msg);
      }

      notify.success(
        editingAddress
          ? 'Address updated successfully.'
          : 'New address added successfully.',
      );
      setAddressModalOpen(false);
      await loadAddresses();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to save address.',
      );
    } finally {
      setAddressSaving(false);
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    if (busyAddressId) return;
    try {
      setBusyAddressId(id);
      const response = await fetch(`/api/addresses/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_default: true }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to set default address.');
      }

      notify.success('Default delivery address updated.');
      await loadAddresses();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to set default address.',
      );
    } finally {
      setBusyAddressId(null);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (busyAddressId) return;
    const confirmed = window.confirm(
      'Are you sure you want to delete this saved address?',
    );
    if (!confirmed) return;

    try {
      setBusyAddressId(id);
      const response = await fetch(`/api/addresses/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message || 'Unable to delete address.');
      }

      notify.success('Address removed successfully.');
      await loadAddresses();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : 'Unable to delete address.',
      );
    } finally {
      setBusyAddressId(null);
    }
  };

  const switchSection = (section: SectionId) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const accountItems: Array<{
    id: SectionId;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'My Orders', icon: Package },
    { id: 'addresses', label: 'My Addresses', icon: MapPin },
  ];

  const mealToolItems: Array<{
    id: SectionId;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'meal-planner', label: 'Meal Planner', icon: CalendarDays },
    { id: 'pantry', label: 'Cook With What You Have', icon: ChefHat },
    { id: 'shopping-lists', label: 'My Shopping Lists', icon: ListChecks },
  ];

  const sectionLabel: Record<SectionId, string> = {
    overview: 'Overview',
    orders: 'My Orders',
    addresses: 'My Addresses',
    'meal-planner': 'Meal Planner',
    pantry: 'Cook With What You Have',
    'shopping-lists': 'My Shopping Lists',
  };

  const renderSidebarNav = () => (
    <div className="flex h-full flex-col">
      <div className="mb-6 border-b border-[#193F2D]/10 pb-5">
        <Link href="/" className="mb-4 inline-flex items-center gap-2">
          <img
            src="/images/freshmart-logo.png"
            alt="FreshMartBD"
            className="h-9 w-9 object-contain"
          />
          <span className="text-lg font-black tracking-tight">
            <span className="text-[#193F2D]">FreshMart</span>
            <span className="text-[#3E9A54]">BD</span>
          </span>
        </Link>
        <div>
          <span className="inline-flex items-center rounded-full bg-[#A9D58D]/30 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#245B3C]">
            Customer Portal
          </span>
        </div>
        <p className="mt-2.5 truncate text-base font-black text-[#193F2D]">
          {user.name}
        </p>
        <p className="truncate text-xs text-[#829084]">{user.email}</p>
      </div>

      <nav aria-label="Dashboard navigation" className="flex flex-1 flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#829084]">
            My Account
          </p>
          {accountItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchSection(item.id)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-bold transition ${
                  active
                    ? 'bg-[#193F2D] text-white shadow-[0_10px_24px_rgba(25,63,45,0.2)]'
                    : 'text-[#193F2D] hover:bg-[#F5F8F2] hover:text-[#245B3C]'
                }`}
              >
                <Icon
                  size={17}
                  strokeWidth={2.2}
                  className={active ? 'text-[#A9D58D]' : 'text-[#245B3C]'}
                />
                <span>{item.label}</span>
              </button>
            );
          })}

          <Link
            href="/account"
            className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-bold text-[#193F2D] transition hover:bg-[#F5F8F2] hover:text-[#245B3C]"
          >
            <UserRound size={17} strokeWidth={2.2} className="text-[#245B3C]" />
            <span>My Profile</span>
          </Link>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-[#193F2D]/10 pt-4">
          <p className="px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#829084]">
            Food & Meal Tools
          </p>
          {mealToolItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchSection(item.id)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-sm font-bold transition ${
                  active
                    ? 'bg-[#193F2D] text-white shadow-[0_10px_24px_rgba(25,63,45,0.2)]'
                    : 'text-[#193F2D] hover:bg-[#F5F8F2] hover:text-[#245B3C]'
                }`}
              >
                <Icon
                  size={17}
                  strokeWidth={2.2}
                  className={active ? 'text-[#A9D58D]' : 'text-[#245B3C]'}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="mt-6 border-t border-[#193F2D]/10 pt-5">
        <Link
          href="/products"
          className="flex items-center justify-center gap-2 rounded-2xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 py-3 text-sm font-bold text-[#193F2D] transition hover:border-[#245B3C] hover:bg-[#A9D58D]/25"
        >
          <ArrowLeft size={16} />
          Back to Store
        </Link>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#F5F8F2] py-8 lg:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Mobile Header Trigger */}
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-[#193F2D]/10 bg-white px-4 py-3 shadow-[0_8px_24px_rgba(25,63,45,0.05)] lg:hidden">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#245B3C]">
              Customer Dashboard
            </p>
            <p className="truncate text-sm font-extrabold text-[#193F2D]">
              {sectionLabel[activeSection]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open dashboard menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] text-[#193F2D]"
          >
            <Menu size={19} />
          </button>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-[90] lg:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-[#193F2D]/40 backdrop-blur-xs"
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                className="fixed inset-y-0 left-0 flex w-[80%] max-w-[300px] flex-col bg-white p-6 shadow-2xl"
              >
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img
                      src="/images/freshmart-logo.png"
                      alt="FreshMartBD"
                      className="h-9 w-9 object-contain"
                    />
                    <span className="text-base font-black tracking-tight">
                      <span className="text-[#193F2D]">FreshMart</span>
                      <span className="text-[#3E9A54]">BD</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Close dashboard menu"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#193F2D]/15 text-[#193F2D]"
                  >
                    <X size={17} />
                  </button>
                </div>
                {renderSidebarNav()}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Main Grid */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_1fr] lg:gap-8">
          {/* Desktop Sidebar */}
          <aside className="sticky top-28 hidden rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_12px_32px_rgba(25,63,45,0.05)] lg:block">
            {renderSidebarNav()}
          </aside>

          {/* Active Section Content */}
          <div className="min-w-0 space-y-6">
            {/* ==================== OVERVIEW ==================== */}
            {activeSection === 'overview' && (
              <>
                {/* Welcome Banner */}
                <section className="relative overflow-hidden rounded-3xl bg-[#193F2D] p-6 text-white shadow-[0_18px_40px_rgba(25,63,45,0.18)] sm:p-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#A9D58D]/20 blur-3xl"
                  />
                  <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                      <span className="inline-flex items-center rounded-full bg-[#A9D58D]/25 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#A9D58D]">
                        Overview
                      </span>
                      <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
                        Welcome back, {user.name.split(' ')[0]}
                      </h1>
                      <p className="mt-1.5 max-w-lg text-sm text-white/75">
                        Track your fresh grocery deliveries, review past orders,
                        and manage your saved delivery addresses.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => switchSection('orders')}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#A9D58D] px-5 py-2.5 text-sm font-bold text-[#193F2D] transition hover:bg-white"
                      >
                        View All Orders
                        <ArrowRight size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => switchSection('addresses')}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
                      >
                        Manage Addresses
                      </button>
                    </div>
                  </div>
                </section>

                {/* 4 Summary Cards */}
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      label: 'Total Orders',
                      value: ordersLoading ? '—' : stats.total,
                      icon: ShoppingBag,
                      accent: 'bg-[#F5F8F2] text-[#193F2D]',
                    },
                    {
                      label: 'Pending Orders',
                      value: ordersLoading ? '—' : stats.pending,
                      icon: Clock,
                      accent: 'bg-[#FEF3C7]/70 text-[#B45309]',
                    },
                    {
                      label: 'Completed Orders',
                      value: ordersLoading ? '—' : stats.completed,
                      icon: CheckCircle2,
                      accent: 'bg-[#A9D58D]/30 text-[#245B3C]',
                    },
                    {
                      label: 'Total Amount Spent',
                      value: ordersLoading
                        ? '—'
                        : formatCurrency(stats.totalSpent),
                      icon: Wallet,
                      accent: 'bg-[#EEF5E9] text-[#193F2D]',
                    },
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.label}
                        className="rounded-2xl border border-[#193F2D]/10 bg-white p-5 shadow-[0_8px_24px_rgba(25,63,45,0.04)]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#829084]">
                            {card.label}
                          </span>
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.accent}`}
                          >
                            <Icon size={18} strokeWidth={2.2} />
                          </span>
                        </div>
                        <p className="mt-4 text-2xl font-black tracking-tight text-[#193F2D]">
                          {card.value}
                        </p>
                      </div>
                    );
                  })}
                </section>

                {/* Recent Orders (Latest 5) */}
                <section className="overflow-hidden rounded-3xl border border-[#193F2D]/10 bg-white shadow-[0_10px_28px_rgba(25,63,45,0.05)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#193F2D]/10 px-6 py-5">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#193F2D]">
                        Recent Orders
                      </h2>
                      <p className="text-xs text-[#829084]">
                        Your latest 5 grocery orders.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => switchSection('orders')}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-bold text-[#245B3C] hover:text-[#193F2D]"
                    >
                      View all
                      <ArrowRight size={15} />
                    </button>
                  </div>

                  {ordersLoading ? (
                    <div className="flex justify-center py-14">
                      <GlobalLoader
                        variant="inline"
                        message="Loading your orders..."
                      />
                    </div>
                  ) : ordersError ? (
                    <div className="px-6 py-12 text-center">
                      <p className="text-sm font-medium text-red-600">
                        {ordersError}
                      </p>
                      <button
                        type="button"
                        onClick={loadOrders}
                        className="mt-4 rounded-full bg-[#193F2D] px-5 py-2 text-xs font-bold text-white"
                      >
                        Try again
                      </button>
                    </div>
                  ) : recentOrders.length === 0 ? (
                    <div className="px-6 py-14 text-center">
                      <Package
                        size={36}
                        className="mx-auto mb-3 text-[#A9D58D]"
                      />
                      <h3 className="text-base font-bold text-[#193F2D]">
                        No orders yet
                      </h3>
                      <p className="mt-1 text-sm text-[#829084]">
                        When you place an order, it will appear right here.
                      </p>
                      <Link
                        href="/products"
                        className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#193F2D] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#245B3C]"
                      >
                        Explore Products
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-[#F5F8F2] text-[11px] font-bold uppercase tracking-wider text-[#829084]">
                          <tr>
                            <th className="px-6 py-3.5">Order ID</th>
                            <th className="px-4 py-3.5">Date</th>
                            <th className="px-4 py-3.5">Items</th>
                            <th className="px-4 py-3.5">Total</th>
                            <th className="px-4 py-3.5">Status</th>
                            <th className="px-4 py-3.5">Cancellation</th>
                            <th className="px-6 py-3.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#193F2D]/8">
                          {recentOrders.map((order) => {
                            const status = normalizeStatus(order.order_status);
                            return (
                              <tr
                                key={order.id}
                                className="transition hover:bg-[#F5F8F2]/60"
                              >
                                <td className="px-6 py-4 font-bold text-[#193F2D]">
                                  {order.order_number}
                                </td>
                                <td className="px-4 py-4 text-[#829084]">
                                  {formatDate(order.created_at)}
                                </td>
                                <td className="px-4 py-4 font-medium text-[#193F2D]">
                                  {countOrderItems(order)}
                                </td>
                                <td className="px-4 py-4 font-bold text-[#245B3C]">
                                  {formatCurrency(order.total_amount)}
                                </td>
                                <td className="px-4 py-4">
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${statusBadgeClasses(status)}`}
                                  >
                                    {formatOrderStatusLabel(status)}
                                  </span>
                                </td>
                                <td className="px-4 py-4">
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${cancellationBadgeClasses(order.cancellation_request)}`}
                                  >
                                    {getCancellationStatusLabel(
                                      order.cancellation_request,
                                    )}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenOrderDetails(order)}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#193F2D]/15 px-3.5 py-1.5 text-xs font-bold text-[#193F2D] transition hover:border-[#245B3C] hover:bg-[#F5F8F2]"
                                  >
                                    <Eye size={13} />
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            )}

            {/* ==================== MY ORDERS ==================== */}
            {activeSection === 'orders' && (
              <section className="overflow-hidden rounded-3xl border border-[#193F2D]/10 bg-white shadow-[0_10px_28px_rgba(25,63,45,0.05)]">
                <div className="border-b border-[#193F2D]/10 p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h1 className="text-2xl font-black tracking-tight text-[#193F2D]">
                        My Orders
                      </h1>
                      <p className="mt-1 text-sm text-[#829084]">
                        Complete order history ({filteredOrders.length} matching
                        orders).
                      </p>
                    </div>
                  </div>

                  {/* Search & Status Filter */}
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <Search
                        size={17}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#829084]"
                      />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search by order ID..."
                        className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] pl-10 pr-10 text-sm text-[#193F2D] outline-none transition placeholder:text-[#829084] focus:border-[#245B3C] focus:bg-white"
                      />
                      {orderSearch && (
                        <button
                          type="button"
                          onClick={() => setOrderSearch('')}
                          aria-label="Clear order search"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-[#829084] hover:text-[#193F2D]"
                        >
                          <X size={16} />
                        </button>
                      )}
                    </div>

                    <select
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as 'all' | OrderStatus)
                      }
                      aria-label="Filter orders by status"
                      className="h-11 rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-4 text-sm font-semibold text-[#193F2D] outline-none transition focus:border-[#245B3C] focus:bg-white sm:w-48"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {ordersLoading ? (
                  <div className="flex justify-center py-16">
                    <GlobalLoader
                      variant="inline"
                      message="Loading your orders..."
                    />
                  </div>
                ) : ordersError ? (
                  <div className="px-6 py-16 text-center">
                    <p className="text-sm font-medium text-red-600">
                      {ordersError}
                    </p>
                    <button
                      type="button"
                      onClick={loadOrders}
                      className="mt-4 rounded-full bg-[#193F2D] px-5 py-2 text-xs font-bold text-white"
                    >
                      Try again
                    </button>
                  </div>
                ) : paginatedOrders.length === 0 ? (
                  <div className="px-6 py-16 text-center">
                    <Package
                      size={36}
                      className="mx-auto mb-3 text-[#A9D58D]"
                    />
                    <h3 className="text-base font-bold text-[#193F2D]">
                      No matching orders found
                    </h3>
                    <p className="mt-1 text-sm text-[#829084]">
                      Try adjusting your search query or status filter.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[640px] text-left text-sm">
                        <thead className="bg-[#F5F8F2] text-[11px] font-bold uppercase tracking-wider text-[#829084]">
                          <tr>
                            <th className="px-6 py-3.5">Order ID</th>
                            <th className="px-4 py-3.5">Date</th>
                            <th className="px-4 py-3.5">Items</th>
                            <th className="px-4 py-3.5">Total</th>
                            <th className="px-4 py-3.5">Status</th>
                            <th className="px-4 py-3.5">Cancellation</th>
                            <th className="px-6 py-3.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#193F2D]/8">
                          {paginatedOrders.map((order) => {
                            const status = normalizeStatus(order.order_status);
                            return (
                              <tr
                                key={order.id}
                                className="transition hover:bg-[#F5F8F2]/60"
                              >
                                <td className="px-6 py-4 font-bold text-[#193F2D]">
                                  {order.order_number}
                                </td>
                                <td className="px-4 py-4 text-[#829084]">
                                  {formatDate(order.created_at)}
                                </td>
                                <td className="px-4 py-4 font-medium text-[#193F2D]">
                                  {countOrderItems(order)}
                                </td>
                                <td className="px-4 py-4 font-bold text-[#245B3C]">
                                  {formatCurrency(order.total_amount)}
                                </td>
                                <td className="px-4 py-4">
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${statusBadgeClasses(status)}`}
                                  >
                                    {formatOrderStatusLabel(status)}
                                  </span>
                                </td>
                                <td className="px-4 py-4">
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold ${cancellationBadgeClasses(order.cancellation_request)}`}
                                  >
                                    {getCancellationStatusLabel(
                                      order.cancellation_request,
                                    )}
                                  </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenOrderDetails(order)}
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#193F2D]/15 px-3.5 py-1.5 text-xs font-bold text-[#193F2D] transition hover:border-[#245B3C] hover:bg-[#F5F8F2]"
                                  >
                                    <Eye size={13} />
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between border-t border-[#193F2D]/10 px-6 py-4 text-sm">
                        <span className="text-[#829084]">
                          Page {safePage} of {totalPages}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() =>
                              setCurrentPage((p) => Math.max(1, p - 1))
                            }
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#193F2D]/15 text-[#193F2D] transition hover:bg-[#F5F8F2] disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Previous page"
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() =>
                              setCurrentPage((p) => Math.min(totalPages, p + 1))
                            }
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#193F2D]/15 text-[#193F2D] transition hover:bg-[#F5F8F2] disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Next page"
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {/* ==================== MY ADDRESSES ==================== */}
            {activeSection === 'addresses' && (
              <section className="rounded-3xl border border-[#193F2D]/10 bg-white p-6 shadow-[0_10px_28px_rgba(25,63,45,0.05)]">
                <div className="flex flex-col justify-between gap-4 border-b border-[#193F2D]/10 pb-5 sm:flex-row sm:items-center">
                  <div>
                    <h1 className="text-2xl font-black tracking-tight text-[#193F2D]">
                      My Addresses
                    </h1>
                    <p className="mt-1 text-sm text-[#829084]">
                      Manage your saved delivery locations for faster checkout.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openAddAddress}
                    className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#193F2D] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#245B3C]"
                  >
                    <Plus size={16} />
                    Add New Address
                  </button>
                </div>

                {addressesLoading ? (
                  <div className="flex justify-center py-14">
                    <GlobalLoader
                      variant="inline"
                      message="Loading your saved addresses..."
                    />
                  </div>
                ) : addressesError ? (
                  <div className="py-14 text-center">
                    <p className="text-sm font-medium text-red-600">
                      {addressesError}
                    </p>
                    <button
                      type="button"
                      onClick={loadAddresses}
                      className="mt-4 rounded-full bg-[#193F2D] px-5 py-2 text-xs font-bold text-white"
                    >
                      Try again
                    </button>
                  </div>
                ) : addresses.length === 0 ? (
                  <div className="py-14 text-center">
                    <MapPin size={36} className="mx-auto mb-3 text-[#A9D58D]" />
                    <h3 className="text-base font-bold text-[#193F2D]">
                      No saved addresses yet
                    </h3>
                    <p className="mt-1 text-sm text-[#829084]">
                      Add a delivery address so checkout is effortless.
                    </p>
                    <button
                      type="button"
                      onClick={openAddAddress}
                      className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#193F2D] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#245B3C]"
                    >
                      <Plus size={15} />
                      Add Address
                    </button>
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {addresses.map((address) => {
                      const busy = busyAddressId === address.id;
                      return (
                        <article
                          key={address.id}
                          className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                            address.is_default
                              ? 'border-[#245B3C] bg-[#F5F8F2]'
                              : 'border-[#193F2D]/12 bg-white hover:border-[#245B3C]/40'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h3 className="font-bold text-[#193F2D]">
                                  {address.full_name}
                                </h3>
                                <p className="mt-0.5 text-xs font-medium text-[#829084]">
                                  {address.phone}
                                </p>
                              </div>
                              {address.is_default && (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#245B3C] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                                  <Star size={11} className="fill-[#A9D58D] text-[#A9D58D]" />
                                  Default
                                </span>
                              )}
                            </div>

                            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                              {address.address_line}
                            </p>
                            <p className="mt-1 text-xs text-[#829084]">
                              {address.area}, {address.city}
                              {address.postal_code
                                ? ` - ${address.postal_code}`
                                : ''}
                            </p>
                            <span className="mt-3 inline-flex rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#245B3C] ring-1 ring-[#193F2D]/10">
                              {address.delivery_zone === 'outside_dhaka'
                                ? 'Outside Dhaka'
                                : 'Inside Dhaka'}
                            </span>
                          </div>

                          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#193F2D]/10 pt-4">
                            {!address.is_default && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  handleSetDefaultAddress(address.id)
                                }
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#A9D58D]/30 px-3 py-1.5 text-xs font-bold text-[#193F2D] transition hover:bg-[#A9D58D]/50 disabled:opacity-50"
                              >
                                <Star size={12} />
                                Set Default
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => openEditAddress(address)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#193F2D]/15 bg-white px-3 py-1.5 text-xs font-bold text-[#193F2D] transition hover:border-[#245B3C] disabled:opacity-50"
                            >
                              <Pencil size={12} />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDeleteAddress(address.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                            >
                              <Trash2 size={12} />
                              Delete
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* ==================== FOOD & MEAL TOOLS ==================== */}
            {activeSection === 'meal-planner' && (
              <MealPlannerSection
                plan={mealPlan}
                onChangePlan={setMealPlan}
                storeProducts={storeProducts}
                onCreateShoppingListFromPlan={handleCreateShoppingListFromPlan}
              />
            )}

            {activeSection === 'pantry' && (
              <PantryCookSection storeProducts={storeProducts} />
            )}

            {activeSection === 'shopping-lists' && (
              <ShoppingListsSection
                lists={shoppingLists}
                onChangeLists={setShoppingLists}
                storeProducts={storeProducts}
              />
            )}
          </div>
        </div>
      </div>

      {/* ==================== ORDER DETAILS MODAL ==================== */}
      <AnimatePresence>
        {selectedOrder && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrder(null)}
              className="fixed inset-0 bg-[#193F2D]/45 backdrop-blur-xs"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Order details for ${selectedOrder.order_number}`}
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto overflow-x-hidden rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
            >
              {(() => {
                const status = normalizeStatus(selectedOrder.order_status);
                const progressIndex = PROGRESS_STEPS.indexOf(status);

                return (
                  <>
                    <div className="flex items-start justify-between gap-4 border-b border-[#193F2D]/10 pb-4">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#245B3C]">
                          Order Details
                        </p>
                        <h2 className="mt-1 text-xl font-black text-[#193F2D]">
                          {selectedOrder.order_number}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#829084]">
                          Placed on {formatDate(selectedOrder.created_at)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(null)}
                        aria-label="Close order details"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#193F2D]/15 text-[#193F2D] hover:bg-[#F5F8F2]"
                      >
                        <X size={17} />
                      </button>
                    </div>

                    {/* Order Progress */}
                    <div className="mt-5 rounded-2xl bg-[#F5F8F2] p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#193F2D]">
                          <Truck size={14} className="text-[#245B3C]" />
                          Order Progress
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${statusBadgeClasses(status)}`}
                        >
                          {formatOrderStatusLabel(status)}
                        </span>
                      </div>

                      {status === 'cancelled' ? (
                        <p className="mt-2 text-xs font-semibold text-red-600">
                          Cancelled — This order has been cancelled
                          {selectedOrder.cancellation_request?.status ===
                          'approved'
                            ? ' after admin approval.'
                            : '.'}
                        </p>
                      ) : status === 'cancellation_requested' ? (
                        <p className="mt-2 text-xs font-semibold text-[#B45309]">
                          Cancellation Pending Admin Approval. Order progress is
                          paused while an admin reviews your request.
                        </p>
                      ) : (
                        <div className="mt-4 grid grid-cols-5 gap-1.5">
                          {PROGRESS_STEPS.map((step, i) => {
                            const reached =
                              progressIndex >= 0 && i <= progressIndex;
                            return (
                              <div key={step} className="text-center">
                                <div
                                  className={`h-2 rounded-full ${
                                    reached ? 'bg-[#245B3C]' : 'bg-[#193F2D]/15'
                                  }`}
                                />
                                <p
                                  className={`mt-1.5 text-[10px] font-bold capitalize ${
                                    reached
                                      ? 'text-[#193F2D]'
                                      : 'text-[#829084]'
                                  }`}
                                >
                                  {step}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Cancellation Request Status & Action */}
                    <div className="mt-4 min-w-0 rounded-2xl border border-[#193F2D]/12 bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#193F2D]">
                          <AlertCircle size={14} className="text-[#245B3C]" />
                          Cancellation Status
                        </span>
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${cancellationBadgeClasses(selectedOrder.cancellation_request)}`}
                        >
                          {getCancellationStatusLabel(
                            selectedOrder.cancellation_request,
                          )}
                        </span>
                      </div>

                      {selectedOrder.cancellation_request?.status ===
                        'pending' && (
                        <div className="mt-3 min-w-0 rounded-xl border border-[#D97706]/30 bg-[#FEF3C7]/60 p-3 text-xs text-[#92400E]">
                          <p className="font-bold">
                            Cancellation Pending Admin Approval
                          </p>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere] [word-break:break-word]">
                            <span className="font-semibold">Your reason: </span>
                            {selectedOrder.cancellation_request.reason}
                          </p>
                          {selectedOrder.cancellation_request.created_at && (
                            <p className="mt-1 text-[11px] opacity-80">
                              Requested on{' '}
                              {formatDate(
                                selectedOrder.cancellation_request.created_at,
                              )}
                            </p>
                          )}
                        </div>
                      )}

                      {selectedOrder.cancellation_request?.status ===
                        'approved' && (
                        <div className="mt-3 min-w-0 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                          <p className="font-bold">Cancelled</p>
                          <p className="mt-1 leading-relaxed">
                            Your cancellation request was approved by an admin.
                          </p>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere] [word-break:break-word]">
                            <span className="font-semibold">Your reason: </span>
                            {selectedOrder.cancellation_request.reason}
                          </p>
                          {selectedOrder.cancellation_request.reviewed_at && (
                            <p className="mt-1 text-[11px] opacity-80">
                              Approved on{' '}
                              {formatDate(
                                selectedOrder.cancellation_request.reviewed_at,
                              )}
                            </p>
                          )}
                        </div>
                      )}

                      {selectedOrder.cancellation_request?.status ===
                        'rejected' && (
                        <div className="mt-3 min-w-0 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                          <p className="font-bold">
                            Cancellation Request Rejected
                          </p>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere] [word-break:break-word]">
                            <span className="font-semibold">
                              Rejection reason:{' '}
                            </span>
                            {selectedOrder.cancellation_request
                              .rejection_reason || 'No reason provided.'}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap leading-relaxed opacity-90 [overflow-wrap:anywhere] [word-break:break-word]">
                            <span className="font-semibold">Your reason: </span>
                            {selectedOrder.cancellation_request.reason}
                          </p>
                          {selectedOrder.cancellation_request.reviewed_at && (
                            <p className="mt-1 text-[11px] opacity-80">
                              Reviewed on{' '}
                              {formatDate(
                                selectedOrder.cancellation_request.reviewed_at,
                              )}
                            </p>
                          )}
                        </div>
                      )}

                      {!selectedOrder.cancellation_request &&
                        canRequestCancellation(selectedOrder) && (
                          <div className="mt-3 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                            <p className="text-xs leading-relaxed text-[#475569]">
                              No Request. Need to cancel this order? Submit a
                              cancellation request for admin approval.
                            </p>
                            <button
                              type="button"
                              disabled={
                                cancelSubmittingId === selectedOrder.id
                              }
                              onClick={() =>
                                handleRequestCancellation(selectedOrder)
                              }
                              className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {cancelSubmittingId === selectedOrder.id ? (
                                <>
                                  <Loader2 size={14} className="animate-spin" />
                                  Submitting...
                                </>
                              ) : (
                                <>
                                  <Ban size={14} />
                                  Request Cancellation
                                </>
                              )}
                            </button>
                          </div>
                        )}

                      {!selectedOrder.cancellation_request &&
                        !canRequestCancellation(selectedOrder) && (
                          <p className="mt-2 text-xs text-[#829084]">
                            {status === 'shipped'
                              ? 'This order has already been shipped and is no longer eligible for cancellation.'
                              : status === 'delivered'
                                ? 'This order has already been delivered and cannot be cancelled.'
                                : status === 'cancelled'
                                  ? 'This order is already cancelled.'
                                  : 'Cancellation requests are not available for this order.'}
                          </p>
                        )}
                    </div>

                    {/* Items */}
                    <div className="mt-5">
                      <h3 className="mb-3 text-sm font-bold text-[#193F2D]">
                        Purchased Products ({countOrderItems(selectedOrder)})
                      </h3>
                      <div className="divide-y divide-[#193F2D]/8 rounded-2xl border border-[#193F2D]/10">
                        {(selectedOrder.items || []).map((item, idx) => (
                          <div
                            key={`${item.product_id}-${idx}`}
                            className="flex items-center justify-between gap-4 p-3.5"
                          >
                            <div className="flex min-w-0 items-center gap-3">
                              {item.image_url ? (
                                <img
                                  src={item.image_url}
                                  alt={item.name}
                                  className="h-12 w-12 shrink-0 rounded-xl bg-[#F5F8F2] object-cover"
                                />
                              ) : (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F5F8F2]">
                                  <ShoppingBag
                                    size={18}
                                    className="text-[#829084]"
                                  />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-[#193F2D]">
                                  {item.name}
                                </p>
                                <p className="text-xs text-[#829084]">
                                  {item.quantity} × {formatCurrency(item.price)}
                                  {item.unit ? ` / ${item.unit}` : ''}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 text-sm font-bold text-[#245B3C]">
                              {formatCurrency(
                                Number(item.price) * Number(item.quantity),
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Delivery & Payment */}
                    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-2xl border border-[#193F2D]/10 p-4">
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#245B3C]">
                          <MapPin size={13} />
                          Delivery Address
                        </p>
                        <p className="mt-2 text-sm font-bold text-[#193F2D]">
                          {selectedOrder.recipient_name}
                        </p>
                        <p className="text-xs text-[#829084]">
                          {selectedOrder.phone}
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                          {selectedOrder.delivery_address}, {selectedOrder.area}
                          , {selectedOrder.city}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#193F2D]/10 p-4">
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#245B3C]">
                          <CreditCard size={13} />
                          Payment Summary
                        </p>
                        <dl className="mt-2 space-y-1 text-xs">
                          <div className="flex justify-between">
                            <dt className="text-[#829084]">Method</dt>
                            <dd className="font-bold text-[#193F2D]">
                              {selectedOrder.payment_method}
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-[#829084]">Payment Status</dt>
                            <dd className="font-bold capitalize text-[#245B3C]">
                              {selectedOrder.payment_status}
                            </dd>
                          </div>
                          <div className="flex justify-between pt-1">
                            <dt className="text-[#829084]">Subtotal</dt>
                            <dd className="font-semibold text-[#193F2D]">
                              {formatCurrency(selectedOrder.subtotal)}
                            </dd>
                          </div>
                          <div className="flex justify-between">
                            <dt className="text-[#829084]">Delivery</dt>
                            <dd className="font-semibold text-[#193F2D]">
                              {formatCurrency(selectedOrder.delivery_charge)}
                            </dd>
                          </div>
                          {Number(selectedOrder.discount_amount) > 0 && (
                            <div className="flex justify-between">
                              <dt className="text-[#829084]">Discount</dt>
                              <dd className="font-semibold text-[#245B3C]">
                                -{formatCurrency(selectedOrder.discount_amount)}
                              </dd>
                            </div>
                          )}
                          <div className="flex justify-between border-t border-[#193F2D]/10 pt-2 text-sm">
                            <dt className="font-bold text-[#193F2D]">Total</dt>
                            <dd className="font-black text-[#193F2D]">
                              {formatCurrency(selectedOrder.total_amount)}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    {selectedOrder.customer_note && (
                      <p className="mt-4 whitespace-pre-wrap rounded-xl bg-[#F5F8F2] p-3 text-xs text-[#475569] [overflow-wrap:anywhere] [word-break:break-word]">
                        <span className="font-bold text-[#193F2D]">Note: </span>
                        {selectedOrder.customer_note}
                      </p>
                    )}
                  </>
                );
              })()}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== CANCELLATION REQUEST MODAL ==================== */}
      <AnimatePresence>
        {cancelModalOrder && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeCancelModal}
              className="fixed inset-0 bg-[#193F2D]/50 backdrop-blur-xs"
            />
            <motion.form
              onSubmit={handleSubmitCancellationRequest}
              role="dialog"
              aria-modal="true"
              aria-labelledby="cancel-modal-title"
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto overflow-x-hidden rounded-3xl bg-white p-5 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#193F2D]/10 pb-4">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-800 ring-1 ring-amber-200">
                    <AlertCircle size={12} />
                    Request Cancellation
                  </span>
                  <h2
                    id="cancel-modal-title"
                    className="mt-2 text-lg font-black leading-snug text-[#193F2D] sm:text-xl"
                  >
                    Why do you want to cancel this order?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                    Order{' '}
                    <span className="font-bold text-[#193F2D]">
                      {cancelModalOrder.order_number}
                    </span>{' '}
                    will be sent for admin review and will not be cancelled
                    until approved.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(cancelSubmittingId)}
                  onClick={closeCancelModal}
                  aria-label="Close cancellation request modal"
                  className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#193F2D]/15 text-[#193F2D] transition hover:bg-[#F5F8F2] disabled:opacity-50"
                >
                  <X size={17} />
                </button>
              </div>

              <fieldset
                disabled={Boolean(cancelSubmittingId)}
                className="mt-5 space-y-2.5"
              >
                <legend className="sr-only">
                  Select a reason for cancelling this order
                </legend>
                {CANCELLATION_REASONS.map((reasonOption) => {
                  const selected = cancelSelectedReason === reasonOption;
                  return (
                    <label
                      key={reasonOption}
                      className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition ${
                        selected
                          ? 'border-[#245B3C] bg-[#F5F8F2] text-[#193F2D] ring-1 ring-[#245B3C]/30'
                          : 'border-[#193F2D]/12 bg-white text-[#475569] hover:border-[#245B3C]/40 hover:bg-[#F5F8F2]/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancellation_reason"
                        value={reasonOption}
                        checked={selected}
                        onChange={() => {
                          setCancelSelectedReason(reasonOption);
                          setCancelFormError('');
                          if (reasonOption !== 'Other') {
                            setCancelOtherReason('');
                          }
                        }}
                        className="h-4 w-4 shrink-0 accent-[#245B3C]"
                      />
                      <span className="min-w-0 leading-snug">
                        {reasonOption}
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              <AnimatePresence initial={false}>
                {cancelSelectedReason === 'Other' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4">
                      <label
                        htmlFor="cancel-other-reason"
                        className="mb-1.5 block text-xs font-bold text-[#193F2D]"
                      >
                        Explanation <span className="text-red-600">*</span>
                      </label>
                      <textarea
                        id="cancel-other-reason"
                        rows={4}
                        maxLength={OTHER_REASON_MAX_LENGTH}
                        disabled={Boolean(cancelSubmittingId)}
                        value={cancelOtherReason}
                        onChange={(e) => {
                          setCancelOtherReason(e.target.value);
                          if (cancelFormError) setCancelFormError('');
                        }}
                        placeholder="Please explain why you want to cancel..."
                        className="w-full resize-none rounded-2xl border border-[#193F2D]/20 bg-[#F5F8F2] p-3.5 text-sm leading-relaxed text-[#193F2D] outline-none transition placeholder:text-[#829084] focus:border-[#245B3C] focus:bg-white focus:ring-2 focus:ring-[#A9D58D]/40 disabled:opacity-60"
                      />
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#829084]">
                          Required when &quot;Other&quot; is selected.
                        </span>
                        <span
                          className={`font-semibold ${
                            cancelOtherReason.length >= OTHER_REASON_MAX_LENGTH
                              ? 'text-red-600'
                              : 'text-[#829084]'
                          }`}
                        >
                          {cancelOtherReason.length} / {OTHER_REASON_MAX_LENGTH}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {cancelFormError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 [overflow-wrap:anywhere] [word-break:break-word]"
                >
                  {cancelFormError}
                </p>
              )}

              <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-[#193F2D]/10 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={Boolean(cancelSubmittingId)}
                  onClick={closeCancelModal}
                  className="cursor-pointer rounded-full border border-[#193F2D]/15 px-5 py-2.5 text-sm font-bold text-[#193F2D] transition hover:bg-[#F5F8F2] disabled:opacity-50"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  disabled={
                    Boolean(cancelSubmittingId) ||
                    !cancelSelectedReason ||
                    (cancelSelectedReason === 'Other' &&
                      !cancelOtherReason.trim())
                  }
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cancelSubmittingId === cancelModalOrder.id ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Ban size={15} />
                      Submit Request
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ==================== ADDRESS MODAL ==================== */}
      <AnimatePresence>
        {addressModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !addressSaving && setAddressModalOpen(false)}
              className="fixed inset-0 bg-[#193F2D]/45 backdrop-blur-xs"
            />
            <motion.form
              onSubmit={handleSaveAddress}
              role="dialog"
              aria-modal="true"
              aria-label={editingAddress ? 'Edit address' : 'Add new address'}
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7"
            >
              <div className="flex items-center justify-between border-b border-[#193F2D]/10 pb-4">
                <h2 className="text-lg font-black text-[#193F2D]">
                  {editingAddress ? 'Edit Address' : 'Add New Address'}
                </h2>
                <button
                  type="button"
                  disabled={addressSaving}
                  onClick={() => setAddressModalOpen(false)}
                  aria-label="Close address form"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#193F2D]/15 text-[#193F2D] hover:bg-[#F5F8F2]"
                >
                  <X size={17} />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.full_name}
                      onChange={(e) =>
                        setAddressForm((f) => ({
                          ...f,
                          full_name: e.target.value,
                        }))
                      }
                      className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                      Phone
                    </label>
                    <input
                      type="tel"
                      required
                      value={addressForm.phone}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, phone: e.target.value }))
                      }
                      className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                    Street Address
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.address_line}
                    onChange={(e) =>
                      setAddressForm((f) => ({
                        ...f,
                        address_line: e.target.value,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                      Area
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.area}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, area: e.target.value }))
                      }
                      className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                      City
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.city}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, city: e.target.value }))
                      }
                      className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                      Postal Code
                    </label>
                    <input
                      type="text"
                      value={addressForm.postal_code}
                      onChange={(e) =>
                        setAddressForm((f) => ({
                          ...f,
                          postal_code: e.target.value,
                        }))
                      }
                      className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#193F2D]">
                    Delivery Zone
                  </label>
                  <select
                    value={addressForm.delivery_zone}
                    onChange={(e) =>
                      setAddressForm((f) => ({
                        ...f,
                        delivery_zone: e.target.value as
                          | 'inside_dhaka'
                          | 'outside_dhaka',
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-[#193F2D]/15 bg-[#F5F8F2] px-3.5 text-sm font-medium text-[#193F2D] outline-none focus:border-[#245B3C] focus:bg-white"
                  >
                    <option value="inside_dhaka">Inside Dhaka</option>
                    <option value="outside_dhaka">Outside Dhaka</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#193F2D]">
                  <input
                    type="checkbox"
                    checked={addressForm.is_default}
                    onChange={(e) =>
                      setAddressForm((f) => ({
                        ...f,
                        is_default: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#245B3C]"
                  />
                  Set as default delivery address
                </label>
              </div>

              <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#193F2D]/10 pt-5">
                <button
                  type="button"
                  disabled={addressSaving}
                  onClick={() => setAddressModalOpen(false)}
                  className="cursor-pointer rounded-full border border-[#193F2D]/15 px-5 py-2.5 text-sm font-bold text-[#193F2D] hover:bg-[#F5F8F2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addressSaving}
                  className="cursor-pointer rounded-full bg-[#193F2D] px-6 py-2.5 text-sm font-bold text-white transition hover:bg-[#245B3C] disabled:opacity-60"
                >
                  {addressSaving
                    ? 'Saving...'
                    : editingAddress
                      ? 'Save Changes'
                      : 'Add Address'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
