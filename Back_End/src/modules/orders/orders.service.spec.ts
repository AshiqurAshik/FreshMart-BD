import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { DataSource, Repository } from "typeorm";
import { OrdersService } from "./orders.service";
import { Order } from "./entities/orders.entity";
import { OrderCancellationRequest } from "./entities/order-cancellation-request.entity";
import { Cart } from "../carts/entities/carts.entity";
import { Product } from "../products/entities/products.entity";
import { User } from "../user/entities/user.entity";

type StockUpdate = { id: string; qty: number };

function createMockSetup(
  initialOrders: Order[] = [],
  initialRequests: OrderCancellationRequest[] = [],
) {
  const orders = new Map(initialOrders.map((o) => [o.id, { ...o }]));
  const requests = new Map(initialRequests.map((r) => [r.id, { ...r }]));
  const stockUpdates: StockUpdate[] = [];

  const mockManager = {
    findOne: jest.fn(async (entity: any, options: any) => {
      if (entity === Order) {
        const order = orders.get(options?.where?.id);
        return order ? { ...order } : null;
      }
      if (entity === OrderCancellationRequest) {
        if (options?.where?.id) {
          const req = requests.get(options.where.id);
          return req ? { ...req } : null;
        }
        if (options?.where?.order_id) {
          const matches = Array.from(requests.values())
            .filter((r) => r.order_id === options.where.order_id)
            .sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime(),
            );
          return matches[0] ? { ...matches[0] } : null;
        }
      }
      return null;
    }),
    create: jest.fn((entity: any, data: any) => {
      if (entity === OrderCancellationRequest) {
        const now = new Date();
        return {
          id: `req-${requests.size + 1}`,
          created_at: now,
          updated_at: now,
          ...data,
        };
      }
      return data;
    }),
    save: jest.fn(async (record: any) => {
      if ("previous_order_status" in record && "reason" in record) {
        requests.set(record.id, { ...record });
        return { ...record };
      }
      if ("order_number" in record) {
        orders.set(record.id, { ...record });
        return { ...record };
      }
      return record;
    }),
    createQueryBuilder: jest.fn(() => {
      let targetId = "";
      let qty = 0;
      const qb = {
        update: () => qb,
        set: () => qb,
        where: (_clause: string, params: { id: string }) => {
          targetId = params.id;
          return qb;
        },
        setParameter: (_name: string, value: number) => {
          qty = value;
          return qb;
        },
        execute: async () => {
          stockUpdates.push({ id: targetId, qty });
          return { affected: 1 };
        },
      };
      return qb;
    }),
  };

  const dataSource = {
    transaction: jest.fn(async (cb: (manager: any) => Promise<any>) =>
      cb(mockManager),
    ),
  } as unknown as DataSource;

  const orderRepo = {
    findOne: jest.fn(async (options: any) => {
      const order = orders.get(options?.where?.id);
      return order ? { ...order } : null;
    }),
  } as unknown as Repository<Order>;

  const requestRepo = {
    findOne: jest.fn(async (options: any) => {
      if (options?.where?.order_id) {
        const matches = Array.from(requests.values())
          .filter((r) => r.order_id === options.where.order_id)
          .sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime(),
          );
        return matches[0] ? { ...matches[0] } : null;
      }
      return null;
    }),
  } as unknown as Repository<OrderCancellationRequest>;

  const service = new OrdersService(
    orderRepo,
    requestRepo,
    {} as Repository<Cart>,
    {} as Repository<Product>,
    {} as Repository<User>,
    dataSource,
  );

  return { service, orders, requests, stockUpdates };
}

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: "order-1",
    order_number: "AWT-10001",
    user_id: "user-owner",
    user: { id: "user-owner" } as User,
    user_email: "owner@example.com",
    items: [
      {
        product_id: "prod-1",
        name: "Organic Rice",
        price: 100,
        quantity: 2,
        unit: "kg",
      },
      {
        product_id: "prod-2",
        name: "Fresh Milk",
        price: 90,
        quantity: 1,
        unit: "L",
      },
    ],
    recipient_name: "Owner User",
    phone: "01700000000",
    delivery_address: "House 1, Road 2",
    area: "Dhanmondi",
    city: "Dhaka",
    delivery_zone: "inside_dhaka",
    subtotal: 290,
    delivery_charge: 60,
    product_discount_amount: 0,
    promo_code: null,
    promo_discount_amount: 0,
    discount_amount: 0,
    total_amount: 350,
    payment_method: "BKASH",
    payment_status: "paid",
    order_status: "confirmed",
    stock_restored: false,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  };
}

