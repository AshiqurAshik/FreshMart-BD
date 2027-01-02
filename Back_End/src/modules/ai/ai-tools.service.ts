import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { Product } from "../products/entities/products.entity";
import { Category } from "../category/entities/category.entity";
import { FoodPairingsService } from "../food-pairings/food-pairings.service";
import { AiPreferencesService } from "./ai-preferences.service";
import {
  calculateDiscountedUnitPrice,
  clampDiscountPercentage,
  roundMoney,
} from "../orders/discount.util";

export interface VerifiedProduct {
  id: string;
  name: string;
  brand: string | null;
  description: string | null;
  image_url: string | null;
  price: number;
  original_price: number;
  discount_percentage: number;
  discounted_price: number;
  savings_amount: number;
  stock: number;
  unit: string;
  in_stock: boolean;
  category: { id: string; name: string } | null;
}

export interface BudgetPlanItem {
  product: VerifiedProduct;
  quantity: number;
  line_total: number;
  reason?: string;
  cheaper_alternative?: VerifiedProduct | null;
}

export interface BudgetPlan {
  budget: number;
  total_spent: number;
  remaining_budget: number;
  over_budget: boolean;
  items: BudgetPlanItem[];
  unavailable_items: Array<{ product_id: string; name?: string; reason: string }>;
}

export interface PendingCartProposal {
  id: string;
  items: Array<{
    product: VerifiedProduct;
    quantity: number;
    line_total: number;
  }>;
  estimated_total: number;
  note?: string;
}

export interface PendingPreferenceProposal {
  id: string;
  category: "preferred_brands" | "product_preferences" | "shopping_habits";
  value: string;
  reason: string;
}

