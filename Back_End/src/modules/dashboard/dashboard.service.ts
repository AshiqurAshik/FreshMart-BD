import {
  Injectable,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { User } from "../user/entities/user.entity";
import { Order } from "../orders/entities/orders.entity";

export type AnalyticsPeriod = "7days" | "30days" | "6months" | "12months";

const VALID_PERIODS: AnalyticsPeriod[] = [
  "7days",
  "30days",
  "6months",
  "12months",
];

const DHAKA_TIMEZONE = "Asia/Dhaka";
const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

type TimeBucket = {
  key: string;
  label: string;
  fullLabel: string;
};

type WindowSpec = {
  buckets: TimeBucket[];
  startUtc: Date;
  endUtc: Date;
  isMonthly: boolean;
};

function getDhakaTodayParts(now: Date): {
  year: number;
  month: number;
  day: number;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: DHAKA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);

  return { year, month, day };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function buildDailyWindow(days: number, now: Date): WindowSpec {
  const { year, month, day } = getDhakaTodayParts(now);
  const buckets: TimeBucket[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const utcDate = new Date(Date.UTC(year, month - 1, day - offset));
    const key = `${utcDate.getUTCFullYear()}-${pad2(
      utcDate.getUTCMonth() + 1,
    )}-${pad2(utcDate.getUTCDate())}`;

    const label = utcDate.toLocaleDateString("en-GB", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
    });

    const fullLabel = utcDate.toLocaleDateString("en-GB", {
      timeZone: "UTC",
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    buckets.push({ key, label, fullLabel });
  }

  const startUtc = new Date(
    Date.UTC(year, month - 1, day - (days - 1)) - DHAKA_OFFSET_MS,
  );
  const endUtc = new Date(
    Date.UTC(year, month - 1, day + 1) - DHAKA_OFFSET_MS,
  );

  return { buckets, startUtc, endUtc, isMonthly: false };
}

function buildMonthlyWindow(months: number, now: Date): WindowSpec {
  const { year, month } = getDhakaTodayParts(now);
  const buckets: TimeBucket[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const utcDate = new Date(Date.UTC(year, month - 1 - offset, 1));
    const key = `${utcDate.getUTCFullYear()}-${pad2(
      utcDate.getUTCMonth() + 1,
    )}`;

    const label = utcDate.toLocaleDateString("en-GB", {
      timeZone: "UTC",
      month: "short",
    });

    const fullLabel = utcDate.toLocaleDateString("en-GB", {
      timeZone: "UTC",
      month: "short",
      year: "numeric",
    });

    buckets.push({ key, label, fullLabel });
  }

  const startUtc = new Date(
    Date.UTC(year, month - 1 - (months - 1), 1) - DHAKA_OFFSET_MS,
  );
  const endUtc = new Date(Date.UTC(year, month, 1) - DHAKA_OFFSET_MS);

  return { buckets, startUtc, endUtc, isMonthly: true };
}

function buildPeriodWindow(period: AnalyticsPeriod, now: Date): WindowSpec {
  switch (period) {
    case "7days":
      return buildDailyWindow(7, now);
    case "30days":
      return buildDailyWindow(30, now);
    case "6months":
      return buildMonthlyWindow(6, now);
    case "12months":
      return buildMonthlyWindow(12, now);
  }
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
  ) {}

  async getDashboardAnalytics(rawPeriod?: string) {
    const period: AnalyticsPeriod =
      rawPeriod && rawPeriod.trim() !== ""
        ? (rawPeriod.trim() as AnalyticsPeriod)
        : "7days";

    if (!VALID_PERIODS.includes(period)) {
      throw new BadRequestException(
        "Invalid period. Allowed values: 7days, 30days, 6months, 12months",
      );
    }

    const now = new Date();
    const registrationWindow = buildMonthlyWindow(6, now);
    const salesWindow = buildPeriodWindow(period, now);

    const salesBucketFormat = salesWindow.isMonthly ? "YYYY-MM" : "YYYY-MM-DD";
    const regStartIso = registrationWindow.startUtc.toISOString();
    const regEndIso = registrationWindow.endUtc.toISOString();
    const salesStartIso = salesWindow.startUtc.toISOString();
    const salesEndIso = salesWindow.endUtc.toISOString();

    const [
      userTotalsRows,
      userRegRows,
      salesTotalsRows,
      salesTrendRows,
      orderStatusRows,
      paymentStatusRows,
      topProductRows,
    ] = await Promise.all([
      // 1. All-time user role & status counts (no PII returned)
      this.userRepository.query(`
        SELECT
          COUNT(*)::int AS total_users,
          COUNT(*) FILTER (WHERE role = 'customer')::int AS total_customers,
          COUNT(*) FILTER (WHERE role = 'admin')::int AS total_admins,
          COUNT(*) FILTER (WHERE role = 'super_admin')::int AS total_super_admins,
          COUNT(*) FILTER (WHERE account_status = 'active')::int AS active_users,
          COUNT(*) FILTER (WHERE account_status = 'inactive')::int AS inactive_users,
          COUNT(*) FILTER (WHERE account_status = 'banned')::int AS banned_users
        FROM users
      `),

      // 2. Last 6 months user registrations in Asia/Dhaka
      this.userRepository.query(
        `
        SELECT
          to_char(created_at AT TIME ZONE 'Asia/Dhaka', 'YYYY-MM') AS bucket_key,
          COUNT(*)::int AS count
        FROM users
        WHERE created_at >= $1::timestamptz
          AND created_at < $2::timestamptz
        GROUP BY bucket_key
        ORDER BY bucket_key ASC
        `,
        [regStartIso, regEndIso],
      ),

      // 3. Sales & order summary for selected period
      this.orderRepository.query(
        `
        SELECT
          COUNT(*)::int AS total_orders,
          COUNT(*) FILTER (WHERE order_status = 'delivered')::int AS completed_orders,
          COUNT(*) FILTER (WHERE payment_status = 'paid' AND order_status = 'delivered')::int AS paid_delivered_orders,
          COALESCE(SUM(total_amount) FILTER (WHERE payment_status = 'paid' AND order_status = 'delivered'), 0)::numeric AS total_sales
        FROM orders
        WHERE (created_at AT TIME ZONE 'UTC') >= $1::timestamptz
          AND (created_at AT TIME ZONE 'UTC') < $2::timestamptz
        `,
        [salesStartIso, salesEndIso],
      ),

      // 4. Paid & delivered sales trend grouped in Asia/Dhaka
      this.orderRepository.query(
        `
        SELECT
          to_char((created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Dhaka', $3) AS bucket_key,
          COALESCE(SUM(total_amount), 0)::numeric AS total_sales
        FROM orders
        WHERE payment_status = 'paid'
          AND order_status = 'delivered'
          AND (created_at AT TIME ZONE 'UTC') >= $1::timestamptz
          AND (created_at AT TIME ZONE 'UTC') < $2::timestamptz
        GROUP BY bucket_key
        ORDER BY bucket_key ASC
        `,
        [salesStartIso, salesEndIso, salesBucketFormat],
      ),

      // 5. Order status distribution for selected period
      this.orderRepository.query(
        `
        SELECT
          order_status,
          COUNT(*)::int AS count
        FROM orders
        WHERE (created_at AT TIME ZONE 'UTC') >= $1::timestamptz
          AND (created_at AT TIME ZONE 'UTC') < $2::timestamptz
        GROUP BY order_status
        `,
        [salesStartIso, salesEndIso],
      ),

      // 6. Payment status distribution for selected period
      this.orderRepository.query(
        `
        SELECT
          payment_status,
          COUNT(*)::int AS count
        FROM orders
        WHERE (created_at AT TIME ZONE 'UTC') >= $1::timestamptz
          AND (created_at AT TIME ZONE 'UTC') < $2::timestamptz
        GROUP BY payment_status
        `,
        [salesStartIso, salesEndIso],
      ),

      // 7. Top 5 selling products from paid & delivered orders using order snapshot prices
      this.orderRepository.query(
        `
        SELECT
          item->>'product_id' AS id,
          MAX(COALESCE(item->>'name', 'Unnamed Product')) AS name,
          MAX(COALESCE(item->>'unit', '')) AS unit,
          COALESCE(SUM((item->>'quantity')::numeric), 0) AS quantity,
          COALESCE(SUM((item->>'price')::numeric * (item->>'quantity')::numeric), 0) AS sales
        FROM orders o
        CROSS JOIN LATERAL jsonb_array_elements(
          CASE
            WHEN jsonb_typeof(o.items) = 'array' THEN o.items
            ELSE '[]'::jsonb
          END
        ) AS item
        WHERE o.payment_status = 'paid'
          AND o.order_status = 'delivered'
          AND (o.created_at AT TIME ZONE 'UTC') >= $1::timestamptz
          AND (o.created_at AT TIME ZONE 'UTC') < $2::timestamptz
          AND item->>'product_id' IS NOT NULL
          AND (item->>'quantity') ~ '^-?[0-9]+(\\.[0-9]+)?$'
          AND (item->>'price') ~ '^-?[0-9]+(\\.[0-9]+)?$'
        GROUP BY item->>'product_id'
        ORDER BY sales DESC
        LIMIT 5
        `,
        [salesStartIso, salesEndIso],
      ),
    ]);

    const userTotals = userTotalsRows[0] ?? {};
    const salesTotals = salesTotalsRows[0] ?? {};

    const regMap = new Map<string, number>();
    for (const row of userRegRows as Array<{ bucket_key: string; count: string | number }>) {
      regMap.set(row.bucket_key, Number(row.count) || 0);
    }

    const salesMap = new Map<string, number>();
    for (const row of salesTrendRows as Array<{ bucket_key: string; total_sales: string | number }>) {
      salesMap.set(row.bucket_key, Number(row.total_sales) || 0);
    }

    const orderStatusCounts = {
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };

    for (const row of orderStatusRows as Array<{ order_status: string; count: string | number }>) {
      const key = row.order_status as keyof typeof orderStatusCounts;
      if (key in orderStatusCounts) {
        orderStatusCounts[key] = Number(row.count) || 0;
      }
    }

    const paymentStatusCounts = {
      paid: 0,
      pending: 0,
      failed: 0,
    };

    for (const row of paymentStatusRows as Array<{ payment_status: string; count: string | number }>) {
      const key = row.payment_status as keyof typeof paymentStatusCounts;
      if (key in paymentStatusCounts) {
        paymentStatusCounts[key] = Number(row.count) || 0;
      }
    }

    const totalSales = Number(salesTotals.total_sales) || 0;
    const totalOrders = Number(salesTotals.total_orders) || 0;
    const completedOrders = Number(salesTotals.completed_orders) || 0;
    const paidDeliveredOrders = Number(salesTotals.paid_delivered_orders) || 0;
    const averageOrderValue =
      paidDeliveredOrders > 0 ? Number((totalSales / paidDeliveredOrders).toFixed(2)) : 0;

    return {
      period,
      generated_at: now.toISOString(),
      user_registration_range: {
        start_label: registrationWindow.buckets[0]?.fullLabel ?? "",
        end_label:
          registrationWindow.buckets[registrationWindow.buckets.length - 1]
            ?.fullLabel ?? "",
      },
      dashboard_stats: {
        totalUsers: Number(userTotals.total_users) || 0,
        totalCustomers: Number(userTotals.total_customers) || 0,
        totalAdmins: Number(userTotals.total_admins) || 0,
        totalSuperAdmins: Number(userTotals.total_super_admins) || 0,
      },
      account_status: {
        active: Number(userTotals.active_users) || 0,
        inactive: Number(userTotals.inactive_users) || 0,
        banned: Number(userTotals.banned_users) || 0,
      },
      user_registrations: registrationWindow.buckets.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        fullLabel: bucket.fullLabel,
        value: regMap.get(bucket.key) ?? 0,
      })),
      sales_stats: {
        totalSales: Number(totalSales.toFixed(2)),
        totalOrders,
        completedOrders,
        paidDeliveredOrders,
        averageOrderValue,
      },
      sales_overview: salesWindow.buckets.map((bucket) => ({
        key: bucket.key,
        label: bucket.label,
        fullLabel: bucket.fullLabel,
        value: Number((salesMap.get(bucket.key) ?? 0).toFixed(2)),
      })),
      order_status: orderStatusCounts,
      payment_status: paymentStatusCounts,
      top_products: (
        topProductRows as Array<{
          id: string;
          name: string;
          unit: string;
          quantity: string | number;
          sales: string | number;
        }>
      ).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        unit: String(row.unit),
        quantity: Number(row.quantity) || 0,
        sales: Number((Number(row.sales) || 0).toFixed(2)),
      })),
    };
  }
}