describe("OrdersService - Admin-Approved Cancellation System", () => {
  it("allows order owner to submit cancellation request for eligible order without cancelling it", async () => {
    const order = makeOrder({ order_status: "confirmed" });
    const { service, orders, stockUpdates } = createMockSetup([order]);

    const result = await service.requestCancellation(order.id, "user-owner", {
      reason: "Changed my mind about delivery timing",
    });

    expect(result.cancellation_request.status).toBe("pending");
    expect(result.cancellation_request.previous_order_status).toBe("confirmed");
    expect(orders.get(order.id)?.order_status).toBe("cancellation_requested");
    expect(stockUpdates).toHaveLength(0);
  });

  it("blocks another customer from requesting cancellation for someone else's order", async () => {
    const order = makeOrder({ order_status: "confirmed" });
    const { service } = createMockSetup([order]);

    await expect(
      service.requestCancellation(order.id, "user-other", {
        reason: "Trying to cancel someone else order",
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("blocks duplicate cancellation requests", async () => {
    const order = makeOrder({ order_status: "processing" });
    const { service } = createMockSetup([order]);

    await service.requestCancellation(order.id, "user-owner", {
      reason: "Need to reorder with another address",
    });

    await expect(
      service.requestCancellation(order.id, "user-owner", {
        reason: "Submitting duplicate request",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("blocks cancellation requests for shipped and delivered orders", async () => {
    const shipped = makeOrder({ id: "order-shipped", order_status: "shipped" });
    const delivered = makeOrder({
      id: "order-delivered",
      order_status: "delivered",
    });
    const { service } = createMockSetup([shipped, delivered]);

    await expect(
      service.requestCancellation(shipped.id, "user-owner", {
        reason: "Want to cancel shipped order",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.requestCancellation(delivered.id, "user-owner", {
        reason: "Want to cancel delivered order",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("prevents customers from directly cancelling orders without admin approval", async () => {
    const order = makeOrder({ order_status: "confirmed" });
    const { service } = createMockSetup([order]);

    await expect(
      service.cancelOrder(order.id, "user-owner", false),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("approves cancellation request, preserves payment info, restores stock exactly once, and blocks repeated approval", async () => {
    const order = makeOrder({
      order_status: "confirmed",
      payment_status: "paid",
      payment_method: "BKASH",
    });
    const { service, orders, stockUpdates } = createMockSetup([order]);

    const submitted = await service.requestCancellation(
      order.id,
      "user-owner",
      { reason: "Ordered wrong quantity by mistake" },
    );

    const approved = await service.approveCancellationRequest(
      submitted.cancellation_request.id,
      "admin-1",
    );

    expect(approved.cancellation_request.status).toBe("approved");
    expect(approved.stock_restored).toBe(true);
    expect(orders.get(order.id)?.order_status).toBe("cancelled");
    expect(orders.get(order.id)?.payment_status).toBe("paid");
    expect(orders.get(order.id)?.payment_method).toBe("BKASH");
    expect(stockUpdates).toEqual([
      { id: "prod-1", qty: 2 },
      { id: "prod-2", qty: 1 },
    ]);

    await expect(
      service.approveCancellationRequest(
        submitted.cancellation_request.id,
        "admin-1",
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(stockUpdates).toHaveLength(2);
  });

  it("rejects cancellation request with reason, restores previous eligible status (processing), and does not restore stock", async () => {
    const order = makeOrder({ order_status: "processing" });
    const { service, orders, stockUpdates } = createMockSetup([order]);

    const submitted = await service.requestCancellation(
      order.id,
      "user-owner",
      { reason: "Want to cancel processing order" },
    );

    const rejected = await service.rejectCancellationRequest(
      submitted.cancellation_request.id,
      "admin-1",
      { rejection_reason: "Items are already packed for dispatch" },
    );

    expect(rejected.cancellation_request.status).toBe("rejected");
    expect(rejected.cancellation_request.rejection_reason).toBe(
      "Items are already packed for dispatch",
    );
    expect(rejected.stock_restored).toBe(false);
    expect(orders.get(order.id)?.order_status).toBe("processing");
    expect(stockUpdates).toHaveLength(0);

    await expect(
      service.approveCancellationRequest(
        submitted.cancellation_request.id,
        "admin-1",
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(stockUpdates).toHaveLength(0);
  });
});

describe("OrdersService - Cash on Delivery (COD) Delivery Workflow", () => {
  it("allows COD orders with pending payment to move through processing and shipped normally", async () => {
    const order = makeOrder({
      payment_method: "COD",
      payment_status: "pending",
      order_status: "pending",
    });
    const { service, orders } = createMockSetup([order]);

    await service.updateStatus(order.id, {
      order_status: "processing",
      payment_status: "pending",
    });
    expect(orders.get(order.id)?.order_status).toBe("processing");
    expect(orders.get(order.id)?.payment_status).toBe("pending");

    await service.updateStatus(order.id, {
      order_status: "shipped",
      payment_status: "pending",
    });
    expect(orders.get(order.id)?.order_status).toBe("shipped");
    expect(orders.get(order.id)?.payment_status).toBe("pending");
  });

  it("blocks marking a COD order as delivered when payment status is pending", async () => {
    const order = makeOrder({
      payment_method: "COD",
      payment_status: "pending",
      order_status: "shipped",
    });
    const { service, orders } = createMockSetup([order]);

    await expect(
      service.updateStatus(order.id, {
        order_status: "delivered",
      }),
    ).rejects.toThrow(
      "Please collect the cash payment from the customer and mark the payment as Paid before completing delivery.",
    );

    await expect(
      service.updateStatus(order.id, {
        order_status: "delivered",
        payment_status: "pending",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(orders.get(order.id)?.order_status).toBe("shipped");
    expect(orders.get(order.id)?.payment_status).toBe("pending");
  });

  it("allows marking a COD order as delivered after payment is updated to paid", async () => {
    const order = makeOrder({
      payment_method: "COD",
      payment_status: "pending",
      order_status: "shipped",
    });
    const { service, orders } = createMockSetup([order]);

    await service.updateStatus(order.id, {
      order_status: "shipped",
      payment_status: "paid",
    });
    expect(orders.get(order.id)?.order_status).toBe("shipped");
    expect(orders.get(order.id)?.payment_status).toBe("paid");

    await service.updateStatus(order.id, {
      order_status: "delivered",
      payment_status: "paid",
    });
    expect(orders.get(order.id)?.order_status).toBe("delivered");
    expect(orders.get(order.id)?.payment_status).toBe("paid");
  });

  it("preserves existing online payment workflow without applying COD pending block", async () => {
    const order = makeOrder({
      payment_method: "BKASH",
      payment_status: "pending",
      order_status: "shipped",
    });
    const { service, orders } = createMockSetup([order]);

    await service.updateStatus(order.id, {
      order_status: "delivered",
      payment_status: "pending",
    });
    expect(orders.get(order.id)?.order_status).toBe("delivered");
    expect(orders.get(order.id)?.payment_status).toBe("pending");
  });
});

describe("OrdersService - Discount and Promo Code Checkout", () => {
  function createCheckoutService(cartItems: any[]) {
    const savedOrders: any[] = [];
    const mockManager = {
      findOne: jest.fn(async (entity: any) => {
        if (entity === User) {
          return { id: "user-1", email: "buyer@example.com" };
        }
        return {
          id: "addr-1",
          user_id: "user-1",
          full_name: "Buyer",
          phone: "01700000000",
          address_line: "House 10",
          area: "Dhanmondi",
          city: "Dhaka",
          delivery_zone: "inside_dhaka",
        };
      }),
      find: jest.fn(async () => cartItems),
      create: jest.fn((_entity: any, data: any) => ({ id: "ord-new", ...data })),
      save: jest.fn(async (record: any) => {
        if (record && "order_number" in record) {
          savedOrders.push(record);
        }
        return record;
      }),
      delete: jest.fn(async () => ({ affected: cartItems.length })),
    };

    const dataSource = {
      transaction: jest.fn(async (cb: (manager: any) => Promise<any>) =>
        cb(mockManager),
      ),
    } as unknown as DataSource;

    const service = new OrdersService(
      {} as Repository<Order>,
      {} as Repository<OrderCancellationRequest>,
      { find: jest.fn(async () => cartItems) } as unknown as Repository<Cart>,
      {} as Repository<Product>,
      {} as Repository<User>,
      dataSource,
    );

    return { service, savedOrders };
  }

  it("ignores client-submitted discount_amount and saves server-computed product + ASHIK promo discounts", async () => {
    const cartItems = [
      {
        id: "cart-1",
        product_name: "Olive Oil",
        quantity: 1,
        product: {
          id: "prod-1",
          name: "Olive Oil",
          brand: "Fresh",
          price: 1000,
          discount_percentage: 20, // 800 after 20% product discount
          stock: 10,
          unit: "L",
        },
      },
    ];
    const { service } = createCheckoutService(cartItems);

    const saved = await service.checkout("user-1", {
      address_id: "addr-1",
      payment_method: "COD",
      discount_amount: 999, // Tampered client discount — must be ignored!
      promo_code: " ashik ",
    });

    expect(saved.subtotal).toBe(1000);
    expect(saved.product_discount_amount).toBe(200);
    expect(saved.promo_code).toBe("ASHIK");
    expect(saved.promo_discount_amount).toBe(80); // 10% of 800
    expect(saved.discount_amount).toBe(280);
    expect(saved.delivery_charge).toBe(60);
    expect(saved.total_amount).toBe(780); // 800 - 80 + 60
  });

  it("applies JIBON promo code case-insensitively on non-discounted products", async () => {
    const cartItems = [
      {
        id: "cart-1",
        product_name: "Rice",
        quantity: 2,
        product: {
          id: "prod-1",
          name: "Rice",
          brand: "Fresh",
          price: 250,
          discount_percentage: 0,
          stock: 10,
          unit: "kg",
        },
      },
    ];
    const { service } = createCheckoutService(cartItems);

    const saved = await service.checkout("user-1", {
      address_id: "addr-1",
      payment_method: "BKASH",
      promo_code: "JiBoN",
    });

    expect(saved.subtotal).toBe(500);
    expect(saved.product_discount_amount).toBe(0);
    expect(saved.promo_code).toBe("JIBON");
    expect(saved.promo_discount_amount).toBe(50);
    expect(saved.discount_amount).toBe(50);
    expect(saved.total_amount).toBe(510); // 500 - 50 + 60
  });

  it("rejects checkout when an invalid promo code is supplied", async () => {
    const cartItems = [
      {
        id: "cart-1",
        product_name: "Rice",
        quantity: 1,
        product: {
          id: "prod-1",
          name: "Rice",
          price: 250,
          discount_percentage: 0,
          stock: 10,
          unit: "kg",
        },
      },
    ];
    const { service } = createCheckoutService(cartItems);

    await expect(
      service.checkout("user-1", {
        address_id: "addr-1",
        payment_method: "COD",
        promo_code: "FAKECODE",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("validates promo code accurately from authenticated DB cart", async () => {
    const cartItems = [
      {
        id: "cart-1",
        product_name: "Honey",
        quantity: 2,
        product: {
          id: "prod-1",
          name: "Honey",
          price: 500,
          discount_percentage: 50, // 250 each => 500 discounted subtotal
          stock: 10,
          unit: "jar",
        },
      },
    ];
    const { service } = createCheckoutService(cartItems);

    const result = await service.validatePromo({ code: "  ashik " }, "user-1");
    expect(result.valid).toBe(true);
    expect(result.code).toBe("ASHIK");
    expect(result.original_subtotal).toBe(1000);
    expect(result.product_discount_amount).toBe(500);
    expect(result.discounted_subtotal).toBe(500);
    expect(result.discount_amount).toBe(50);
  });
});
