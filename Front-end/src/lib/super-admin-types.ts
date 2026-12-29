export type UserRole =
  | 'customer'
  | 'admin'
  | 'super_admin';

export type AccountStatus =
  | 'active'
  | 'inactive'
  | 'banned';

export const BAN_REASONS = [
  'Fraudulent Activity',
  'Fake Account',
  'Abusive Behaviour',
  'Suspicious Activity',
  'Repeated Order Cancellation',
  'Violation of Terms and Conditions',
  'Other',
] as const;

export type BanReason = (typeof BAN_REASONS)[number];

export type BanStatusPayload = {
  ban_reason?: BanReason;
  ban_details?: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  account_status: AccountStatus;
  is_vip?: boolean;
  created_at: string;
  updated_at: string;
  ban_reason?: string | null;
  ban_details?: string | null;
  banned_by?: string | null;
  banned_by_name?: string | null;
  banned_at?: string | null;
};

export type VipCustomer = User & {
  is_vip: boolean;
  total_orders: number;
  total_spent: number;
};

export type VipCustomerStats = {
  totalCustomers: number;
  vipCustomers: number;
  regularCustomers: number;
};

export type DashboardStats = {
  totalUsers: number;
  totalCustomers: number;
  totalAdmins: number;
  totalSuperAdmins: number;
};

export type AccountStats = {
  active: number;
  inactive: number;
  banned: number;
};

export type OrderStats = {
  pending: number;
  processing: number;
  delivered: number;
  cancelled: number;
};