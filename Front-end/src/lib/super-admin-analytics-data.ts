import type {
  AnalyticsData,
  AnalyticsPeriod,
  DistributionItem,
  SuperAdminDashboardPayload,
} from '@/lib/super-admin-analytics-types';

// Analytics Date Filter Options
export const analyticsPeriods: {
  label: string;
  value: AnalyticsPeriod;
}[] = [
  {
    label: 'Last 7 Days',
    value: '7days',
  },
  {
    label: 'Last 30 Days',
    value: '30days',
  },
  {
    label: 'Last 6 Months',
    value: '6months',
  },
  {
    label: 'Last 12 Months',
    value: '12months',
  },
];

// Map backend account status counts into doughnut chart items
export function mapAccountStatusChart(
  counts: SuperAdminDashboardPayload['account_status'],
): DistributionItem[] {
  return [
    {
      label: 'Active',
      value: Number(counts.active) || 0,
      color: 'var(--success)',
    },
    {
      label: 'Inactive',
      value: Number(counts.inactive) || 0,
      color: 'var(--warning)',
    },
    {
      label: 'Banned',
      value: Number(counts.banned) || 0,
      color: 'var(--error)',
    },
  ];
}

// Map backend analytics response into chart-friendly structures
export function mapAnalyticsData(
  payload: SuperAdminDashboardPayload,
): AnalyticsData {
  const orderStatus: DistributionItem[] = [
    {
      label: 'Delivered',
      value: Number(payload.order_status.delivered) || 0,
      color: 'var(--success)',
    },
    {
      label: 'Pending',
      value: Number(payload.order_status.pending) || 0,
      color: 'var(--warning)',
    },
    {
      label: 'Confirmed',
      value: Number(payload.order_status.confirmed) || 0,
      color: '#2563EB',
    },
    {
      label: 'Processing',
      value: Number(payload.order_status.processing) || 0,
      color: 'var(--brand-teal)',
    },
    {
      label: 'Shipped',
      value: Number(payload.order_status.shipped) || 0,
      color: '#7C3AED',
    },
    {
      label: 'Cancelled',
      value: Number(payload.order_status.cancelled) || 0,
      color: 'var(--error)',
    },
  ];

  const paymentStatus: DistributionItem[] = [
    {
      label: 'Paid',
      value: Number(payload.payment_status.paid) || 0,
      color: 'var(--success)',
    },
    {
      label: 'Pending',
      value: Number(payload.payment_status.pending) || 0,
      color: 'var(--warning)',
    },
    {
      label: 'Failed',
      value: Number(payload.payment_status.failed) || 0,
      color: 'var(--error)',
    },
  ];

  return {
    stats: {
      totalSales: Number(payload.sales_stats.totalSales) || 0,
      totalOrders: Number(payload.sales_stats.totalOrders) || 0,
      completedOrders: Number(payload.sales_stats.completedOrders) || 0,
      paidDeliveredOrders: Number(payload.sales_stats.paidDeliveredOrders) || 0,
      averageOrderValue: Number(payload.sales_stats.averageOrderValue) || 0,
    },
    salesOverview: payload.sales_overview.map((point) => ({
      ...point,
      value: Number(point.value) || 0,
    })),
    orderStatus,
    paymentStatus,
    topProducts: payload.top_products.map((product) => ({
      id: String(product.id),
      name: String(product.name),
      unit: String(product.unit),
      quantity: Number(product.quantity) || 0,
      sales: Number(product.sales) || 0,
    })),
  };
}

// Bangladesh Currency Format
export function formatCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return `৳${Number(safeAmount.toFixed(2)).toLocaleString('en-BD', {
    maximumFractionDigits: 2,
  })}`;
}

// Compact Currency Format for Graph Axes
export function formatCompactCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;

  if (safeAmount >= 1000000) {
    return `৳${Number((safeAmount / 1000000).toFixed(1))}M`;
  }

  if (safeAmount >= 1000) {
    return `৳${Number((safeAmount / 1000).toFixed(1))}K`;
  }

  return `৳${Math.round(safeAmount)}`;
}

// Format Last Updated Timestamp in Asia/Dhaka
export function formatLastUpdated(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
