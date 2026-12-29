import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, Repository } from "typeorm";
import { ShoppingList } from "./entities/shopping-list.entity";
import { ShoppingListItem } from "./entities/shopping-list-item.entity";
import { Product } from "../products/entities/products.entity";
import {
  AddShoppingListItemDto,
  BulkAddShoppingListItemsDto,
  CreateShoppingListDto,
  UpdateShoppingListDto,
  UpdateShoppingListItemDto,
} from "./dto/shopping-lists.dto";

@Injectable()
export class ShoppingListsService {
  constructor(
    @InjectRepository(ShoppingList)
    private readonly listRepo: Repository<ShoppingList>,
    @InjectRepository(ShoppingListItem)
    private readonly itemRepo: Repository<ShoppingListItem>,
    @InjectRepository(Product)
    private readonly productRepo: Repository<Product>,
    private readonly dataSource: DataSource,
  ) {}

  private normalizeName(name: string): string {
    return name.trim().toLowerCase();
  }

  private async verifyOwnedList(
    listId: string,
    userId: string,
  ): Promise<ShoppingList> {
    const list = await this.listRepo.findOne({
      where: { id: listId, user_id: userId },
    });
    if (!list) {
      throw new NotFoundException("Shopping list not found.");
    }
    return list;
  }

  async create(
    userId: string,
    dto: CreateShoppingListDto,
  ): Promise<ShoppingList> {
    const list = this.listRepo.create({
      user_id: userId,
      name: dto.name.trim(),
    });
    const saved = await this.listRepo.save(list);
    return { ...saved, items: [] };
  }

  async findAllForUser(userId: string) {
    const lists = await this.listRepo.find({
      where: { user_id: userId },
      relations: { items: { product: true } },
      order: { updated_at: "DESC", items: { created_at: "DESC" } },
    });
    return lists;
  }

  async findOneForUser(listId: string, userId: string) {
    const list = await this.listRepo.findOne({
      where: { id: listId, user_id: userId },
      relations: { items: { product: true } },
      order: { items: { created_at: "DESC" } },
    });
    if (!list) {
      throw new NotFoundException("Shopping list not found.");
    }
    return list;
  }

  async updateForUser(
    listId: string,
    userId: string,
    dto: UpdateShoppingListDto,
  ) {
    const list = await this.verifyOwnedList(listId, userId);
    if (dto.name !== undefined) {
      list.name = dto.name.trim();
    }
    await this.listRepo.save(list);
    return this.findOneForUser(listId, userId);
  }

  async removeForUser(listId: string, userId: string) {
    const list = await this.verifyOwnedList(listId, userId);
    await this.listRepo.remove(list);
    return { deleted: true, id: listId };
  }

  async addItemForUser(
    listId: string,
    userId: string,
    dto: AddShoppingListItemDto,
  ) {
    await this.verifyOwnedList(listId, userId);

    let productId: string | null = null;
    if (dto.product_id) {
      const product = await this.productRepo.findOne({
        where: { id: dto.product_id },
      });
      if (product) {
        productId = product.id;
      }
    }

    const existingItems = await this.itemRepo.find({
      where: { shopping_list_id: listId },
    });
    const normNew = this.normalizeName(dto.item_name);
    const duplicate = existingItems.find(
      (i) =>
        (productId && i.product_id === productId) ||
        this.normalizeName(i.item_name) === normNew,
    );
    if (duplicate) {
      throw new ConflictException(
        `"${dto.item_name.trim()}" is already in this shopping list.`,
      );
    }

    const item = this.itemRepo.create({
      shopping_list_id: listId,
      product_id: productId,
      item_name: dto.item_name.trim(),
      quantity: dto.quantity !== undefined ? Number(dto.quantity) : 1,
      unit: dto.unit?.trim() || null,
      is_completed: Boolean(dto.is_completed),
      notes: dto.notes?.trim() || null,
    });

    const saved = await this.itemRepo.save(item);
    await this.listRepo.update({ id: listId }, { updated_at: new Date() });

    return this.itemRepo.findOne({
      where: { id: saved.id },
      relations: { product: true },
    });
  }

