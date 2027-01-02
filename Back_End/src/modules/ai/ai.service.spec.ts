import { BadRequestException, ConflictException } from "@nestjs/common";
import { Repository } from "typeorm";
import { AiToolsService } from "./ai-tools.service";
import { AiPreferencesService } from "./ai-preferences.service";
import { FoodPairingsService } from "../food-pairings/food-pairings.service";
import { Product } from "../products/entities/products.entity";
import { Category } from "../category/entities/category.entity";
import { CustomerAiPreference } from "./entities/customer-ai-preference.entity";
import { FoodPairing } from "../food-pairings/entities/food-pairing.entity";
import { OrdersService } from "../orders/orders.service";

const PROD_1 = "11111111-1111-4111-8111-111111111111";
const PROD_2 = "22222222-2222-4222-8222-222222222222";
const PROD_3 = "33333333-3333-4333-8333-333333333333";
const PROD_OUT = "44444444-4444-4444-8444-444444444444";

const MOCK_PRODUCTS: Product[] = [
  {
    id: PROD_1,
    name: "Premium Miniket Rice",
    category_id: "cat-rice",
    category: { id: "cat-rice", name: "Rice & Grains", products: [] },
    carts: [],
    brand: "FreshFarm",
    description: "5kg aged rice",
    image_url: null,
    price: 450,
    discount_percentage: 0,
    stock: 10,
    unit: "5kg",
  },
  {
    id: PROD_2,
    name: "Everyday Rice",
    category_id: "cat-rice",
    category: { id: "cat-rice", name: "Rice & Grains", products: [] },
    carts: [],
    brand: "ValueGrain",
    description: "Budget rice",
    image_url: null,
    price: 360,
    discount_percentage: 0,
    stock: 20,
    unit: "5kg",
  },
  {
    id: PROD_3,
    name: "Farm Milk",
    category_id: "cat-dairy",
    category: { id: "cat-dairy", name: "Dairy", products: [] },
    carts: [],
    brand: "Aarong",
    description: "Fresh milk",
    image_url: null,
    price: 100,
    discount_percentage: 25,
    stock: 3,
    unit: "1L",
  },
  {
    id: PROD_OUT,
    name: "Out of Stock Pasta",
    category_id: "cat-pasta",
    category: { id: "cat-pasta", name: "Pasta", products: [] },
    carts: [],
    brand: "Italiano",
    description: "Penne",
    image_url: null,
    price: 180,
    discount_percentage: 50,
    stock: 0,
    unit: "500g",
  },
];

function createProductRepoMock() {
  return {
    findOne: jest.fn(async (opts: any) => {
      return MOCK_PRODUCTS.find((p) => p.id === opts?.where?.id) ?? null;
    }),
    find: jest.fn(async (opts: any) => {
      const idFilter = opts?.where?.id?._value;
      if (Array.isArray(idFilter)) {
        return MOCK_PRODUCTS.filter((p) => idFilter.includes(p.id));
      }
      const catFilter = opts?.where?.category_id?._value;
      if (Array.isArray(catFilter)) {
        return MOCK_PRODUCTS.filter((p) => catFilter.includes(p.category_id)).sort(
          (a, b) => Number(a.price) - Number(b.price),
        );
      }
      return MOCK_PRODUCTS;
    }),
  } as unknown as Repository<Product>;
}

