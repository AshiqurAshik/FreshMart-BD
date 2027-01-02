import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { DataSource, EntityManager, In, Repository } from "typeorm";
import { Order, OrderItem } from "./entities/orders.entity";
import { OrderCancellationRequest } from "./entities/order-cancellation-request.entity";
import { Cart } from "../carts/entities/carts.entity";
import { Product } from "../products/entities/products.entity";
import { User } from "../user/entities/user.entity";
import { Address } from "../addresse/entities/address.entity";
import {
  CreateCancellationRequestDto,
  CreateOrderDto,
  RejectCancellationRequestDto,
  UpdateStatusDto,
  ValidatePromoCodeDto,
} from "./dto/orders.dto";
import {
  calculateLinePricing,
  calculateOrderTotals,
  normalizePromoCode,
  roundMoney,
  validatePromoCode,
} from "./discount.util";

const DELIVERY_CHARGE: Record<string, number> = {
  inside_dhaka: 60,
  outside_dhaka: 120,
};

export const ELIGIBLE_CANCELLATION_STATUSES = [
  "pending",
  "confirmed",
  "processing",
];

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderCancellationRequest)
    private readonly cancellationRequestRepository: Repository<OrderCancellationRequest>,
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  // PLACE ORDER (FORCES VERIFIED AUTHENTICATED USER ID)
  async checkout(userId: string, dto: CreateOrderDto) {
    return await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id: userId },
      });
      if (!user) {
        throw new NotFoundException("User not found");
      }

      const address = await manager.findOne(Address, {
        where: { id: dto.address_id, user_id: userId },
      });
      if (!address) {
        throw new NotFoundException(
          "Address not found or does not belong to you",
        );
      }

      const cartItems = await manager.find(Cart, {
        where: { user: { id: userId } },
        relations: ["product"],
      });
      if (!cartItems.length) {
        throw new BadRequestException("Your cart is empty");
      }

      const pricingLines: Array<{
        originalPrice: number;
        discountPercentage: number;
        quantity: number;
      }> = [];
      const orderItems: OrderItem[] = [];
      for (const item of cartItems) {
        const product = item.product;
        if (!product) {
          throw new NotFoundException(
            `Product not found for ${item.product_name}`,
          );
        }
        if (product.stock < item.quantity) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name}. Only ${product.stock} left.`,
          );
        }

        const originalPrice = Number(product.price);
        const discountPercentage = Number(product.discount_percentage ?? 0);
        const linePricing = calculateLinePricing(
          originalPrice,
          discountPercentage,
          item.quantity,
        );

        pricingLines.push({
          originalPrice,
          discountPercentage,
          quantity: item.quantity,
        });

        orderItems.push({
          product_id: product.id,
          name: product.name,
          brand: product.brand,
          image_url: product.image_url ?? undefined,
          price: linePricing.discounted_price,
          original_price: linePricing.original_price,
          discount_percentage: linePricing.discount_percentage,
          discount_amount: linePricing.line_discount_amount,
          quantity: item.quantity,
          unit: product.unit,
        });
      }

      for (const item of cartItems) {
        const product = item.product;
        product.stock = product.stock - item.quantity;
        await manager.save(product);
      }

      const deliveryCharge = DELIVERY_CHARGE[address.delivery_zone];
      const requestedPromoCode = normalizePromoCode(dto.promo_code);

      // Never trust client-submitted prices or discount_amount; compute everything from DB.
      const totals = calculateOrderTotals(
        pricingLines,
        deliveryCharge,
        requestedPromoCode || null,
      );

      if (requestedPromoCode && totals.promo_result && !totals.promo_result.valid) {
        throw new BadRequestException(totals.promo_result.message);
      }

      const order = manager.create(Order, {
        order_number: this.generateOrderNumber(),
        user_id: userId,
        user: { id: userId } as User,
        user_email: user.email,
        items: orderItems,
        recipient_name: address.full_name,
        phone: address.phone,
        delivery_address: address.address_line,
        area: address.area,
        city: address.city,
        delivery_zone: address.delivery_zone,
        subtotal: totals.original_subtotal,
        delivery_charge: totals.delivery_charge,
        product_discount_amount: totals.product_discount_amount,
        promo_code: totals.promo_code,
        promo_discount_amount: totals.promo_discount_amount,
        discount_amount: totals.total_discount_amount,
        total_amount: totals.total_amount,
        payment_method: dto.payment_method,
        payment_status: "pending",
        order_status: "pending",
        customer_note: dto.customer_note,
        stock_restored: false,
      });
      const savedOrder = await manager.save(order);

      await manager.delete(Cart, { user: { id: userId } });

      return savedOrder;
    });
  }

  // VALIDATE PROMO CODE USING LIVE DATABASE PRICES & DISCOUNTS
  async validatePromo(dto: ValidatePromoCodeDto, userId?: string | null) {
    const normalizedCode = normalizePromoCode(dto.code);
    if (!normalizedCode) {
      throw new BadRequestException("Please enter a promo code.");
    }

    let originalSubtotal = 0;
    let productDiscountAmount = 0;

    if (userId) {
      const cartItems = await this.cartRepository.find({
        where: { user: { id: userId } },
        relations: ["product"],
      });

      for (const item of cartItems) {
        if (!item.product) continue;
        const pricing = calculateLinePricing(
          Number(item.product.price),
          Number(item.product.discount_percentage ?? 0),
          item.quantity,
        );
        originalSubtotal = roundMoney(
          originalSubtotal + pricing.original_line_total,
        );
        productDiscountAmount = roundMoney(
          productDiscountAmount + pricing.line_discount_amount,
        );
      }
    } else if (Array.isArray(dto.items) && dto.items.length > 0) {
      const uniqueIds = Array.from(
        new Set(dto.items.map((item) => item.product_id)),
      );
      const products = await this.productRepository.find({
        where: { id: In(uniqueIds) },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      for (const item of dto.items) {
        const product = productMap.get(item.product_id);
        if (!product) continue;
        const pricing = calculateLinePricing(
          Number(product.price),
          Number(product.discount_percentage ?? 0),
          item.quantity,
        );
        originalSubtotal = roundMoney(
          originalSubtotal + pricing.original_line_total,
        );
        productDiscountAmount = roundMoney(
          productDiscountAmount + pricing.line_discount_amount,
        );
      }
    }

    const discountedSubtotal = roundMoney(
      Math.max(0, originalSubtotal - productDiscountAmount),
    );
    const result = validatePromoCode(normalizedCode, discountedSubtotal);

    if (!result.valid) {
      throw new BadRequestException(result.message);
    }

    return {
      ...result,
      original_subtotal: originalSubtotal,
      product_discount_amount: productDiscountAmount,
      discounted_subtotal: discountedSubtotal,
    };
  }

  // GET ORDERS FOR A SPECIFIC USER
  async getMyOrders(userId: string) {
    const orders = await this.orderRepository.find({
      where: { user_id: userId },
      relations: ["cancellation_requests"],
      order: { created_at: "DESC" },
    });
    return orders.map((order) => this.serializeOrder(order));
  }

  // GET ALL ORDERS (ADMIN & SUPER ADMIN)
  async getAllOrders() {
    const orders = await this.orderRepository.find({
      relations: ["cancellation_requests"],
      order: { created_at: "DESC" },
    });
    return orders.map((order) => this.serializeOrder(order));
  }

  // GET ORDER BY ID WITH OWNERSHIP CHECK
  async getOrderById(id: string, userId: string, isAdminOrSuperAdmin: boolean) {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ["user", "cancellation_requests"],
    });
    if (!order) {
      throw new NotFoundException("Order not found");
    }
    if (!isAdminOrSuperAdmin && order.user_id !== userId) {
      throw new ForbiddenException(
        "You do not have permission to view this order",
      );
    }

    if (isAdminOrSuperAdmin && order.user) {
      const { password_hash, refresh_token_hash, ...safeUser } =
        order.user as any;
      order.user = safeUser;
    }

    return this.serializeOrder(order);
  }

  // UPDATE ORDER STATUS (ADMIN & SUPER ADMIN)
  async updateStatus(id: string, dto: UpdateStatusDto) {
    return await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id },
        lock: { mode: "pessimistic_write" },
      });
      if (!order) {
        throw new NotFoundException("Order not found");
      }

      if (order.order_status === "delivered") {
        throw new BadRequestException("Order is already delivered");
      }
      if (order.order_status === "cancelled") {
        throw new BadRequestException("Order is already cancelled");
      }
      if (order.order_status === "cancellation_requested") {
        throw new BadRequestException(
          "Please approve or reject the pending cancellation request before changing the order status",
        );
      }
      if (
        dto.order_status === "cancelled" &&
        order.order_status === "shipped"
      ) {
        throw new BadRequestException("A shipped order cannot be cancelled");
      }

      const isCodOrder = order.payment_method?.toUpperCase() === "COD";
      const effectiveOrderStatus = dto.order_status?.toLowerCase();
      const effectivePaymentStatus = (
        dto.payment_status ??
        order.payment_status ??
        ""
      ).toLowerCase();

      if (
        isCodOrder &&
        effectiveOrderStatus === "delivered" &&
        effectivePaymentStatus === "pending"
      ) {
        throw new BadRequestException(
          "Please collect the cash payment from the customer and mark the payment as Paid before completing delivery.",
        );
      }

      if (dto.order_status === "cancelled") {
        await this.restoreOrderStock(manager, order);
      }

      order.order_status = dto.order_status;
      if (dto.payment_status) {
        order.payment_status = dto.payment_status;
      }
      order.updated_at = new Date();
      await manager.save(order);

      const updated = await manager.findOne(Order, {
        where: { id },
        relations: ["cancellation_requests"],
      });
      return updated ? this.serializeOrder(updated) : order;
    });
  }

  // DIRECT CANCEL ORDER (BLOCKED FOR CUSTOMERS; ADMIN & SUPER ADMIN ONLY)
  async cancelOrder(id: string, _userId: string, isAdminOrSuperAdmin: boolean) {
    if (!isAdminOrSuperAdmin) {
      throw new ForbiddenException(
        "Customers cannot cancel orders directly. Please submit a cancellation request for admin approval.",
      );
    }

    return await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id },
        lock: { mode: "pessimistic_write" },
      });
      if (!order) {
        throw new NotFoundException("Order not found");
      }

      if (order.order_status === "delivered") {
        throw new BadRequestException("Delivered orders cannot be cancelled");
      }
      if (order.order_status === "cancelled") {
        throw new BadRequestException("Order is already cancelled");
      }
      if (order.order_status === "shipped") {
        throw new BadRequestException("A shipped order cannot be cancelled");
      }
      if (order.order_status === "cancellation_requested") {
        throw new BadRequestException(
          "This order has a pending cancellation request. Please approve or reject it from Cancellation Requests.",
        );
      }

      await this.restoreOrderStock(manager, order);

      order.order_status = "cancelled";
      order.updated_at = new Date();
      await manager.save(order);

      const updated = await manager.findOne(Order, {
        where: { id },
        relations: ["cancellation_requests"],
      });
      return updated ? this.serializeOrder(updated) : order;
    });
  }

  // SUBMIT CANCELLATION REQUEST (ORDER OWNER CUSTOMER ONLY)
  async requestCancellation(
    orderId: string,
    userId: string,
    dto: CreateCancellationRequestDto,
  ) {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const order = await manager.findOne(Order, {
          where: { id: orderId },
          lock: { mode: "pessimistic_write" },
        });
        if (!order) {
          throw new NotFoundException("Order not found");
        }

        if (order.user_id !== userId) {
          throw new ForbiddenException(
            "You do not have permission to request cancellation for this order",
          );
        }

        if (order.order_status === "delivered") {
          throw new BadRequestException(
            "Delivered orders cannot be cancelled",
          );
        }
        if (order.order_status === "shipped") {
          throw new BadRequestException(
            "Shipped orders cannot be cancelled",
          );
        }
        if (order.order_status === "cancelled") {
          throw new BadRequestException("Order is already cancelled");
        }
        if (order.order_status === "cancellation_requested") {
          throw new ConflictException(
            "A cancellation request is already pending admin approval for this order",
          );
        }
        if (!ELIGIBLE_CANCELLATION_STATUSES.includes(order.order_status)) {
          throw new BadRequestException(
            `Orders with status "${order.order_status}" are not eligible for cancellation requests`,
          );
        }

        const existingRequest = await manager.findOne(
          OrderCancellationRequest,
          {
            where: { order_id: orderId },
            order: { created_at: "DESC" },
          },
        );
        if (existingRequest) {
          if (existingRequest.status === "pending") {
            throw new ConflictException(
              "A cancellation request is already pending admin approval for this order",
            );
          }
          if (existingRequest.status === "approved") {
            throw new ConflictException(
              "A cancellation request for this order has already been approved",
            );
          }
          throw new ConflictException(
            "A cancellation request for this order has already been reviewed and rejected",
          );
        }

        const previousStatus = order.order_status;
        const cancellationRequest = manager.create(OrderCancellationRequest, {
          order_id: order.id,
          user_id: userId,
          reason: dto.reason.trim(),
          previous_order_status: previousStatus,
          status: "pending",
          rejection_reason: null,
          reviewed_by: null,
          reviewed_at: null,
          stock_restored: false,
        });
        const savedRequest = await manager.save(cancellationRequest);

        order.order_status = "cancellation_requested";
        order.updated_at = new Date();
        const savedOrder = await manager.save(order);

        return {
          message:
            "Cancellation request submitted and is pending admin approval.",
          cancellation_request: savedRequest,
          order: {
            ...savedOrder,
            cancellation_request: savedRequest,
          },
        };
      });
    } catch (error: any) {
      if (error?.code === "23505") {
        throw new ConflictException(
          "A cancellation request is already pending admin approval for this order",
        );
      }
      throw error;
    }
  }

  // GET CANCELLATION REQUEST STATUS FOR AN ORDER (OWNER OR ADMIN)
  async getCancellationRequestForOrder(
    orderId: string,
    userId: string,
    isAdminOrSuperAdmin: boolean,
  ) {
    const order = await this.orderRepository.findOne({
      where: { id: orderId },
    });
    if (!order) {
      throw new NotFoundException("Order not found");
    }

    if (!isAdminOrSuperAdmin && order.user_id !== userId) {
      throw new ForbiddenException(
        "You do not have permission to view this order's cancellation status",
      );
    }

    const request = await this.cancellationRequestRepository.findOne({
      where: { order_id: orderId },
      order: { created_at: "DESC" },
    });

    return {
      order_id: order.id,
      order_number: order.order_number,
      order_status: order.order_status,
      status: request ? request.status : "none",
      cancellation_request: request ?? null,
    };
  }

  // LIST ALL CANCELLATION REQUESTS (ADMIN & SUPER ADMIN)
  async getAllCancellationRequests(statusFilter?: string) {
    const where: Record<string, string> = {};
    if (
      statusFilter &&
      ["pending", "approved", "rejected"].includes(statusFilter)
    ) {
      where.status = statusFilter;
    }

    const requests = await this.cancellationRequestRepository.find({
      where,
      relations: ["order", "user", "reviewer"],
      order: { created_at: "DESC" },
    });

    return requests.map((req) => this.serializeCancellationRequest(req));
  }

  // APPROVE CANCELLATION REQUEST (ADMIN & SUPER ADMIN)
  async approveCancellationRequest(requestId: string, adminUserId: string) {
    return await this.dataSource.transaction(async (manager) => {
      const request = await manager.findOne(OrderCancellationRequest, {
        where: { id: requestId },
        lock: { mode: "pessimistic_write" },
      });
      if (!request) {
        throw new NotFoundException("Cancellation request not found");
      }
      if (request.status !== "pending") {
        throw new ConflictException(
          `This cancellation request has already been ${request.status}`,
        );
      }

      const order = await manager.findOne(Order, {
        where: { id: request.order_id },
        lock: { mode: "pessimistic_write" },
      });
      if (!order) {
        throw new NotFoundException("Associated order not found");
      }
      if (order.order_status === "delivered") {
        throw new BadRequestException("Delivered orders cannot be cancelled");
      }
      if (order.order_status === "shipped") {
        throw new BadRequestException("Shipped orders cannot be cancelled");
      }

      const restoredNow = await this.restoreOrderStock(manager, order);

      order.order_status = "cancelled";
      order.updated_at = new Date();
      const savedOrder = await manager.save(order);

      request.status = "approved";
      request.reviewed_by = adminUserId;
      request.reviewed_at = new Date();
      request.stock_restored = request.stock_restored || restoredNow;
      request.updated_at = new Date();
      const savedRequest = await manager.save(request);

      return {
        message: restoredNow
          ? "Cancellation request approved. Order cancelled and product stock restored."
          : "Cancellation request approved. Order cancelled.",
        stock_restored: restoredNow,
        cancellation_request: savedRequest,
        order: {
          ...savedOrder,
          cancellation_request: savedRequest,
        },
      };
    });
  }

  // REJECT CANCELLATION REQUEST (ADMIN & SUPER ADMIN)
  async rejectCancellationRequest(
    requestId: string,
    adminUserId: string,
    dto: RejectCancellationRequestDto,
  ) {
    return await this.dataSource.transaction(async (manager) => {
      const request = await manager.findOne(OrderCancellationRequest, {
        where: { id: requestId },
        lock: { mode: "pessimistic_write" },
      });
      if (!request) {
        throw new NotFoundException("Cancellation request not found");
      }
      if (request.status !== "pending") {
        throw new ConflictException(
          `This cancellation request has already been ${request.status}`,
        );
      }

      const order = await manager.findOne(Order, {
        where: { id: request.order_id },
        lock: { mode: "pessimistic_write" },
      });
      if (!order) {
        throw new NotFoundException("Associated order not found");
      }

      const restoredStatus = ELIGIBLE_CANCELLATION_STATUSES.includes(
        request.previous_order_status,
      )
        ? request.previous_order_status
        : "pending";

      order.order_status = restoredStatus;
      order.updated_at = new Date();
      const savedOrder = await manager.save(order);

      request.status = "rejected";
      request.rejection_reason = dto.rejection_reason.trim();
      request.reviewed_by = adminUserId;
      request.reviewed_at = new Date();
      request.updated_at = new Date();
      const savedRequest = await manager.save(request);

      return {
        message: `Cancellation request rejected. Order restored to "${restoredStatus}".`,
        stock_restored: false,
        cancellation_request: savedRequest,
        order: {
          ...savedOrder,
          cancellation_request: savedRequest,
        },
      };
    });
  }

  // Restore product stock atomically at most once per order
  private async restoreOrderStock(
    manager: EntityManager,
    order: Order,
  ): Promise<boolean> {
    if (order.stock_restored) {
      return false;
    }

    const items = Array.isArray(order.items) ? order.items : [];
    for (const item of items) {
      const quantity = Number(item?.quantity ?? 0);
      if (!item?.product_id || !Number.isFinite(quantity) || quantity <= 0) {
        continue;
      }

      await manager
        .createQueryBuilder()
        .update(Product)
        .set({ stock: () => "stock + :qty" })
        .where("id = :id", { id: item.product_id })
        .setParameter("qty", Math.floor(quantity))
        .execute();
    }

    order.stock_restored = true;
    return true;
  }

  private serializeOrder(order: Order) {
    const requests = Array.isArray(order.cancellation_requests)
      ? [...order.cancellation_requests].sort((a, b) => {
          const ta = a.created_at ? new Date(a.created_at).getTime() : 0;
          const tb = b.created_at ? new Date(b.created_at).getTime() : 0;
          return tb - ta;
        })
      : [];

    const latestRequest = requests[0] ?? null;
    const { cancellation_requests, ...rest } = order as any;
    return {
      ...rest,
      cancellation_request: latestRequest,
    };
  }

  private serializeCancellationRequest(req: OrderCancellationRequest) {
    const safeUser = req.user
      ? {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email,
          phone: req.user.phone ?? null,
        }
      : null;

    const safeReviewer = req.reviewer
      ? {
          id: req.reviewer.id,
          name: req.reviewer.name,
          email: req.reviewer.email,
        }
      : null;

    const orderSummary = req.order
      ? {
          id: req.order.id,
          order_number: req.order.order_number,
          order_status: req.order.order_status,
          payment_method: req.order.payment_method,
          payment_status: req.order.payment_status,
          total_amount: req.order.total_amount,
          subtotal: req.order.subtotal,
          delivery_charge: req.order.delivery_charge,
          product_discount_amount: req.order.product_discount_amount,
          promo_code: req.order.promo_code,
          promo_discount_amount: req.order.promo_discount_amount,
          discount_amount: req.order.discount_amount,
          recipient_name: req.order.recipient_name,
          user_email: req.order.user_email,
          phone: req.order.phone,
          items: req.order.items,
          stock_restored: req.order.stock_restored,
          created_at: req.order.created_at,
        }
      : null;

    return {
      id: req.id,
      order_id: req.order_id,
      user_id: req.user_id,
      order_number: req.order?.order_number ?? null,
      customer_name: safeUser?.name ?? req.order?.recipient_name ?? "Customer",
      customer_email: safeUser?.email ?? req.order?.user_email ?? "",
      order_date: req.order?.created_at ?? null,
      total_amount: req.order?.total_amount ?? 0,
      payment_method: req.order?.payment_method ?? null,
      payment_status: req.order?.payment_status ?? null,
      current_order_status: req.order?.order_status ?? null,
      previous_order_status: req.previous_order_status,
      reason: req.reason,
      status: req.status,
      rejection_reason: req.rejection_reason,
      reviewed_by: req.reviewed_by,
      reviewer: safeReviewer,
      reviewed_at: req.reviewed_at,
      stock_restored: req.stock_restored,
      created_at: req.created_at,
      updated_at: req.updated_at,
      order: orderSummary,
    };
  }

  private generateOrderNumber(): string {
    return `AWT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  }
}
