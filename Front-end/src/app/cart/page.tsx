'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Tag,
} from 'lucide-react';

type CartItem = {
  id: number;
  name: string;
  category: string;
  price: number;
  quantity: number;
  image: string;
};

const initialItems: CartItem[] = [
  {
    id: 1,
    name: 'Fresh Red Apples',
    category: 'Fresh Fruits',
    price: 250,
    quantity: 2,
    image: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=300',
  },
  {
    id: 2,
    name: 'Fresh Whole Milk',
    category: 'Dairy Products',
    price: 90,
    quantity: 1,
    image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=300',
  },
  {
    id: 3,
    name: 'Fresh Broccoli',
    category: 'Vegetables',
    price: 120,
    quantity: 2,
    image: 'https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=300',
  },
];

export default function Page() {
  const [items, setItems] = useState<CartItem[]>(initialItems);
  const [promoCode, setPromoCode] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState<
    'inside' | 'outside'
  >('inside');

  const subtotal = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  const deliveryFee =
    items.length > 0 ? (deliveryLocation === 'inside' ? 60 : 100) : 0;

  const total = subtotal + deliveryFee;

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const updateQuantity = (id: number, amount: number) => {
    setItems((current) =>
      current
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + amount } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeItem = (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  return (
    <main className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Page Heading */}
        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-sm text-text-secondary">
            <Link href="/" className="transition hover:text-brand-teal">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-brand-teal">Shopping Cart</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-text-heading">
                Shopping Cart
              </h1>
              <p className="mt-2 text-sm text-text-secondary">
                Review your items and get ready for checkout.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-card-surface px-4 py-3">
              <ShoppingCart size={19} className="text-brand-teal" />
              <span className="text-sm font-semibold text-text-heading">
                {totalItems} Items
              </span>
            </div>
          </div>
        </div>

        {items.length > 0 ? (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
            {/* Cart Items - Single Box */}
            <section className="overflow-hidden rounded-2xl border border-border-subtle bg-card-surface lg:col-span-2">
              {/* Cart Header */}
              <div className="flex items-center justify-between border-b border-border-subtle px-6 py-5">
                <h2 className="font-bold text-text-heading">Cart Items</h2>

                <span className="text-sm text-text-secondary">
                  {items.length} Products
                </span>
              </div>

              {/* Product List */}
              <div className="divide-y divide-border-subtle px-6">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center"
                  >
                    {/* Product Information */}
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-20 w-20 shrink-0 rounded-xl bg-page-bg object-cover"
                      />

                      <div className="min-w-0">
                        <p className="mb-1 text-xs text-text-secondary">
                          {item.category}
                        </p>

                        <h3 className="font-semibold text-text-heading">
                          {item.name}
                        </h3>

                        <p className="mt-1 text-sm font-semibold text-brand-teal">
                          ৳{item.price}
                          <span className="font-normal text-text-secondary">
                            {' '}
                            / unit
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Quantity and Price */}
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      {/* Quantity Controls */}
                      <div className="flex items-center gap-3 rounded-lg border border-border-subtle px-3 py-2">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label="Decrease quantity"
                          className="text-text-heading transition hover:text-brand-teal"
                        >
                          <Minus size={15} />
                        </button>

                        <span className="min-w-5 text-center text-sm font-semibold text-text-heading">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          aria-label="Increase quantity"
                          className="text-text-heading transition hover:text-brand-teal"
                        >
                          <Plus size={15} />
                        </button>
                      </div>

                      {/* Item Total */}
                      <span className="w-20 text-right font-bold text-text-heading">
                        ৳{item.price * item.quantity}
                      </span>

                      {/* Remove */}
                      <button
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-lg p-2 text-text-secondary transition hover:bg-error-soft hover:text-error"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cart Footer */}
              <div className="border-t border-border-subtle px-6 py-5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-brand-teal transition hover:text-brand-teal-hover"
                >
                  <ArrowLeft size={17} />
                  Continue Shopping
                </Link>
              </div>
            </section>

            {/* Order Summary */}
            <aside className="rounded-2xl border border-border-subtle bg-card-surface p-6">
              <h2 className="mb-6 text-lg font-bold text-text-heading">
                Order Summary
              </h2>

              {/* Subtotal */}
              <div className="flex justify-between border-b border-border-subtle pb-5 text-sm">
                <span className="text-text-secondary">
                  Subtotal ({totalItems} items)
                </span>

                <span className="font-semibold text-text-heading">
                  ৳{subtotal}
                </span>
              </div>

              {/* Delivery Location */}
              <div className="border-b border-border-subtle py-5">
                <h3 className="mb-3 text-sm font-semibold text-text-heading">
                  Delivery Location
                </h3>

                <div className="space-y-3">
                  {/* Inside Dhaka */}
                  <label
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
                      deliveryLocation === 'inside'
                        ? 'border-brand-teal bg-soft-aqua/50'
                        : 'border-border-subtle hover:border-brand-teal'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="deliveryLocation"
                        value="inside"
                        checked={deliveryLocation === 'inside'}
                        onChange={() => setDeliveryLocation('inside')}
                        className="h-4 w-4 accent-brand-teal"
                      />

                      <div>
                        <p className="text-sm font-semibold text-text-heading">
                          Inside Dhaka
                        </p>

                        <p className="mt-1 text-xs text-text-secondary">
                          Within Dhaka city
                        </p>
                      </div>
                    </div>

                    <span className="text-sm font-bold text-brand-teal">
                      ৳60
                    </span>
                  </label>

                  {/* Outside Dhaka */}
                  <label
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
                      deliveryLocation === 'outside'
                        ? 'border-brand-teal bg-soft-aqua/50'
                        : 'border-border-subtle hover:border-brand-teal'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="deliveryLocation"
                        value="outside"
                        checked={deliveryLocation === 'outside'}
                        onChange={() => setDeliveryLocation('outside')}
                        className="h-4 w-4 accent-brand-teal"
                      />

                      <div>
                        <p className="text-sm font-semibold text-text-heading">
                          Outside Dhaka
                        </p>

                        <p className="mt-1 text-xs text-text-secondary">
                          Outside Dhaka city
                        </p>
                      </div>
                    </div>

                    <span className="text-sm font-bold text-brand-teal">
                      ৳100
                    </span>
                  </label>
                </div>
              </div>

              {/* Delivery Fee */}
              <div className="flex justify-between border-b border-border-subtle py-5 text-sm">
                <span className="text-text-secondary">Delivery Fee</span>

                <span className="font-semibold text-text-heading">
                  ৳{deliveryFee}
                </span>
              </div>

              {/* Promo Code */}
              <div className="border-b border-border-subtle py-5">
                <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-text-heading">
                  <Tag size={16} className="text-brand-teal" />
                  Promo Code
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Enter code"
                    className="min-w-0 flex-1 rounded-xl border border-border-subtle bg-page-bg px-3 py-3 text-sm text-text-body outline-none placeholder:text-text-secondary focus:border-brand-teal"
                  />

                  <button
                    type="button"
                    className="rounded-xl bg-soft-aqua px-4 text-sm font-semibold text-brand-teal transition hover:bg-soft-aqua/80"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Total */}
              <div className="pt-5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-text-heading">Total Amount</span>

                  <span className="text-2xl font-bold text-brand-teal">
                    ৳{total}
                  </span>
                </div>

                <button
                  type="button"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-teal py-4 font-semibold text-white transition hover:bg-brand-teal-hover"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </button>

                <p className="mt-4 text-center text-xs leading-5 text-text-secondary">
                  Delivery charges are calculated based on your selected
                  location.
                </p>
              </div>
            </aside>
          </div>
        ) : (
          /* Empty Cart */
          <div className="rounded-2xl border border-border-subtle bg-card-surface px-6 py-20 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-soft-aqua">
              <ShoppingBag size={36} className="text-brand-teal" />
            </div>

            <h2 className="text-2xl font-bold text-text-heading">
              Your cart is empty
            </h2>

            <p className="mx-auto mt-3 max-w-sm text-sm text-text-secondary">
              Looks like you haven't added anything to your cart yet. Explore
              our fresh products and find something you love.
            </p>

            <Link
              href="/"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand-teal px-6 py-3 font-semibold text-white transition hover:bg-brand-teal-hover"
            >
              Start Shopping
              <ArrowRight size={18} />
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
