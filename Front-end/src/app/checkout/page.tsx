'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import GlobalLoader from '@/components/ui/GlobalLoader';
import { getCartItems, syncGuestCartToServer } from '@/lib/cart';
import {
  clearStoredPromoCode,
  formatDiscountPercent,
  getStoredPromoCode,
  normalizePromoCode,
  roundMoney,
  setStoredPromoCode,
  type AppliedPromo,
} from '@/lib/discount';
import {
  PriceFlip,
  ProgressButton,
} from '@/components/motion/MotionPrimitives';
import { SPRING_FLUID, SPRING_SNAPPY } from '@/lib/motion';
import {
  MapPin,
  Plus,
  Check,
  ChevronDown,
  ShoppingBag,
  Truck,
  ShieldCheck,
  ArrowRight,
  Leaf,
  Package,
  X,
  Smartphone,
  CreditCard,
  Banknote,
  Printer,
  Tag,
  Loader2,
  CheckCircle2,
} from 'lucide-react';

type Address = {
  id: string;
  full_name: string;
  phone: string;
  address_line: string;
  area: string;
  city: string;
  postal_code?: string | null;
  delivery_zone: 'inside_dhaka' | 'outside_dhaka';
  is_default: boolean;
};

type CartItem = {
  id: string;
  product_name: string;
  image_url?: string | null;
  brand?: string | null;
  price: number | string;
  original_price?: number | string;
  discount_percentage?: number | string;
  discounted_price?: number | string;
  discount_amount?: number | string;
  original_line_total?: number | string;
  quantity: number;
  line_total?: number | string;
};

type PaymentMethod = 'COD' | 'BKASH' | 'NAGAD' | 'BANK';

type InvoiceData = {
  orderId: string;
  date: string;
  address: Address;
  items: CartItem[];
  subtotal: number;
  productDiscountAmount: number;
  promoCode: string | null;
  promoDiscountAmount: number;
  deliveryCharge: number;
  total: number;
  paymentMethod: PaymentMethod;
  demoPaymentCompleted: boolean;
};

const initialForm = {
  full_name: '',
  phone: '',
  address_line: '',
  area: '',
  city: 'Dhaka',
  postal_code: '',
  delivery_zone: 'inside_dhaka' as 'inside_dhaka' | 'outside_dhaka',
  is_default: false,
};

const paymentOptions: {
  value: PaymentMethod;
  label: string;
  description: string;
  icon: typeof Banknote;
}[] = [
  {
    value: 'COD',
    label: 'Cash on Delivery',
    description: 'Pay when your order arrives',
    icon: Banknote,
  },
  {
    value: 'BKASH',
    label: 'bKash',
    description: 'Simulated bKash payment',
    icon: Smartphone,
  },
  {
    value: 'NAGAD',
    label: 'Nagad',
    description: 'Simulated Nagad payment',
    icon: Smartphone,
  },
  {
    value: 'BANK',
    label: 'Bank / Card',
    description: 'Simulated bank or card payment',
    icon: CreditCard,
  },
];