export interface ToolExecutionContext {
  userId: string | null;
  collectedProducts: Map<string, VerifiedProduct>;
  collectedPairings: Array<{
    pairing_id?: string;
    pairing_category: string;
    reason: string;
    product: VerifiedProduct;
  }>;
  budgetPlan: BudgetPlan | null;
  pendingCartAction: PendingCartProposal | null;
  pendingPreferenceAction: PendingPreferenceProposal | null;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class AiToolsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly foodPairingsService: FoodPairingsService,
    private readonly aiPreferencesService: AiPreferencesService,
  ) {}

  createExecutionContext(userId: string | null): ToolExecutionContext {
    return {
      userId,
      collectedProducts: new Map(),
      collectedPairings: [],
      budgetPlan: null,
      pendingCartAction: null,
      pendingPreferenceAction: null,
    };
  }

  async executeTool(
    name: string,
    rawArgs: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ): Promise<unknown> {
    const args = rawArgs && typeof rawArgs === "object" ? rawArgs : {};

    switch (name) {
      case "search_products":
        return await this.searchProducts(args, ctx);
      case "get_discounted_products":
        return await this.getDiscountedProducts(args, ctx);
      case "list_categories":
        return await this.listCategories();
      case "get_product_details":
        return await this.getProductDetails(args, ctx);
      case "get_product_availability":
        return await this.getProductAvailability(args, ctx);
      case "get_product_price":
        return await this.getProductPrice(args, ctx);
      case "recommend_products":
        return await this.recommendProducts(args, ctx);
      case "get_food_pairings":
        return await this.getFoodPairings(args, ctx);
      case "calculate_grocery_budget":
        return await this.calculateGroceryBudget(args, ctx);
      case "get_customer_preferences":
        return await this.getCustomerPreferences(ctx);
      case "propose_save_preference":
        return this.proposeSavePreference(args, ctx);
      case "propose_cart_action":
        return await this.proposeCartAction(args, ctx);
      default:
        return { error: `Tool "${name}" is not allowed.` };
    }
  }

  async searchProducts(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    const query =
      typeof args.query === "string" ? args.query.trim().slice(0, 120) : "";
    const categoryName =
      typeof args.category === "string"
        ? args.category.trim().slice(0, 80)
        : "";
    const maxPrice =
      typeof args.max_price === "number" && Number.isFinite(args.max_price)
        ? Math.max(0, args.max_price)
        : undefined;
    const minDiscount =
      typeof args.min_discount === "number" &&
      Number.isFinite(args.min_discount)
        ? Math.min(100, Math.max(0, args.min_discount))
        : undefined;
    const discountedOnly = args.discounted_only === true;
    const sortBy =
      typeof args.sort_by === "string" ? args.sort_by.trim() : "";
    const inStockOnly = args.in_stock_only !== false;
    const limit = Math.min(Math.max(1, Number(args.limit) || 10), 20);

    const discountedExpr =
      "ROUND((p.price * (1 - COALESCE(p.discount_percentage, 0) / 100.0))::numeric, 2)";

    const qb = this.productRepository
      .createQueryBuilder("p")
      .leftJoinAndSelect("p.category", "c");

    if (query) {
      const tokens = query
        .toLowerCase()
        .split(/\s+/)
        .map((t) => t.replace(/[%_]/g, ""))
        .filter((t) => t.length >= 2)
        .slice(0, 5);

      if (tokens.length > 0) {
        const clauses = tokens.map(
          (_, idx) =>
            `(LOWER(p.name) LIKE :t${idx} OR LOWER(COALESCE(p.brand, '')) LIKE :t${idx} OR LOWER(COALESCE(p.description, '')) LIKE :t${idx} OR LOWER(COALESCE(c.name, '')) LIKE :t${idx})`,
        );
        const params: Record<string, string> = {};
        tokens.forEach((t, idx) => {
          params[`t${idx}`] = `%${t}%`;
        });
        qb.andWhere(`(${clauses.join(" OR ")})`, params);
      }
    }

    if (categoryName) {
      qb.andWhere("LOWER(c.name) LIKE :cat", {
        cat: `%${categoryName.toLowerCase().replace(/[%_]/g, "")}%`,
      });
    }

    if (discountedOnly) {
      qb.andWhere("COALESCE(p.discount_percentage, 0) > 0");
    }

    if (minDiscount !== undefined && minDiscount > 0) {
      qb.andWhere("COALESCE(p.discount_percentage, 0) >= :minDiscount", {
        minDiscount,
      });
    }

    if (maxPrice !== undefined) {
      qb.andWhere(`${discountedExpr} <= :maxPrice`, { maxPrice });
    }

    if (inStockOnly) {
      qb.andWhere("p.stock > 0");
    }

    if (sortBy === "highest_discount") {
      qb.orderBy("p.discount_percentage", "DESC")
        .addOrderBy("p.stock", "DESC")
        .addOrderBy("p.price", "ASC");
    } else if (sortBy === "price_asc") {
      qb.addSelect(discountedExpr, "effective_price")
        .orderBy("effective_price", "ASC")
        .addOrderBy("p.stock", "DESC");
    } else {
      qb.addSelect(discountedExpr, "effective_price")
        .orderBy("p.stock", "DESC")
        .addOrderBy("effective_price", "ASC");
    }

    qb.take(limit);

    const rows = await qb.getMany();
    const products = rows.map((p) => this.serializeProduct(p));
    products.forEach((p) => ctx.collectedProducts.set(p.id, p));

    return {
      count: products.length,
      products,
      ...(products.length === 0 && (discountedOnly || (minDiscount ?? 0) > 0)
        ? {
            note: "No matching discounted products are currently available in FreshMart BD.",
          }
        : {}),
    };
  }

  async getDiscountedProducts(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    const sortBy =
      args.sort_by === "price_asc" ? "price_asc" : "highest_discount";
    const result = await this.searchProducts(
      {
        ...args,
        discounted_only: true,
        sort_by: sortBy,
        in_stock_only: args.in_stock_only !== false,
        limit: Math.min(Math.max(1, Number(args.limit) || 12), 20),
      },
      ctx,
    );

    if (result.count === 0) {
      return {
        ...result,
        message:
          "No matching discounted products are currently available in the FreshMart BD catalog.",
      };
    }

    return result;
  }

  async listCategories() {
    const categories = await this.categoryRepository.find({
      order: { name: "ASC" },
    });
    return {
      count: categories.length,
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description ?? null,
      })),
    };
  }

  async getProductDetails(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    const id = typeof args.product_id === "string" ? args.product_id.trim() : "";
    if (!UUID_REGEX.test(id)) {
      return { error: "A valid product_id UUID is required." };
    }

    const row = await this.productRepository.findOne({
      where: { id },
      relations: ["category"],
    });
    if (!row) {
      return { error: "Product not found in FreshMart catalog." };
    }

    const product = this.serializeProduct(row);
    ctx.collectedProducts.set(product.id, product);
    return { product };
  }

  async getProductAvailability(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    const res = await this.getProductDetails(args, ctx);
    if ("error" in res) return res;
    return {
      product_id: res.product.id,
      name: res.product.name,
      stock: res.product.stock,
      unit: res.product.unit,
      in_stock: res.product.in_stock,
    };
  }

  async getProductPrice(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    const res = await this.getProductDetails(args, ctx);
    if ("error" in res) return res;
    return {
      product_id: res.product.id,
      name: res.product.name,
      price: res.product.price,
      original_price: res.product.original_price,
      discount_percentage: res.product.discount_percentage,
      discounted_price: res.product.discounted_price,
      savings_amount: res.product.savings_amount,
      currency: "BDT",
      unit: res.product.unit,
    };
  }

  async recommendProducts(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    const category =
      typeof args.category === "string" ? args.category.trim() : "";
    const goal = typeof args.goal === "string" ? args.goal.trim() : "";
    const maxBudget =
      typeof args.max_price === "number" && Number.isFinite(args.max_price)
        ? args.max_price
        : undefined;
    const limit = Math.min(Math.max(1, Number(args.limit) || 8), 16);

    const searchRes = await this.searchProducts(
      {
        query: goal,
        category,
        max_price: maxBudget,
        in_stock_only: true,
        limit,
      },
      ctx,
    );

    if (searchRes.count > 0) {
      return searchRes;
    }

    // Fallback to in-stock catalog items ordered by price when no exact keyword hit
    return await this.searchProducts(
      { max_price: maxBudget, in_stock_only: true, limit },
      ctx,
    );
  }

  async getFoodPairings(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    const productId =
      typeof args.product_id === "string" ? args.product_id.trim() : "";
    const productName =
      typeof args.product_name === "string"
        ? args.product_name.trim().slice(0, 120)
        : "";
    const limit = Math.min(Math.max(1, Number(args.limit) || 6), 12);

    let curated = [] as Awaited<
      ReturnType<FoodPairingsService["getPairingsForProduct"]>
    >;

    if (productId && UUID_REGEX.test(productId)) {
      curated = await this.foodPairingsService.getPairingsForProduct(
        productId,
        limit,
      );
    } else if (productName) {
      curated = await this.foodPairingsService.findPairingsByProductName(
        productName,
        limit,
      );
    }

    for (const pair of curated) {
      const verified: VerifiedProduct = {
        ...pair.product,
        description: null,
      };
      ctx.collectedProducts.set(verified.id, verified);
      ctx.collectedPairings.push({
        pairing_id: pair.pairing_id,
        pairing_category: pair.pairing_category,
        reason: pair.reason,
        product: verified,
      });
    }

    return {
      curated_count: curated.length,
      pairings: curated,
      note:
        curated.length === 0
          ? "No predefined pairings found. Use search_products to find real complementary items in the catalog."
          : "Curated FreshMart pairings retrieved and validated against live stock.",
    };
  }

  async calculateGroceryBudget(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ): Promise<BudgetPlan | { error: string }> {
    const budget = Number(args.budget);
    if (!Number.isFinite(budget) || budget <= 0 || budget > 1000000) {
      return { error: "Please provide a valid positive budget in BDT." };
    }

    const rawItems = Array.isArray(args.items) ? args.items : [];
    const normalized: Array<{
      product_id: string;
      quantity: number;
      reason?: string;
    }> = [];

    for (const entry of rawItems.slice(0, 40)) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const id = typeof obj.product_id === "string" ? obj.product_id.trim() : "";
      const qty = Math.floor(Number(obj.quantity ?? 1));
      if (!UUID_REGEX.test(id) || !Number.isFinite(qty) || qty < 1) continue;
      normalized.push({
        product_id: id,
        quantity: Math.min(qty, 50),
        reason:
          typeof obj.reason === "string" ? obj.reason.trim().slice(0, 180) : undefined,
      });
    }

    const plan = await this.computeVerifiedBudgetPlan(budget, normalized);
    plan.items.forEach((it) => ctx.collectedProducts.set(it.product.id, it.product));
    ctx.budgetPlan = plan;
    return plan;
  }

  async computeVerifiedBudgetPlan(
    budget: number,
    requestedItems: Array<{
      product_id: string;
      quantity: number;
      reason?: string;
    }>,
  ): Promise<BudgetPlan> {
    const merged = new Map<string, { quantity: number; reason?: string }>();
    for (const item of requestedItems) {
      if (!UUID_REGEX.test(item.product_id)) continue;
      const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
      const prev = merged.get(item.product_id);
      if (prev) {
        prev.quantity = Math.min(50, prev.quantity + qty);
      } else {
        merged.set(item.product_id, { quantity: qty, reason: item.reason });
      }
    }

    const ids = Array.from(merged.keys());
    const dbProducts =
      ids.length > 0
        ? await this.productRepository.find({
            where: { id: In(ids) },
            relations: ["category"],
          })
        : [];

    const byId = new Map(dbProducts.map((p) => [p.id, p]));
    const items: BudgetPlanItem[] = [];
    const unavailable_items: BudgetPlan["unavailable_items"] = [];
    let totalSpent = 0;

    // Load category peers for lower-cost alternative lookup
    const categoryIds = Array.from(
      new Set(dbProducts.map((p) => p.category_id).filter(Boolean)),
    );
    const categoryPeers =
      categoryIds.length > 0
        ? await this.productRepository.find({
            where: { category_id: In(categoryIds) },
            relations: ["category"],
            order: { price: "ASC" },
          })
        : [];

    for (const [id, spec] of merged.entries()) {
      const productRow = byId.get(id);
      if (!productRow) {
        unavailable_items.push({
          product_id: id,
          reason: "Product not found in catalog.",
        });
        continue;
      }

      const verified = this.serializeProduct(productRow);
      if (verified.stock <= 0) {
        unavailable_items.push({
          product_id: id,
          name: verified.name,
          reason: "Currently out of stock.",
        });
        continue;
      }

      const clampedQty = Math.min(spec.quantity, verified.stock);
      const lineTotal = this.roundMoney(verified.price * clampedQty);
      totalSpent = this.roundMoney(totalSpent + lineTotal);

      const cheaperRow = categoryPeers.find((peer) => {
        const peerPrice = calculateDiscountedUnitPrice(
          Number(peer.price),
          Number(peer.discount_percentage ?? 0),
        );
        return (
          peer.category_id === productRow.category_id &&
          peer.id !== productRow.id &&
          Number(peer.stock) > 0 &&
          peerPrice < verified.price
        );
      });

      items.push({
        product: verified,
        quantity: clampedQty,
        line_total: lineTotal,
        reason: spec.reason,
        cheaper_alternative: cheaperRow
          ? this.serializeProduct(cheaperRow)
          : null,
      });
    }

    const roundedBudget = this.roundMoney(budget);
    const remaining = this.roundMoney(roundedBudget - totalSpent);

    return {
      budget: roundedBudget,
      total_spent: totalSpent,
      remaining_budget: remaining,
      over_budget: totalSpent > roundedBudget,
      items,
      unavailable_items,
    };
  }

  async getCustomerPreferences(ctx: ToolExecutionContext) {
    if (!ctx.userId) {
      return {
        authenticated: false,
        personalization_enabled: false,
        note: "Customer is browsing as a guest. Preferences are only available after login.",
      };
    }

    const prefs = await this.aiPreferencesService.getForUser(ctx.userId);
    if (!prefs.personalization_enabled) {
      return {
        authenticated: true,
        personalization_enabled: false,
        note: "Personalization is currently disabled by the customer.",
      };
    }

    return {
      authenticated: true,
      ...prefs,
    };
  }

  proposeSavePreference(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    if (!ctx.userId) {
      return {
        saved: false,
        requires_login: true,
        message: "Ask the customer to log in before saving shopping preferences.",
      };
    }

    const category = args.category;
    const value =
      typeof args.value === "string" ? args.value.trim().slice(0, 100) : "";
    const reason =
      typeof args.reason === "string"
        ? args.reason.trim().slice(0, 200)
        : "Personalize your future grocery recommendations.";

    if (
      category !== "preferred_brands" &&
      category !== "product_preferences" &&
      category !== "shopping_habits"
    ) {
      return { error: "Invalid preference category." };
    }
    if (!value) {
      return { error: "Preference value is required." };
    }

    ctx.pendingPreferenceAction = {
      id: `pref-${Date.now()}`,
      category,
      value,
      reason,
    };

    return {
      saved: false,
      requires_confirmation: true,
      proposal: ctx.pendingPreferenceAction,
      note: "Do NOT say the preference is already saved. Ask the customer to confirm via the Save Preference prompt.",
    };
  }

  async proposeCartAction(
    args: Record<string, unknown>,
    ctx: ToolExecutionContext,
  ) {
    const rawItems = Array.isArray(args.items) ? args.items : [];
    const note =
      typeof args.note === "string" ? args.note.trim().slice(0, 200) : undefined;

    const merged = new Map<string, number>();
    for (const entry of rawItems.slice(0, 20)) {
      if (!entry || typeof entry !== "object") continue;
      const obj = entry as Record<string, unknown>;
      const id = typeof obj.product_id === "string" ? obj.product_id.trim() : "";
      const qty = Math.floor(Number(obj.quantity ?? 1));
      if (!UUID_REGEX.test(id) || !Number.isFinite(qty) || qty < 1) continue;
      merged.set(id, Math.min(50, (merged.get(id) ?? 0) + qty));
    }

    if (merged.size === 0) {
      return { error: "No valid product IDs were provided for the cart proposal." };
    }

    const dbProducts = await this.productRepository.find({
      where: { id: In(Array.from(merged.keys())) },
      relations: ["category"],
    });

    const items: PendingCartProposal["items"] = [];
    const skipped: Array<{ product_id: string; reason: string }> = [];
    let estimatedTotal = 0;

    for (const [id, qty] of merged.entries()) {
      const row = dbProducts.find((p) => p.id === id);
      if (!row) {
        skipped.push({ product_id: id, reason: "Not found in catalog." });
        continue;
      }
      const verified = this.serializeProduct(row);
      if (verified.stock <= 0) {
        skipped.push({ product_id: id, reason: `${verified.name} is out of stock.` });
        continue;
      }

      const finalQty = Math.min(qty, verified.stock);
      const lineTotal = this.roundMoney(verified.price * finalQty);
      estimatedTotal = this.roundMoney(estimatedTotal + lineTotal);

      ctx.collectedProducts.set(verified.id, verified);
      items.push({ product: verified, quantity: finalQty, line_total: lineTotal });
    }

    if (items.length === 0) {
      return { error: "None of the requested products are currently available.", skipped };
    }

    ctx.pendingCartAction = {
      id: `cart-${Date.now()}`,
      items,
      estimated_total: estimatedTotal,
      note,
    };

    return {
      added_to_cart: false,
      requires_confirmation: true,
      proposal: ctx.pendingCartAction,
      skipped,
      note: "IMPORTANT: Do NOT claim items were already added. Ask the customer to review and confirm using the confirmation button.",
    };
  }

  serializeProduct(product: Product): VerifiedProduct {
    const stock = Number(product.stock ?? 0);
    const originalPrice = roundMoney(Math.max(0, Number(product.price) || 0));
    const discountPercentage = clampDiscountPercentage(
      product.discount_percentage,
    );
    const discountedPrice = calculateDiscountedUnitPrice(
      originalPrice,
      discountPercentage,
    );
    const savingsAmount = roundMoney(
      Math.max(0, originalPrice - discountedPrice),
    );
    return {
      id: product.id,
      name: product.name,
      brand: product.brand ?? null,
      description: product.description ?? null,
      image_url: product.image_url ?? null,
      price: discountedPrice,
      original_price: originalPrice,
      discount_percentage: discountPercentage,
      discounted_price: discountedPrice,
      savings_amount: savingsAmount,
      stock,
      unit: product.unit,
      in_stock: stock > 0,
      category: product.category
        ? { id: product.category.id, name: product.category.name }
        : null,
    };
  }

  private roundMoney(value: number): number {
    return roundMoney(Number(value));
  }
}
