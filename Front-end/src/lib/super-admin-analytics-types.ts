import type { DashboardStats } from '@/lib/super-admin-types';

export type AnalyticsPeriod =
  | '7days'
  | '30days'
  | '6months'
  | '12months';

export type ChartPoint = {
  key?: string;
  label: string;
  fullLabel?: string;
  value: number;
};

export type DistributionItem = {
  label: string;
  value: number;
  color: string;
};

export type TopProduct = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  sales: number;
};

export type SalesStats = {
  totalSales: number;
  totalOrders: number;
  completedOrders: number;
  paidDeliveredOrders?: number;
  averageOrderValue: number;
};

export type AnalyticsData = {
  stats: SalesStats;
  salesOverview: ChartPoint[];
  orderStatus: DistributionItem[];
  paymentStatus: DistributionItem[];
  topProducts: TopProduct[];
};

export type SuperAdminDashboardPayload = {
  period: AnalyticsPeriod;
  generated_at: string;
  user_registration_range: {
    start_label: string;
    end_label: string;
  };
  dashboard_stats: DashboardStats;
  account_status: {
    active: number;
    inactive: number;
    banned: number;
  };
  user_registrations: ChartPoint[];
  sales_stats: SalesStats;
  sales_overview: ChartPoint[];
  order_status: {
    pending: number;
    confirmed: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
  };
  payment_status: {
    paid: number;
    pending: number;
    failed: number;
  };
  top_products: TopProduct[];
};
