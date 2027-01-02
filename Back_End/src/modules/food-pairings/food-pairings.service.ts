import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { FoodPairing } from "./entities/food-pairing.entity";
import { Product } from "../products/entities/products.entity";
import {
  calculateDiscountedUnitPrice,
  clampDiscountPercentage,
  roundMoney,
} from "../orders/discount.util";
import {
  CreateFoodPairingDto,
  UpdateFoodPairingDto,
} from "./dto/food-pairings.dto";

export interface PublicPairingProduct {
  pairing_id: string;
  pairing_category: string;
  reason: string;
  priority: number;
  product: {
    id: string;
    name: string;
    brand: string | null;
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
  };
}

@Injectable()
export class FoodPairingsService {
  constructor(
    @InjectRepository(FoodPairing)
    private readonly pairingRepository: Repository<FoodPairing>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async listAll() {
    const rows = await this.pairingRepository.find({
      relations: [
        "primary_product",
        "primary_product.category",
        "paired_product",
        "paired_product.category",
      ],
      order: { priority: "DESC", created_at: "DESC" },
    });

    return rows.map((row) => this.serializeAdmin(row));
  }

  async create(dto: CreateFoodPairingDto, adminUserId?: string) {
    if (dto.primary_product_id === dto.paired_product_id) {
      throw new BadRequestException("A product cannot be paired with itself.");
    }

    const [primary, paired] = await Promise.all([
      this.productRepository.findOne({ where: { id: dto.primary_product_id } }),
      this.productRepository.findOne({ where: { id: dto.paired_product_id } }),
    ]);

    if (!primary) {
      throw new NotFoundException("Primary product not found.");
    }
    if (!paired) {
      throw new NotFoundException("Paired product not found.");
    }

    const existing = await this.pairingRepository.findOne({
      where: {
        primary_product_id: dto.primary_product_id,
        paired_product_id: dto.paired_product_id,
      },
    });
    if (existing) {
      throw new ConflictException("This product pairing already exists.");
    }

    const entity = this.pairingRepository.create({
      primary_product_id: dto.primary_product_id,
      paired_product_id: dto.paired_product_id,
      pairing_category: dto.pairing_category,
      reason: dto.reason,
      priority: dto.priority ?? 0,
      is_active: dto.is_active ?? true,
      created_by: adminUserId ?? null,
    });

    const saved = await this.pairingRepository.save(entity);
    const full = await this.pairingRepository.findOne({
      where: { id: saved.id },
      relations: [
        "primary_product",
        "primary_product.category",
        "paired_product",
        "paired_product.category",
      ],
    });

    return full ? this.serializeAdmin(full) : saved;
  }

  async update(id: string, dto: UpdateFoodPairingDto) {
    const pairing = await this.pairingRepository.findOne({ where: { id } });
    if (!pairing) {
      throw new NotFoundException("Food pairing not found.");
    }

    if (dto.pairing_category !== undefined) {
      pairing.pairing_category = dto.pairing_category;
    }
    if (dto.reason !== undefined) {
      pairing.reason = dto.reason;
    }
    if (dto.priority !== undefined) {
      pairing.priority = dto.priority;
    }
    if (dto.is_active !== undefined) {
      pairing.is_active = dto.is_active;
    }

    await this.pairingRepository.save(pairing);

    const updated = await this.pairingRepository.findOne({
      where: { id },
      relations: [
        "primary_product",
        "primary_product.category",
        "paired_product",
        "paired_product.category",
      ],
    });

    return updated ? this.serializeAdmin(updated) : pairing;
  }

  async remove(id: string) {
    const pairing = await this.pairingRepository.findOne({ where: { id } });
    if (!pairing) {
      throw new NotFoundException("Food pairing not found.");
    }
    await this.pairingRepository.delete({ id });
    return { deleted: true, id };
  }

  async getPairingsForProduct(
    productId: string,
    limit = 6,
  ): Promise<PublicPairingProduct[]> {
    const rows = await this.pairingRepository.find({
      where: { primary_product_id: productId, is_active: true },
      relations: ["paired_product", "paired_product.category"],
      order: { priority: "DESC", created_at: "DESC" },
    });

    return rows
      .filter((row) => row.paired_product && Number(row.paired_product.stock) > 0)
      .slice(0, Math.min(Math.max(1, limit), 12))
      .map((row) => this.serializePublic(row));
  }

  async getRecommendationsForCart(
    productIds: string[],
    limit = 6,
  ): Promise<PublicPairingProduct[]> {
    const uniqueIds = Array.from(new Set(productIds.filter(Boolean)));
    if (uniqueIds.length === 0) return [];

    const rows = await this.pairingRepository.find({
      where: {
        primary_product_id: In(uniqueIds),
        is_active: true,
      },
      relations: ["paired_product", "paired_product.category"],
      order: { priority: "DESC", created_at: "DESC" },
    });

    const excluded = new Set(uniqueIds);
    const seen = new Set<string>();
    const results: PublicPairingProduct[] = [];

    for (const row of rows) {
      const target = row.paired_product;
      if (!target) continue;
      if (excluded.has(target.id) || seen.has(target.id)) continue;
      if (Number(target.stock) <= 0) continue;

      seen.add(target.id);
      results.push(this.serializePublic(row));

      if (results.length >= Math.min(Math.max(1, limit), 12)) {
        break;
      }
    }

    return results;
  }

  async findPairingsByProductName(
    query: string,
    limit = 8,
  ): Promise<PublicPairingProduct[]> {
    const term = query.trim();
    if (!term) return [];

    const safeLimit = Math.min(Math.max(1, limit), 12);
    const rows = await this.pairingRepository
      .createQueryBuilder("fp")
      .innerJoinAndSelect("fp.primary_product", "primary")
      .innerJoinAndSelect("fp.paired_product", "paired")
      .leftJoinAndSelect("paired.category", "pairedCategory")
      .where("fp.is_active = :active", { active: true })
      .andWhere("paired.stock > 0")
      .andWhere(
        "(LOWER(primary.name) LIKE :q OR LOWER(COALESCE(primary.description, '')) LIKE :q OR LOWER(fp.pairing_category) LIKE :q)",
        { q: `%${term.toLowerCase()}%` },
      )
      .orderBy("fp.priority", "DESC")
      .addOrderBy("fp.created_at", "DESC")
      .take(safeLimit)
      .getMany();

    const seen = new Set<string>();
    const unique: PublicPairingProduct[] = [];
    for (const row of rows) {
      if (!row.paired_product || seen.has(row.paired_product.id)) continue;
      seen.add(row.paired_product.id);
      unique.push(this.serializePublic(row));
    }
    return unique;
  }

  private serializePublic(row: FoodPairing): PublicPairingProduct {
    const p = row.paired_product;
    const stock = Number(p.stock ?? 0);
    const originalPrice = roundMoney(Math.max(0, Number(p.price) || 0));
    const discountPercentage = clampDiscountPercentage(p.discount_percentage);
    const discountedPrice = calculateDiscountedUnitPrice(
      originalPrice,
      discountPercentage,
    );
    const savingsAmount = roundMoney(
      Math.max(0, originalPrice - discountedPrice),
    );
    return {
      pairing_id: row.id,
      pairing_category: row.pairing_category,
      reason: row.reason,
      priority: row.priority,
      product: {
        id: p.id,
        name: p.name,
        brand: p.brand ?? null,
        image_url: p.image_url ?? null,
        price: discountedPrice,
        original_price: originalPrice,
        discount_percentage: discountPercentage,
        discounted_price: discountedPrice,
        savings_amount: savingsAmount,
        stock,
        unit: p.unit,
        in_stock: stock > 0,
        category: p.category
          ? { id: p.category.id, name: p.category.name }
          : null,
      },
    };
  }

  private serializeAdmin(row: FoodPairing) {
    return {
      id: row.id,
      primary_product_id: row.primary_product_id,
      paired_product_id: row.paired_product_id,
      pairing_category: row.pairing_category,
      reason: row.reason,
      priority: row.priority,
      is_active: row.is_active,
      created_by: row.created_by,
      created_at: row.created_at,
      updated_at: row.updated_at,
      primary_product: row.primary_product
        ? {
            id: row.primary_product.id,
            name: row.primary_product.name,
            image_url: row.primary_product.image_url ?? null,
            price: Number(row.primary_product.price),
            stock: Number(row.primary_product.stock),
            unit: row.primary_product.unit,
            category: row.primary_product.category?.name ?? null,
          }
        : null,
      paired_product: row.paired_product
        ? {
            id: row.paired_product.id,
            name: row.paired_product.name,
            image_url: row.paired_product.image_url ?? null,
            price: Number(row.paired_product.price),
            stock: Number(row.paired_product.stock),
            unit: row.paired_product.unit,
            category: row.paired_product.category?.name ?? null,
          }
        : null,
    };
  }
}