describe("FreshMart AI - Tools & Validation", () => {
  it("calculates grocery budget accurately from live DB prices, clamps stock, and suggests cheaper alternative", async () => {
    const tools = new AiToolsService(
      createProductRepoMock(),
      {} as Repository<Category>,
      {} as FoodPairingsService,
      {} as AiPreferencesService,
    );
    const ctx = tools.createExecutionContext("user-1");

    const result = (await tools.calculateGroceryBudget(
      {
        budget: 1000,
        items: [
          { product_id: PROD_1, quantity: 1 },
          { product_id: PROD_3, quantity: 5 }, // clamped to stock 3
          { product_id: PROD_OUT, quantity: 1 }, // excluded as out of stock
        ],
      },
      ctx,
    )) as any;

    expect(result.budget).toBe(1000);
    expect(result.total_spent).toBe(450 + 225); // 450 + (75 * 3) = 675 (25% off 100 = 75)
    expect(result.remaining_budget).toBe(325);
    expect(result.over_budget).toBe(false);
    expect(result.items).toHaveLength(2);
    expect(result.items[0].cheaper_alternative?.id).toBe(PROD_2);
    expect(result.unavailable_items).toHaveLength(1);
  });

  it("blocks disallowed tool names", async () => {
    const tools = new AiToolsService(
      createProductRepoMock(),
      {} as Repository<Category>,
      {} as FoodPairingsService,
      {} as AiPreferencesService,
    );
    const ctx = tools.createExecutionContext(null);
    const result = (await tools.executeTool("execute_raw_sql", {}, ctx)) as any;
    expect(result.error).toContain("not allowed");
  });

  it("requires explicit confirmation for cart actions and never claims added", async () => {
    const tools = new AiToolsService(
      createProductRepoMock(),
      {} as Repository<Category>,
      {} as FoodPairingsService,
      {} as AiPreferencesService,
    );
    const ctx = tools.createExecutionContext("user-1");
    const result = (await tools.proposeCartAction(
      { items: [{ product_id: PROD_3, quantity: 2 }] },
      ctx,
    )) as any;

    expect(result.added_to_cart).toBe(false);
    expect(result.requires_confirmation).toBe(true);
    expect(result.proposal.estimated_total).toBe(150); // 2 * 75 (25% off 100)
    expect(ctx.pendingCartAction).not.toBeNull();
  });

  it("serializes discounted products accurately and executes get_discounted_products with filtering and sorting", async () => {
    const queryCalls: Array<{ method: string; args: unknown[] }> = [];
    const mockQb = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      andWhere: jest.fn(function (this: any, ...args: unknown[]) {
        queryCalls.push({ method: "andWhere", args });
        return this;
      }),
      orderBy: jest.fn(function (this: any, ...args: unknown[]) {
        queryCalls.push({ method: "orderBy", args });
        return this;
      }),
      addSelect: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(async () => [MOCK_PRODUCTS[2]]), // Farm Milk (25% off 100 => 75)
    };
    const repo = {
      createQueryBuilder: jest.fn(() => mockQb),
    } as unknown as Repository<Product>;

    const tools = new AiToolsService(
      repo,
      {} as Repository<Category>,
      {} as FoodPairingsService,
      {} as AiPreferencesService,
    );
    const ctx = tools.createExecutionContext("user-1");

    const result = (await tools.executeTool(
      "get_discounted_products",
      {
        category: "Dairy",
        max_price: 100,
        min_discount: 20,
        sort_by: "highest_discount",
      },
      ctx,
    )) as any;

    expect(result.count).toBe(1);
    expect(result.products[0]).toMatchObject({
      id: PROD_3,
      original_price: 100,
      discount_percentage: 25,
      discounted_price: 75,
      savings_amount: 25,
      price: 75,
      in_stock: true,
    });
    expect(
      queryCalls.some(
        (c) =>
          c.method === "andWhere" &&
          String(c.args[0]).includes("discount_percentage, 0) > 0"),
      ),
    ).toBe(true);
    expect(
      queryCalls.some(
        (c) =>
          c.method === "orderBy" &&
          String(c.args[0]).includes("discount_percentage"),
      ),
    ).toBe(true);
  });

  it("refuses to propose saving preferences for guest users", () => {
    const tools = new AiToolsService(
      createProductRepoMock(),
      {} as Repository<Category>,
      {} as FoodPairingsService,
      {} as AiPreferencesService,
    );
    const ctx = tools.createExecutionContext(null);
    const result = tools.proposeSavePreference(
      { category: "preferred_brands", value: "Aarong" },
      ctx,
    ) as any;

    expect(result.saved).toBe(false);
    expect(result.requires_login).toBe(true);
  });
});

describe("FreshMart AI - Personal Shopping Memory Privacy", () => {
  it("isolates preferences per user, blocks sensitive values, and defaults personalization to false", async () => {
    const store = new Map<string, CustomerAiPreference>();
    const prefRepo = {
      findOne: jest.fn(async (opts: any) => store.get(opts?.where?.user_id) ?? null),
      create: jest.fn((data: any) => ({ ...data })),
      save: jest.fn(async (rec: CustomerAiPreference) => {
        store.set(rec.user_id, { ...rec });
        return rec;
      }),
      delete: jest.fn(async (opts: any) => {
        store.delete(opts?.user_id);
      }),
    } as unknown as Repository<CustomerAiPreference>;

    const ordersService = {
      getMyOrders: jest.fn(async () => []),
    } as unknown as OrdersService;

    const service = new AiPreferencesService(prefRepo, ordersService);

    // Defaults to opt-out
    const initial = await service.getForUser("user-a");
    expect(initial.personalization_enabled).toBe(false);

    // Rejects sensitive data
    const sensitive = await service.confirmSavePreference("user-a", {
      category: "shopping_habits",
      value: "my credit card number is 4111",
      enable_personalization: true,
    });
    expect(sensitive.saved).toBe(false);

    // Saves valid preference isolated to user-a
    const valid = await service.confirmSavePreference("user-a", {
      category: "preferred_brands",
      value: "Aarong",
      enable_personalization: true,
    });
    expect(valid.saved).toBe(true);
    expect((await service.getForUser("user-a")).preferred_brands).toEqual(["Aarong"]);
    expect((await service.getForUser("user-b")).preferred_brands).toEqual([]);
  });
});

describe("FoodPairingsService - Validation", () => {
  it("blocks self-pairing and duplicate pairings", async () => {
    const pairingRepo = {
      findOne: jest.fn(async () => ({ id: "existing" })),
      create: jest.fn((d: any) => d),
      save: jest.fn(async (d: any) => d),
    } as unknown as Repository<FoodPairing>;

    const service = new FoodPairingsService(
      pairingRepo,
      createProductRepoMock(),
    );

    await expect(
      service.create({
        primary_product_id: PROD_1,
        paired_product_id: PROD_1,
        pairing_category: "complement",
        reason: "Self pair test",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.create({
        primary_product_id: PROD_1,
        paired_product_id: PROD_3,
        pairing_category: "dairy",
        reason: "Duplicate test",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