  async bulkAddItemsForUser(
    listId: string,
    userId: string,
    dto: BulkAddShoppingListItemsDto,
  ) {
    await this.verifyOwnedList(listId, userId);

    return this.dataSource.transaction(async (manager) => {
      const itemRepo = manager.getRepository(ShoppingListItem);
      const listRepo = manager.getRepository(ShoppingList);
      const productRepo = manager.getRepository(Product);

      const existing = await itemRepo.find({
        where: { shopping_list_id: listId },
      });
      const existingNames = new Set(
        existing.map((i) => this.normalizeName(i.item_name)),
      );
      const existingProductIds = new Set(
        existing
          .map((i) => i.product_id)
          .filter((id): id is string => Boolean(id)),
      );

      let addedCount = 0;
      let skippedCount = 0;

      for (const entry of dto.items) {
        const trimmedName = entry.item_name?.trim();
        if (!trimmedName) continue;

        let validProductId: string | null = null;
        if (entry.product_id) {
          const found = await productRepo.findOne({
            where: { id: entry.product_id },
            select: ["id"],
          });
          if (found) validProductId = found.id;
        }

        const norm = this.normalizeName(trimmedName);
        if (
          existingNames.has(norm) ||
          (validProductId && existingProductIds.has(validProductId))
        ) {
          skippedCount += 1;
          continue;
        }

        const created = itemRepo.create({
          shopping_list_id: listId,
          product_id: validProductId,
          item_name: trimmedName,
          quantity: entry.quantity !== undefined ? Number(entry.quantity) : 1,
          unit: entry.unit?.trim() || null,
          is_completed: Boolean(entry.is_completed),
          notes: entry.notes?.trim() || null,
        });
        await itemRepo.save(created);
        existingNames.add(norm);
        if (validProductId) existingProductIds.add(validProductId);
        addedCount += 1;
      }

      if (addedCount > 0) {
        await listRepo.update({ id: listId }, { updated_at: new Date() });
      }

      const updatedList = await listRepo.findOne({
        where: { id: listId, user_id: userId },
        relations: { items: { product: true } },
        order: { items: { created_at: "DESC" } },
      });

      return {
        added: addedCount,
        skipped: skippedCount,
        list: updatedList,
      };
    });
  }

  async updateItemForUser(
    listId: string,
    itemId: string,
    userId: string,
    dto: UpdateShoppingListItemDto,
  ) {
    await this.verifyOwnedList(listId, userId);

    const item = await this.itemRepo.findOne({
      where: { id: itemId, shopping_list_id: listId },
    });
    if (!item) {
      throw new NotFoundException("Shopping list item not found.");
    }

    if (dto.item_name !== undefined) {
      item.item_name = dto.item_name.trim();
    }
    if (dto.quantity !== undefined) {
      item.quantity = Number(dto.quantity);
    }
    if (dto.unit !== undefined) {
      item.unit = dto.unit ? dto.unit.trim() : null;
    }
    if (dto.is_completed !== undefined) {
      item.is_completed = Boolean(dto.is_completed);
    }
    if (dto.notes !== undefined) {
      item.notes = dto.notes ? dto.notes.trim() : null;
    }

    await this.itemRepo.save(item);
    await this.listRepo.update({ id: listId }, { updated_at: new Date() });

    return this.itemRepo.findOne({
      where: { id: item.id },
      relations: { product: true },
    });
  }

  async removeItemForUser(listId: string, itemId: string, userId: string) {
    await this.verifyOwnedList(listId, userId);

    const item = await this.itemRepo.findOne({
      where: { id: itemId, shopping_list_id: listId },
    });
    if (!item) {
      throw new NotFoundException("Shopping list item not found.");
    }

    await this.itemRepo.remove(item);
    await this.listRepo.update({ id: listId }, { updated_at: new Date() });

    return { deleted: true, id: itemId };
  }
}
