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
    <main className="min-h-screen bg-[#f5fbfc]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Page Heading */}
        <div className="mb-8">
          <div className="mb-3 flex items-center gap-2 text-sm text-[#8ca5b8]">
            <Link href="/" className="transition hover:text-[#0b6fd0]">
              Home
            </Link>
            <span>/</span>
            <span className="font-medium text-[#0b6fd0]">Shopping Cart</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#041d4d]">
                Shopping Cart
              </h1>
              <p className="mt-2 text-sm text-[#8ca5b8]">
                Review your items and get ready for checkout.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#d4ecfa] bg-white px-4 py-3">
              <ShoppingCart size={19} className="text-[#0b6fd0]" />
              <span className="text-sm font-semibold text-[#041d4d]">
                {totalItems} Items
              </span>
            </div>
          </div>
        </div>

        {items.length > 0 ? (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">
            {/* Cart Items - Single Box */}
            <section className="overflow-hidden rounded-2xl border border-[#d4ecfa] bg-white lg:col-span-2">
              {/* Cart Header */}
              <div className="flex items-center justify-between border-b border-[#edf7fd] px-6 py-5">
                <h2 className="font-bold text-[#041d4d]">Cart Items</h2>

                <span className="text-sm text-[#8ca5b8]">
                  {items.length} Products
                </span>
              </div>

              {/* Product List */}
              <div className="divide-y divide-[#edf7fd] px-6">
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
                        className="h-20 w-20 shrink-0 rounded-xl bg-[#edf7fd] object-cover"
                      />

                      <div className="min-w-0">
                        <p className="mb-1 text-xs text-[#8ca5b8]">
                          {item.category}
                        </p>

                        <h3 className="font-semibold text-[#041d4d]">
                          {item.name}
                        </h3>

                        <p className="mt-1 text-sm font-semibold text-[#0b6fd0]">
                          ৳{item.price}
                          <span className="font-normal text-[#8ca5b8]">
                            {' '}
                            / unit
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Quantity and Price */}
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      {/* Quantity Controls */}
                      <div className="flex items-center gap-3 rounded-lg border border-[#d4ecfa] px-3 py-2">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          aria-label="Decrease quantity"
                          className="text-[#062867] transition hover:text-[#0b6fd0]"
                        >
                          <Minus size={15} />
                        </button>

                        <span className="min-w-5 text-center text-sm font-semibold text-[#041d4d]">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          aria-label="Increase quantity"
                          className="text-[#062867] transition hover:text-[#0b6fd0]"
                        >
                          <Plus size={15} />
                        </button>
                      </div>

                      {/* Item Total */}
                      <span className="w-20 text-right font-bold text-[#041d4d]">
                        ৳{item.price * item.quantity}
                      </span>

                      {/* Remove */}
                      <button
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-lg p-2 text-[#8ca5b8] transition hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Cart Footer */}
              <div className="border-t border-[#edf7fd] px-6 py-5">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#0b6fd0] transition hover:text-[#1a86eb]"
                >
                  <ArrowLeft size={17} />
                  Continue Shopping
                </Link>
              </div>
            </section>

            {/* Order Summary */}
            <aside className="rounded-2xl border border-[#d4ecfa] bg-white p-6">
              <h2 className="mb-6 text-lg font-bold text-[#041d4d]">
                Order Summary
              </h2>

              {/* Subtotal */}
              <div className="flex justify-between border-b border-[#edf7fd] pb-5 text-sm">
                <span className="text-[#8ca5b8]">
                  Subtotal ({totalItems} items)
                </span>

                <span className="font-semibold text-[#041d4d]">
                  ৳{subtotal}
                </span>
              </div>

              {/* Delivery Location */}
              <div className="border-b border-[#edf7fd] py-5">
                <h3 className="mb-3 text-sm font-semibold text-[#041d4d]">
                  Delivery Location
                </h3>

                <div className="space-y-3">
                  {/* Inside Dhaka */}
                  <label
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
                      deliveryLocation === 'inside'
                        ? 'border-[#0b6fd0] bg-[#edf7fd]'
                        : 'border-[#d4ecfa] hover:border-[#0b6fd0]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="deliveryLocation"
                        value="inside"
                        checked={deliveryLocation === 'inside'}
                        onChange={() => setDeliveryLocation('inside')}
                        className="h-4 w-4 accent-[#0b6fd0]"
                      />

                      <div>
                        <p className="text-sm font-semibold text-[#041d4d]">
                          Inside Dhaka
                        </p>

                        <p className="mt-1 text-xs text-[#8ca5b8]">
                          Within Dhaka city
                        </p>
                      </div>
                    </div>

                    <span className="text-sm font-bold text-[#0b6fd0]">
                      ৳60
                    </span>
                  </label>

                  {/* Outside Dhaka */}
                  <label
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
                      deliveryLocation === 'outside'
                        ? 'border-[#0b6fd0] bg-[#edf7fd]'
                        : 'border-[#d4ecfa] hover:border-[#0b6fd0]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="deliveryLocation"
                        value="outside"
                        checked={deliveryLocation === 'outside'}
                        onChange={() => setDeliveryLocation('outside')}
                        className="h-4 w-4 accent-[#0b6fd0]"
                      />

                      <div>
                        <p className="text-sm font-semibold text-[#041d4d]">
                          Outside Dhaka
                        </p>

                        <p className="mt-1 text-xs text-[#8ca5b8]">
                          Outside Dhaka city
                        </p>
                      </div>
                    </div>

                    <span className="text-sm font-bold text-[#0b6fd0]">
                      ৳100
                    </span>
                  </label>
                </div>
              </div>

              {/* Delivery Fee */}
              <div className="flex justify-between border-b border-[#edf7fd] py-5 text-sm">
                <span className="text-[#8ca5b8]">Delivery Fee</span>

                <span className="font-semibold text-[#041d4d]">
                  ৳{deliveryFee}
                </span>
              </div>

              {/* Promo Code */}
              <div className="border-b border-[#edf7fd] py-5">
                <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#041d4d]">
                  <Tag size={16} className="text-[#0b6fd0]" />
                  Promo Code
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Enter code"
                    className="min-w-0 flex-1 rounded-xl border border-[#d4ecfa] bg-[#f5fbfc] px-3 py-3 text-sm text-[#041d4d] outline-none placeholder:text-[#8ca5b8] focus:border-[#0b6fd0]"
                  />

                  <button
                    type="button"
                    className="rounded-xl bg-[#edf7fd] px-4 text-sm font-semibold text-[#0b6fd0] transition hover:bg-[#d4ecfa]"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Total */}
              <div className="pt-5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#041d4d]">Total Amount</span>

                  <span className="text-2xl font-bold text-[#0b6fd0]">
                    ৳{total}
                  </span>
                </div>

                <button
                  type="button"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b6fd0] py-4 font-semibold text-white transition hover:bg-[#1a86eb]"
                >
                  Proceed to Checkout
                  <ArrowRight size={18} />
                </button>

                <p className="mt-4 text-center text-xs leading-5 text-[#8ca5b8]">
                  Delivery charges are calculated based on your selected
                  location.
                </p>
              </div>
            </aside>
          </div>
        ) : (
          /* Empty Cart */
          <div className="rounded-2xl border border-[#d4ecfa] bg-white px-6 py-20 text-center">
            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[#edf7fd]">
              <ShoppingBag size={36} className="text-[#0b6fd0]" />
            </div>

            <h2 className="text-2xl font-bold text-[#041d4d]">
              Your cart is empty
            </h2>

            <p className="mx-auto mt-3 max-w-sm text-sm text-[#8ca5b8]">
              Looks like you haven't added anything to your cart yet. Explore
              our fresh products and find something you love.
            </p>

            <Link
              href="/"
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#0b6fd0] px-6 py-3 font-semibold text-white transition hover:bg-[#1a86eb]"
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
