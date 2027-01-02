export type StoreCategory = {
  id: string;
  name: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type StoreProduct = {
  id: string;
  name: string;
  category_id: string;
  category?: StoreCategory | null;
  brand?: string | null;
  description?: string | null;
  image_url?: string | null;
  price: number;
  discount_percentage?: number;
  stock: number;
  unit: string;
  created_at?: string;
  updated_at?: string;
};

export type StoreOrderItem = {
  product_id: string;
  name: string;
  brand?: string;
  image_url?: string;
  price: number;
  original_price?: number;
  discount_percentage?: number;
  discount_amount?: number;
  quantity: number;
  unit: string;
};

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed';

export type StoreOrder = {
  id: string;
  order_number: string;
  user_email: string;
  items: StoreOrderItem[];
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
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  customer_note?: string | null;
  created_at?: string;
  updated_at?: string;
};

export const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export const PAYMENT_STATUS_OPTIONS: PaymentStatus[] = [
  'pending',
  'paid',
  'failed',
];
