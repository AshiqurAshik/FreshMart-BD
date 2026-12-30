import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CustomerAiPreference } from "./entities/customer-ai-preference.entity";
import { OrdersService } from "../orders/orders.service";
import {
  ConfirmSavePreferenceDto,
  UpdateAiPreferencesDto,
} from "./dto/ai.dto";

const SENSITIVE_PATTERN =
  /\b(password|passwd|cvv|card\s*number|credit\s*card|bank\s*account|nid|passport|ssn|otp|pin\s*code|religion|medical|disease|diagnos|pregnant|salary|income|address|phone\s*number)\b/i;

function sanitizeList(values?: string[], maxItems = 20, maxLen = 100): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const cleaned: string[] = [];

  for (const raw of values) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim().slice(0, maxLen);
    if (!trimmed) continue;
    if (SENSITIVE_PATTERN.test(trimmed)) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(trimmed);
    if (cleaned.length >= maxItems) break;
  }

  return cleaned;
}

@Injectable()
export class AiPreferencesService {
  constructor(
    @InjectRepository(CustomerAiPreference)
    private readonly preferenceRepository: Repository<CustomerAiPreference>,
    private readonly ordersService: OrdersService,
  ) {}

  async getForUser(userId: string) {
    const existing = await this.preferenceRepository.findOne({
      where: { user_id: userId },
    });

    const base = existing ?? {
      user_id: userId,
      personalization_enabled: false,
      preferred_brands: [] as string[],
      product_preferences: [] as string[],
      shopping_habits: [] as string[],
      updated_at: null as Date | null,
    };

    const frequently_purchased = base.personalization_enabled
      ? await this.getFrequentlyPurchasedProducts(userId)
      : [];

    return {
      personalization_enabled: Boolean(base.personalization_enabled),
      preferred_brands: base.preferred_brands ?? [],
      product_preferences: base.product_preferences ?? [],
      shopping_habits: base.shopping_habits ?? [],
      frequently_purchased,
      updated_at: base.updated_at ?? null,
    };
  }

  async updateForUser(userId: string, dto: UpdateAiPreferencesDto) {
    let record = await this.preferenceRepository.findOne({
      where: { user_id: userId },
    });

    if (!record) {
      record = this.preferenceRepository.create({
        user_id: userId,
        personalization_enabled: false,
        preferred_brands: [],
        product_preferences: [],
        shopping_habits: [],
      });
    }

    if (dto.personalization_enabled !== undefined) {
      record.personalization_enabled = dto.personalization_enabled;
    }
    if (dto.preferred_brands !== undefined) {
      record.preferred_brands = sanitizeList(dto.preferred_brands, 20, 60);
    }
    if (dto.product_preferences !== undefined) {
      record.product_preferences = sanitizeList(dto.product_preferences, 30, 100);
    }
    if (dto.shopping_habits !== undefined) {
      record.shopping_habits = sanitizeList(dto.shopping_habits, 20, 120);
    }

    await this.preferenceRepository.save(record);
    return await this.getForUser(userId);
  }

  async confirmSavePreference(userId: string, dto: ConfirmSavePreferenceDto) {
    const cleaned = sanitizeList([dto.value], 1, 100);
    if (cleaned.length === 0) {
      return {
        saved: false,
        reason:
          "This preference could not be saved because it is empty or contains sensitive information.",
        preferences: await this.getForUser(userId),
      };
    }

    let record = await this.preferenceRepository.findOne({
      where: { user_id: userId },
    });

    if (!record) {
      record = this.preferenceRepository.create({
        user_id: userId,
        personalization_enabled: Boolean(dto.enable_personalization ?? true),
        preferred_brands: [],
        product_preferences: [],
        shopping_habits: [],
      });
    } else if (dto.enable_personalization) {
      record.personalization_enabled = true;
    }

    if (!record.personalization_enabled) {
      return {
        saved: false,
        reason:
          "Personalization is currently disabled. Enable it to save preferences.",
        preferences: await this.getForUser(userId),
      };
    }

    const current = Array.isArray(record[dto.category])
      ? record[dto.category]
      : [];
    record[dto.category] = sanitizeList([...current, cleaned[0]], 30, 120);
    await this.preferenceRepository.save(record);

    return {
      saved: true,
      preferences: await this.getForUser(userId),
    };
  }

  async deleteForUser(userId: string) {
    await this.preferenceRepository.delete({ user_id: userId });
    return {
      deleted: true,
      preferences: {
        personalization_enabled: false,
        preferred_brands: [],
        product_preferences: [],
        shopping_habits: [],
        frequently_purchased: [],
        updated_at: null,
      },
    };
  }

  private async getFrequentlyPurchasedProducts(userId: string) {
    try {
      const orders = await this.ordersService.getMyOrders(userId);
      const counts = new Map<
        string,
        { product_id: string; name: string; count: number }
      >();

      for (const order of orders) {
        if (order.order_status === "cancelled") continue;
        const items = Array.isArray(order.items) ? order.items : [];
        for (const item of items) {
          if (!item?.product_id || !item?.name) continue;
          const prev = counts.get(item.product_id);
          const qty = Math.max(1, Number(item.quantity || 1));
          if (prev) {
            prev.count += qty;
          } else {
            counts.set(item.product_id, {
              product_id: item.product_id,
              name: item.name,
              count: qty,
            });
          }
        }
      }

      return Array.from(counts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 8);
    } catch {
      return [];
    }
  }
}