export default function Page() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [showForm, setShowForm] = useState(true);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [cartError, setCartError] = useState('');
  const [addressError, setAddressError] = useState('');
  const [orderError, setOrderError] = useState('');

  const [form, setForm] = useState(initialForm);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');

  const [showDemoPayment, setShowDemoPayment] = useState(false);
  const [invoice, setInvoice] = useState<InvoiceData | null>(null);

  useEffect(() => {
    async function loadCheckoutData() {
      setPageLoading(true);
      setCartError('');
      setAddressError('');

      const [cartResult, addressResult] = await Promise.allSettled([
        fetch('/api/carts', { cache: 'no-store', credentials: 'include' }),
        fetch('/api/addresses', { cache: 'no-store', credentials: 'include' }),
      ]);

      if (cartResult.status === 'fulfilled') {
        try {
          const response = cartResult.value;
          let data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Unable to load your cart.');
          }

          // Safety net: if any guest cart items remain unsynced after login, merge them now.
          if (getCartItems().length > 0) {
            const syncResult = await syncGuestCartToServer();
            if (syncResult.syncedCount > 0) {
              const refreshedResponse = await fetch('/api/carts', {
                cache: 'no-store',
                credentials: 'include',
              });
              if (refreshedResponse.ok) {
                data = await refreshedResponse.json();
              }
            }
          }

          setCartItems(data.cart_items ?? data.data?.cart_items ?? []);
        } catch (error) {
          setCartError(
            error instanceof Error
              ? error.message
              : 'Unable to load your cart.',
          );
        }
      } else {
        setCartError('Unable to connect to your cart.');
      }

      if (addressResult.status === 'fulfilled') {
        try {
          const response = addressResult.value;
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Unable to load saved addresses.');
          }

          const loadedAddresses: Address[] =
            data.addresses ?? data.data?.addresses ?? data.data ?? data;

          if (!Array.isArray(loadedAddresses)) {
            throw new Error('Unexpected address response from server.');
          }

          setAddresses(loadedAddresses);

          const defaultAddress = loadedAddresses.find(
            (address) => address.is_default,
          );

          if (defaultAddress) {
            setSelectedAddress(defaultAddress.id);
            setShowForm(false);
          } else if (loadedAddresses.length > 0) {
            setSelectedAddress(loadedAddresses[0].id);
            setShowForm(false);
          }
        } catch (error) {
          setAddressError(
            error instanceof Error
              ? error.message
              : 'Unable to load saved addresses.',
          );
        }
      } else {
        setAddressError('Unable to connect to saved addresses.');
      }

      setPageLoading(false);
    }

    loadCheckoutData();
  }, []);

  const originalSubtotal = roundMoney(
    cartItems.reduce(
      (sum, item) =>
        sum +
        Number(
          item.original_line_total ??
            Number(item.original_price ?? item.price) * Number(item.quantity),
        ),
      0,
    ),
  );

  const discountedSubtotal = roundMoney(
    cartItems.reduce(
      (sum, item) =>
        sum +
        Number(item.line_total ?? Number(item.price) * Number(item.quantity)),
      0,
    ),
  );

  const productDiscountAmount = roundMoney(
    Math.max(0, originalSubtotal - discountedSubtotal),
  );

  async function applyPromoCode(rawCode: string, silent = false) {
    const normalized = normalizePromoCode(rawCode);
    if (!normalized) {
      if (!silent) setPromoError('Please enter a promo code.');
      return;
    }
    if (!silent && appliedPromo && appliedPromo.code === normalized) {
      setPromoError(`Promo code ${normalized} is already applied.`);
      return;
    }

    try {
      if (!silent) {
        setPromoLoading(true);
        setPromoError('');
      }

      const response = await fetch('/api/orders/validate-promo', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: normalized }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(' ')
          : typeof data?.message === 'string'
            ? data.message
            : 'Invalid promo code.';
        setAppliedPromo(null);
        clearStoredPromoCode();
        if (!silent) setPromoError(message);
        return;
      }

      setAppliedPromo({
        code: String(data.code),
        discount_percentage: Number(data.discount_percentage),
        eligible_subtotal: Number(data.eligible_subtotal),
        discount_amount: Number(data.discount_amount),
        message: String(data.message || `Promo code ${data.code} applied!`),
      });
      setPromoCodeInput(String(data.code));
      setStoredPromoCode(String(data.code));
      setPromoError('');
    } catch {
      if (!silent) {
        setPromoError('Unable to validate promo code right now.');
      }
    } finally {
      if (!silent) setPromoLoading(false);
    }
  }

  function removePromoCode() {
    setAppliedPromo(null);
    setPromoCodeInput('');
    setPromoError('');
    clearStoredPromoCode();
  }

  useEffect(() => {
    if (pageLoading || cartItems.length === 0) return;
    const savedCode = getStoredPromoCode();
    if (!savedCode) return;

    let active = true;
    fetch('/api/orders/validate-promo', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: savedCode }),
    })
      .then(async (response) => {
        if (!active) return;
        const data = await response.json().catch(() => null);
        if (!response.ok || !data) {
          setAppliedPromo(null);
          clearStoredPromoCode();
          return;
        }
        setAppliedPromo({
          code: String(data.code),
          discount_percentage: Number(data.discount_percentage),
          eligible_subtotal: Number(data.eligible_subtotal),
          discount_amount: Number(data.discount_amount),
          message: String(data.message || `Promo code ${data.code} applied!`),
        });
        setPromoCodeInput(String(data.code));
        setStoredPromoCode(String(data.code));
        setPromoError('');
      })
      .catch(() => {
        // Ignore transient network errors during background promo restore.
      });

    return () => {
      active = false;
    };
  }, [pageLoading, cartItems.length]);

  const promoDiscountAmount = appliedPromo
    ? roundMoney(
        discountedSubtotal * (appliedPromo.discount_percentage / 100),
      )
    : 0;

  const activeAddress = addresses.find(
    (address) => address.id === selectedAddress,
  );

  const deliveryZone = activeAddress?.delivery_zone ?? form.delivery_zone;
  const deliveryCharge = deliveryZone === 'inside_dhaka' ? 60 : 120;
  const total = roundMoney(
    Math.max(0, discountedSubtotal - promoDiscountAmount + deliveryCharge),
  );

  function updateForm(field: keyof typeof form, value: string | boolean) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function saveAddress() {
    if (
      !form.full_name.trim() ||
      !form.phone.trim() ||
      !form.address_line.trim() ||
      !form.area.trim() ||
      !form.city.trim()
    ) {
      alert('Please complete all required address fields.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save address.');
      }

      const newAddress = data.address ?? data.data?.address;

      if (!newAddress?.id) {
        throw new Error('Address was saved but no address ID was returned.');
      }

      setAddresses((previous) => [
        ...previous.map((item) => ({
          ...item,
          is_default: newAddress.is_default ? false : item.is_default,
        })),
        newAddress,
      ]);

      setSelectedAddress(newAddress.id);
      setShowForm(false);
      setForm(initialForm);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Unable to save address.');
    } finally {
      setLoading(false);
    }
  }

  async function placeOrder() {
    if (!selectedAddress || !activeAddress) {
      setOrderError('Please select a delivery address.');
      return;
    }

    if (cartItems.length === 0) {
      setOrderError('Your cart is empty.');
      return;
    }

    setLoading(true);
    setOrderError('');

    try {
      const response = await fetch('/api/orders/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address_id: selectedAddress,
          payment_method: paymentMethod,
          recipient_name: activeAddress.full_name,
          phone: activeAddress.phone,
          delivery_address: activeAddress.address_line,
          area: activeAddress.area,
          city: activeAddress.city,
          delivery_zone: activeAddress.delivery_zone,
          ...(appliedPromo?.code ? { promo_code: appliedPromo.code } : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to place your order.');
      }

      const order = data.order ?? data.data?.order ?? data.data ?? data;

      const orderId = String(
        order.order_number ??
          order.id ??
          data.order_id ??
          data.id ??
          'Order confirmed',
      );

      const invoiceData: InvoiceData = {
        orderId,
        date: new Date().toLocaleString('en-BD'),
        address: activeAddress,
        items: [...cartItems],
        subtotal: Number(order.subtotal ?? originalSubtotal),
        productDiscountAmount: Number(
          order.product_discount_amount ?? productDiscountAmount,
        ),
        promoCode: order.promo_code ?? appliedPromo?.code ?? null,
        promoDiscountAmount: Number(
          order.promo_discount_amount ?? promoDiscountAmount,
        ),
        deliveryCharge: Number(order.delivery_charge ?? deliveryCharge),
        total: Number(order.total_amount ?? total),
        paymentMethod,
        demoPaymentCompleted: false,
      };

      clearStoredPromoCode();
      setAppliedPromo(null);
      setPromoCodeInput('');
      setInvoice(invoiceData);

      if (paymentMethod === 'COD') {
        setCartItems([]);
        window.dispatchEvent(new Event('freshmart-cart-updated'));
      } else {
        setShowDemoPayment(true);
      }
    } catch (error) {
      setOrderError(
        error instanceof Error ? error.message : 'Unable to place your order.',
      );
    } finally {
      setLoading(false);
    }
  }

  function completeDemoPayment() {
    if (!invoice) return;

    setInvoice({
      ...invoice,
      demoPaymentCompleted: true,
    });

    setCartItems([]);
    window.dispatchEvent(new Event('freshmart-cart-updated'));
    setShowDemoPayment(false);
  }

  function printInvoice() {
    window.print();
  }

  const selectedPayment = paymentOptions.find(
    (option) => option.value === paymentMethod,
  );

  // Demo payment screen
  if (showDemoPayment && invoice) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f8f2] px-5 py-12">
        <section className="w-full max-w-md overflow-hidden rounded-3xl border border-[#e5ebdf] bg-white shadow-xl">
          <div className="bg-[#193f2d] px-7 py-8 text-center text-white">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10">
              <Smartphone size={32} />
            </div>
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.2em] text-[#acd09c]">
              Demo payment
            </p>
            <h1 className="mt-2 text-2xl font-semibold">
              {selectedPayment?.label} Checkout
            </h1>
            <p className="mt-2 text-sm text-white/60">
              This is a simulated payment experience.
            </p>
          </div>

          <div className="p-7">
            <div className="rounded-2xl bg-[#f0f6ec] p-5 text-center">
              <p className="text-sm text-[#718272]">Order amount</p>
              <p className="mt-2 text-4xl font-bold text-[#1e593b]">
                ৳{invoice.total.toLocaleString('en-BD')}
              </p>
            </div>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#829084]">Order ID</span>
                <span className="font-semibold">{invoice.orderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#829084]">Payment method</span>
                <span className="font-semibold">{selectedPayment?.label}</span>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-800">
              Demo only. No money will be transferred. This action does not
              verify or record a real payment.
            </div>

            <button
              onClick={completeDemoPayment}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#245b3c] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#19472e]"
            >
              Simulate successful payment
              <Check size={18} />
            </button>
          </div>
        </section>
      </main>
    );
  }

  // Invoice screen
  if (invoice) {
    return (
      <main className="min-h-screen bg-[#f5f8f2] px-5 py-10 md:px-10">
        <div className="no-print mx-auto mb-6 flex max-w-4xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-[#39734b]">FreshMart BD</p>
            <h1 className="mt-1 text-2xl font-bold text-[#193b2b]">
              Order confirmation
            </h1>
          </div>

          <button
            onClick={printInvoice}
            className="flex items-center gap-2 rounded-xl bg-[#245b3c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#19472e]"
          >
            <Printer size={17} />
            Download / Print Invoice
          </button>
        </div>

        <section className="invoice-area mx-auto max-w-4xl rounded-3xl border border-[#e5ebdf] bg-white p-6 shadow-sm md:p-10">
          <div className="flex flex-col justify-between gap-6 border-b border-dashed border-[#dce6d8] pb-7 sm:flex-row">
            <div>
              <div className="flex items-center gap-2 text-[#39734b]">
                <Leaf size={22} />
                <span className="text-xl font-bold">FreshMart BD</span>
              </div>
              <p className="mt-3 text-sm text-[#829084]">
                Fresh choices. Better living.
              </p>
            </div>

            <div className="sm:text-right">
              <h2 className="text-3xl font-bold text-[#193b2b]">INVOICE</h2>
              <p className="mt-2 text-sm text-[#829084]">
                Order ID: {invoice.orderId}
              </p>
              <p className="mt-1 text-sm text-[#829084]">{invoice.date}</p>
            </div>
          </div>

          <div className="grid gap-6 border-b border-[#edf1e9] py-7 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#829084]">
                Delivery to
              </p>
              <p className="mt-3 font-semibold text-[#294333]">
                {invoice.address.full_name}
              </p>
              <p className="mt-1 text-sm leading-6 text-[#718272]">
                {invoice.address.address_line}, {invoice.address.area},{' '}
                {invoice.address.city}
              </p>
              <p className="mt-1 text-sm text-[#718272]">
                {invoice.address.phone}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#829084]">
                Payment information
              </p>
              <p className="mt-3 font-semibold text-[#294333]">
                {
                  paymentOptions.find(
                    (option) => option.value === invoice.paymentMethod,
                  )?.label
                }
              </p>
              <p className="mt-1 text-sm text-[#718272]">
                {invoice.paymentMethod === 'COD'
                  ? 'Payment due on delivery'
                  : invoice.demoPaymentCompleted
                    ? 'Demo payment simulated - not a real transaction'
                    : 'Demo payment not completed'}
              </p>
            </div>
          </div>

          <div className="py-7">
            <h3 className="mb-4 font-semibold text-[#294333]">Order items</h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#e8eee4] text-xs text-[#829084]">
                    <th className="pb-3 font-semibold">Product</th>
                    <th className="pb-3 text-center font-semibold">Qty</th>
                    <th className="pb-3 text-right font-semibold">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item) => (
                    <tr key={item.id} className="border-b border-[#f0f3ed]">
                      <td className="py-4 font-medium text-[#294333]">
                        {item.product_name}
                      </td>
                      <td className="py-4 text-center text-[#718272]">
                        {item.quantity}
                      </td>
                      <td className="py-4 text-right font-semibold text-[#294333]">
                        ৳
                        {Number(
                          item.line_total ?? Number(item.price) * item.quantity,
                        ).toLocaleString('en-BD')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="ml-auto max-w-sm space-y-3 border-t border-dashed border-[#dce6d8] pt-6">
            <div className="flex justify-between text-sm text-[#829084]">
              <span>Subtotal</span>
              <span>৳{invoice.subtotal.toLocaleString('en-BD')}</span>
            </div>
            {invoice.productDiscountAmount > 0 && (
              <div className="flex justify-between text-sm text-[#245b3c]">
                <span>Product discounts</span>
                <span>
                  -৳{invoice.productDiscountAmount.toLocaleString('en-BD')}
                </span>
              </div>
            )}
            {invoice.promoDiscountAmount > 0 && (
              <div className="flex justify-between text-sm text-[#245b3c]">
                <span>
                  Promo discount
                  {invoice.promoCode ? ` (${invoice.promoCode})` : ''}
                </span>
                <span>
                  -৳{invoice.promoDiscountAmount.toLocaleString('en-BD')}
                </span>
              </div>
            )}
            <div className="flex justify-between text-sm text-[#829084]">
              <span>Delivery charge</span>
              <span>৳{invoice.deliveryCharge.toLocaleString('en-BD')}</span>
            </div>
            <div className="flex justify-between border-t border-[#edf1e9] pt-4 text-lg font-bold text-[#1e593b]">
              <span>Total</span>
              <span>৳{invoice.total.toLocaleString('en-BD')}</span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={SPRING_FLUID}
            className="mt-8 rounded-2xl bg-[#f0f6ec] p-5 text-center"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...SPRING_SNAPPY, delay: 0.14 }}
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#39734b] text-white shadow-[0_8px_20px_rgba(57,115,75,0.28)]"
            >
              <Check size={24} strokeWidth={2.75} />
            </motion.div>
            <p className="mt-3 font-semibold text-[#31583c]">
              Your order has been created!
            </p>
            <p className="mt-1 text-xs text-[#849581]">
              Thank you for shopping with FreshMart BD.
            </p>
            <Link
              href="/dashboard"
              className="no-print mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#39734b]/25 bg-white px-4 py-2 text-xs font-bold text-[#245b3c] transition hover:bg-[#39734b] hover:text-white"
            >
              Track your order
              <ArrowRight size={13} />
            </Link>
          </motion.div>

          <p className="mt-7 text-center text-xs text-[#9aa69a]">
            This invoice was generated by FreshMart BD.
          </p>
        </section>

        <style jsx global>{`
          @media print {
            html,
            body {
              background: white !important;
              margin: 0 !important;
              padding: 0 !important;
            }

            /* Hide the website navbar and navigation */
            header,
            nav,
            [role='navigation'],
            .no-print {
              display: none !important;
            }

            /* Show only the invoice */
            body * {
              visibility: hidden;
            }

            .invoice-area,
            .invoice-area * {
              visibility: visible;
            }

            .invoice-area {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
              border: none !important;
              border-radius: 0 !important;
              box-shadow: none !important;
              background: white !important;
            }

            @page {
              size: A4;
              margin: 15mm;
            }
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f8f2] pb-20 text-[#193b2b]">
      <section className="relative overflow-hidden bg-[#123d2b] px-5 py-12 text-white md:px-10 md:py-16">
        <div className="pointer-events-none absolute -right-24 -top-40 h-96 w-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-10 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute bottom-[-120px] left-[40%] h-72 w-72 rounded-full bg-[#8acb78]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl">
          <div className="mb-5 flex items-center gap-2 text-sm text-[#b8d7c0]">
            <Leaf size={16} />
            <span>FreshMart BD</span>
            <span className="text-white/30">/</span>
            <span className="text-white">Checkout</span>
          </div>

          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-[#a9d58d]">
                Almost there
              </p>
              <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">
                Complete your
                <span className="block text-[#a9d58d]">order.</span>
              </h1>
              <p className="mt-4 max-w-md text-sm leading-7 text-white/65 md:text-base">
                A few more details and your fresh groceries will be on their way
                to your doorstep.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.07] p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#a9d58d]/15 text-[#bce39e]">
                <ShieldCheck size={23} />
              </div>
              <div>
                <p className="text-sm font-semibold">Secure checkout</p>
                <p className="mt-1 text-xs text-white/55">
                  Your order details are protected
                </p>
              </div>
            </div>
          </div>

          {/* Checkout Step Glide Indicator */}
          {(() => {
            const activeStep = loading ? 3 : selectedAddress ? 2 : 1;
            const steps = [
              { num: 1, label: 'Delivery Address' },
              { num: 2, label: 'Payment Method' },
              { num: 3, label: 'Confirm Order' },
            ];
            const progressPct = ((activeStep - 1) / (steps.length - 1)) * 100;
            return (
              <div className="mt-8 max-w-xl">
                <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: progressPct / 100 }}
                    transition={SPRING_FLUID}
                    className="h-full w-full origin-left rounded-full bg-[#a9d58d]"
                  />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {steps.map((step) => {
                    const reached = activeStep >= step.num;
                    return (
                      <div key={step.num} className="flex items-center gap-2">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition-colors ${
                            reached
                              ? 'bg-[#a9d58d] text-[#123d2b]'
                              : 'bg-white/15 text-white/60'
                          }`}
                        >
                          {activeStep > step.num ? <Check size={12} strokeWidth={3} /> : step.num}
                        </span>
                        <span
                          className={`truncate text-xs font-semibold transition-colors ${
                            reached ? 'text-white' : 'text-white/55'
                          }`}
                        >
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-5 pt-9 md:px-10 lg:grid-cols-[1fr_410px] lg:gap-10">
        <div className="space-y-7">
          <section className="rounded-3xl border border-[#e5ebdf] bg-white p-5 shadow-[0_8px_35px_rgba(25,59,43,0.035)] md:p-8">
            <div className="mb-7 flex items-start justify-between gap-4">
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#edf5e9] text-[#39734b]">
                  <MapPin size={23} />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">Delivery address</h2>
                  <p className="mt-1 text-sm text-[#829084]">
                    Where should we deliver your groceries?
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#edf5e9] px-3 py-1.5 text-xs font-semibold text-[#39734b]">
                STEP 01
              </span>
            </div>

            {pageLoading ? (
              <div className="flex justify-center py-6">
                <GlobalLoader
                  variant="inline"
                  message="Loading your saved addresses..."
                />
              </div>
            ) : (
              <>
                {addressError && (
                  <p className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                    {addressError}
                  </p>
                )}

                {addresses.length > 0 && (
                  <div className="mb-6 space-y-3">
                    {addresses.map((address) => (
                      <button
                        key={address.id}
                        onClick={() => {
                          setSelectedAddress(address.id);
                          setShowForm(false);
                        }}
                        className={`w-full rounded-2xl border p-4 text-left transition ${
                          selectedAddress === address.id
                            ? 'border-[#4e8955] bg-[#f3f8ef]'
                            : 'border-[#e9eee5] hover:border-[#b5c9ad]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                              selectedAddress === address.id
                                ? 'border-[#4e8955] bg-[#4e8955] text-white'
                                : 'border-[#cbd5c7]'
                            }`}
                          >
                            {selectedAddress === address.id && (
                              <Check size={12} />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold">
                                {address.full_name}
                              </p>
                              {address.is_default && (
                                <span className="rounded-full bg-[#e7f2df] px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#477c4b]">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-sm text-[#78857a]">
                              {address.phone}
                            </p>
                            <p className="mt-2 text-sm leading-6 text-[#536456]">
                              {address.address_line}, {address.area},{' '}
                              {address.city}
                              {address.postal_code &&
                                ` - ${address.postal_code}`}
                            </p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {!showForm && addresses.length > 0 ? (
                  <button
                    onClick={() => setShowForm(true)}
                    className="flex items-center gap-2 text-sm font-semibold text-[#39734b] hover:text-[#193b2b]"
                  >
                    <Plus size={17} />
                    Add another address
                  </button>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold">
                        {addresses.length > 0 ? 'New address' : 'Your address'}
                      </h3>
                      {addresses.length > 0 && (
                        <button
                          onClick={() => setShowForm(false)}
                          className="rounded-lg p-2 text-[#839083] hover:bg-[#f1f5ee]"
                        >
                          <X size={18} />
                        </button>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        label="Full name"
                        placeholder="Recipient name"
                        value={form.full_name}
                        onChange={(v) => updateForm('full_name', v)}
                      />
                      <FormField
                        label="Phone number"
                        placeholder="01XXXXXXXXX"
                        value={form.phone}
                        onChange={(v) => updateForm('phone', v)}
                      />
                      <div className="sm:col-span-2">
                        <FormField
                          label="Full delivery address"
                          placeholder="House, road, building, apartment..."
                          value={form.address_line}
                          onChange={(v) => updateForm('address_line', v)}
                        />
                      </div>
                      <FormField
                        label="Area / Thana"
                        placeholder="e.g. Dhanmondi"
                        value={form.area}
                        onChange={(v) => updateForm('area', v)}
                      />
                      <FormField
                        label="City"
                        placeholder="e.g. Dhaka"
                        value={form.city}
                        onChange={(v) => updateForm('city', v)}
                      />
                      <FormField
                        label="Postal code (optional)"
                        placeholder="Postal code"
                        value={form.postal_code}
                        onChange={(v) => updateForm('postal_code', v)}
                      />

                      <div>
                        <label className="mb-2 block text-xs font-semibold text-[#536456]">
                          Delivery zone
                        </label>
                        <div className="relative">
                          <select
                            value={form.delivery_zone}
                            onChange={(e) =>
                              updateForm('delivery_zone', e.target.value)
                            }
                            className="w-full appearance-none rounded-xl border border-[#e4eae0] bg-[#fafcf8] px-4 py-3.5 text-sm text-[#193b2b] outline-none transition focus:border-[#6a9b65] focus:ring-4 focus:ring-[#6a9b65]/10"
                          >
                            <option value="inside_dhaka">Inside Dhaka</option>
                            <option value="outside_dhaka">Outside Dhaka</option>
                          </select>
                          <ChevronDown
                            size={17}
                            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#829084]"
                          />
                        </div>
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-3 text-sm text-[#536456]">
                      <input
                        type="checkbox"
                        checked={form.is_default}
                        onChange={(e) =>
                          updateForm('is_default', e.target.checked)
                        }
                        className="h-4 w-4 accent-[#39734b]"
                      />
                      Save as my default delivery address
                    </label>

                    <button
                      onClick={saveAddress}
                      disabled={loading}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1e593b] px-5 py-4 text-sm font-semibold text-white transition hover:bg-[#17462f] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                    >
                      {loading ? 'Saving address...' : 'Save delivery address'}
                      {!loading && <ArrowRight size={17} />}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          <section className="rounded-3xl border border-[#e5ebdf] bg-white p-5 shadow-[0_8px_35px_rgba(25,59,43,0.035)] md:p-8">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf5e9] text-[#39734b]">
                <Truck size={23} />
              </div>
              <div>
                <h2 className="text-lg font-semibold">Delivery information</h2>
                <p className="mt-1 text-sm text-[#829084]">
                  Your order will be delivered to your selected address.
                </p>
              </div>
            </div>
            <div className="mt-5 rounded-2xl bg-[#f5f8f2] p-4 text-sm leading-6 text-[#627363]">
              <p className="font-semibold text-[#31583c]">
                Freshness delivered to your door.
              </p>
              We&apos;ll keep your groceries carefully packed until they reach
              you.
            </div>
          </section>

          <section className="rounded-3xl border border-[#e5ebdf] bg-white p-5 shadow-[0_8px_35px_rgba(25,59,43,0.035)] md:p-8">
            <div className="mb-7 flex items-start justify-between gap-4">
              <div className="flex gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#edf5e9] text-[#39734b]">
                  <CreditCard size={23} />
                </div>
                <div>
                  <h2 className="text-xl font-semibold">Payment method</h2>
                  <p className="mt-1 text-sm text-[#829084]">
                    Choose how you want to pay.
                  </p>
                </div>
              </div>

              <span className="rounded-full bg-[#edf5e9] px-3 py-1.5 text-xs font-semibold text-[#39734b]">
                STEP 02
              </span>
            </div>

            <div className="space-y-3">
              {paymentOptions.map((option) => {
                const Icon = option.icon;
                const selected = paymentMethod === option.value;

                return (
                  <button
                    type="button"
                    key={option.value}
                    onClick={() => setPaymentMethod(option.value)}
                    className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition ${
                      selected
                        ? 'border-[#4e8955] bg-[#f3f8ef]'
                        : 'border-[#e9eee5] hover:border-[#b5c9ad]'
                    }`}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf5e9] text-[#39734b]">
                      <Icon size={22} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#294333]">
                        {option.label}
                      </p>
                      <p className="mt-1 text-xs text-[#829084]">
                        {option.description}
                      </p>
                    </div>

                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? 'border-[#4e8955] bg-[#4e8955] text-white'
                          : 'border-[#cbd5c7]'
                      }`}
                    >
                      {selected && <Check size={12} />}
                    </div>
                  </button>
                );
              })}
            </div>

            {paymentMethod !== 'COD' && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-800">
                <strong>Demo payment mode:</strong> This is a sample payment
                simulation. No actual bKash, Nagad, bank or card transaction
                will take place.
              </div>
            )}
          </section>
        </div>

        <aside className="h-fit lg:sticky lg:top-8">
          <section className="overflow-hidden rounded-3xl border border-[#e5ebdf] bg-white shadow-[0_12px_45px_rgba(25,59,43,0.06)]">
            <div className="bg-[#193f2d] px-6 py-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#acd09c]">
                    Your selection
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold">Order summary</h2>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
                  <ShoppingBag size={23} />
                </div>
              </div>
              <p className="mt-3 text-sm text-white/55">
                {cartItems.length} different products
              </p>
            </div>

            <div className="space-y-5 p-6">
              {pageLoading ? (
                <div className="flex justify-center py-6">
                  <GlobalLoader
                    variant="inline"
                    message="Loading your cart..."
                  />
                </div>
              ) : cartError ? (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {cartError}
                </p>
              ) : cartItems.length === 0 ? (
                <p className="py-5 text-center text-sm text-[#829084]">
                  Your cart is empty.
                </p>
              ) : (
                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="relative h-[72px] w-[72px] shrink-0 overflow-hidden rounded-2xl bg-[#f2f5ee]">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.product_name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#91a08f]">
                            <Package size={24} />
                          </div>
                        )}
                        <span className="absolute -right-0.5 -top-0.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#285d3d] px-1.5 text-[10px] font-bold text-white">
                          {item.quantity}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1 py-1">
                        <p className="line-clamp-2 text-sm font-semibold text-[#294333]">
                          {item.product_name}
                        </p>
                        <p className="mt-1 text-xs text-[#94a095]">
                          {item.brand || 'FreshMart'}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-semibold">
                          <span>
                            ৳
                            {Number(
                              item.line_total ??
                                Number(item.price) * item.quantity,
                            ).toLocaleString('en-BD')}
                          </span>
                          {Number(item.discount_percentage ?? 0) > 0 &&
                            Number(item.original_line_total ?? 0) >
                              Number(item.line_total ?? 0) && (
                              <>
                                <span className="text-xs font-normal text-[#94a095] line-through">
                                  ৳
                                  {Number(
                                    item.original_line_total,
                                  ).toLocaleString('en-BD')}
                                </span>
                                <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                                  {formatDiscountPercent(
                                    item.discount_percentage,
                                  )}
                                  % OFF
                                </span>
                              </>
                            )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-dashed border-[#e3eae0] pt-5">
                <label className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#536456]">
                  <Tag size={14} className="text-[#245b3c]" />
                  Promo code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCodeInput}
                    onChange={(e) => {
                      setPromoCodeInput(e.target.value);
                      if (promoError) setPromoError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void applyPromoCode(promoCodeInput);
                      }
                    }}
                    placeholder="Enter code (e.g. ASHIK)"
                    className="min-w-0 flex-1 rounded-xl border border-[#e4eae0] bg-[#fafcf8] px-3 py-2.5 text-sm uppercase text-[#193b2b] outline-none placeholder:normal-case placeholder:text-[#b1bbb0] focus:border-[#6a9b65]"
                  />
                  <button
                    type="button"
                    onClick={() => void applyPromoCode(promoCodeInput)}
                    disabled={promoLoading || cartItems.length === 0}
                    className="inline-flex cursor-pointer items-center justify-center rounded-xl bg-[#f0f6ec] px-4 text-sm font-semibold text-[#245b3c] transition hover:bg-[#e1eed9] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {promoLoading ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      'Apply'
                    )}
                  </button>
                </div>

                {appliedPromo && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <CheckCircle2 size={13} className="shrink-0" />
                      {appliedPromo.code} (
                      {formatDiscountPercent(appliedPromo.discount_percentage)}%
                      off) applied
                    </span>
                    <button
                      type="button"
                      onClick={removePromoCode}
                      aria-label={`Remove promo code ${appliedPromo.code}`}
                      className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-bold text-rose-600 transition hover:bg-rose-50"
                    >
                      <X size={12} />
                      Remove
                    </button>
                  </div>
                )}

                {promoError && (
                  <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                    {promoError}
                  </p>
                )}
              </div>

              <div className="space-y-3 border-t border-dashed border-[#e3eae0] pt-5">
                <div className="flex justify-between text-sm text-[#829084]">
                  <span>Subtotal</span>
                  <span className="font-medium text-[#294333]">
                    ৳{originalSubtotal.toLocaleString('en-BD')}
                  </span>
                </div>
                {productDiscountAmount > 0 && (
                  <div className="flex justify-between text-sm text-[#245b3c]">
                    <span>Product discounts</span>
                    <span className="font-medium">
                      -৳{productDiscountAmount.toLocaleString('en-BD')}
                    </span>
                  </div>
                )}
                {appliedPromo && (
                  <div className="flex justify-between text-sm text-[#245b3c]">
                    <span>
                      Promo ({appliedPromo.code} ·{' '}
                      {formatDiscountPercent(appliedPromo.discount_percentage)}%)
                    </span>
                    <span className="font-medium">
                      -৳{promoDiscountAmount.toLocaleString('en-BD')}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm text-[#829084]">
                  <span>Delivery fee</span>
                  <span className="font-medium text-[#294333]">
                    ৳{deliveryCharge.toLocaleString('en-BD')}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl bg-[#f0f6ec] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#31583c]">
                    Total amount
                  </span>
                  <span className="text-2xl font-bold tracking-tight text-[#1e593b]">
                    ৳{total.toLocaleString('en-BD')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#849581]">
                  Including delivery charge
                </p>
              </div>

              {orderError && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {orderError}
                </p>
              )}

              <ProgressButton
                type="button"
                state={loading ? 'loading' : 'idle'}
                onClick={placeOrder}
                disabled={
                  !selectedAddress ||
                  loading ||
                  pageLoading ||
                  cartItems.length === 0
                }
                loadingLabel="Processing order..."
                idleContent={
                  <>
                    <span>Place order</span>
                    <PriceFlip
                      value={total}
                      className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold"
                    />
                    <ArrowRight size={18} />
                  </>
                }
                className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-[#245b3c] px-5 py-4 text-sm font-semibold text-white shadow-[0_7px_20px_rgba(36,91,60,0.18)] transition hover:bg-[#19472e] disabled:cursor-not-allowed disabled:opacity-45"
              />

              {!selectedAddress && (
                <p className="text-center text-xs text-[#a0a99e]">
                  Select or save a delivery address to continue.
                </p>
              )}

              {cartItems.length === 0 && !pageLoading && (
                <p className="text-center text-xs text-[#a0a99e]">
                  Add products to your cart before checkout.
                </p>
              )}
            </div>
          </section>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-[#91a08f]">
            <Package size={15} />
            Carefully packed. Delivered fresh.
          </div>
        </aside>
      </div>
    </main>
  );
}

function FormField({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold text-[#536456]">
        {label}
      </label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#e4eae0] bg-[#fafcf8] px-4 py-3.5 text-sm text-[#193b2b] outline-none transition placeholder:text-[#b1bbb0] focus:border-[#6a9b65] focus:ring-4 focus:ring-[#6a9b65]/10"
      />
    </div>
  );
}
