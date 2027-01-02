import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Cart } from "./entities/carts.entity";
import { Product } from "../products/entities/products.entity";
import { User } from "../user/entities/user.entity";
import { AddToCartDto, UpdateCartDto } from "./dto/carts.dto";
import { calculateLinePricing, roundMoney } from "../orders/discount.util";

@Injectable()
export class CartsService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async getCart(userId: string) {
    try {
      const items = await this.cartRepository.find({
        where: { user: { id: userId } },
        relations: ["product"],
      });
      return this.calculateTotals(items);
    } catch (error) {
      throw error;
    }
  }

  async addToCart(userId: string, dto: AddToCartDto) {
    try {
      const product = await this.productRepository.findOne({
        where: { id: dto.product_id },
      });
      if (!product) {
        throw new NotFoundException("Product not found");
      }
      if (product.stock < dto.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${product.name}. Only ${product.stock} left.`,
        );
      }

      const existingItem = await this.cartRepository.findOne({
        where: {
          user: { id: userId },
          product: { id: dto.product_id },
        },
      });

      if (existingItem) {
        const newQuantity = existingItem.quantity + dto.quantity;
        if (product.stock < newQuantity) {
          throw new BadRequestException(
            `Insufficient stock for ${product.name}. Only ${product.stock} left.`,
          );
        }
        existingItem.quantity = newQuantity;
        existingItem.price = product.price;
        return await this.cartRepository.save(existingItem);
      }

      const cartItem = this.cartRepository.create({
        user: { id: userId } as User,
        product,
        product_name: product.name,
        image_url: product.image_url ?? undefined,
        brand: product.brand,
        price: product.price,
        quantity: dto.quantity,
      });
      const response = await this.cartRepository.save(cartItem);
      return response;
    } catch (error) {
      throw error;
    }
  }

  async updateCartItem(userId: string, id: string, dto: UpdateCartDto) {
    try {
      const cartItem = await this.cartRepository.findOne({
        where: { id: id, user: { id: userId } },
        relations: ["product"],
      });
      if (!cartItem) {
        throw new NotFoundException("Cart item not found");
      }
      if (cartItem.product.stock < dto.quantity) {
        throw new BadRequestException(
          `Insufficient stock for ${cartItem.product_name}. Only ${cartItem.product.stock} left.`,
        );
      }
      Object.assign(cartItem, dto);
      const { id: uid, ...rest } = cartItem;
      return await this.cartRepository.update({ id: id }, rest);
    } catch (error) {
      throw error;
    }
  }

  async removeCartItem(userId: string, id: string) {
    try {
      const cartItem = await this.cartRepository.findOne({
        where: { id: id, user: { id: userId } },
      });
      if (!cartItem) {
        throw new NotFoundException("Cart item not found");
      }
      return await this.cartRepository.delete({ id: id });
    } catch (error) {
      throw error;
    }
  }

  async clearCart(userId: string) {
    try {
      return await this.cartRepository.delete({ user: { id: userId } });
    } catch (error) {
      throw error;
    }
  }

  private calculateTotals(items: Cart[]) {
    let original_subtotal = 0;
    let product_discount_total = 0;
    let discounted_subtotal = 0;

    const cart_items = items.map((item) => {
      const { product, ...rest } = item;
      const catalogPrice = product ? Number(product.price) : Number(item.price);
      const discountPercentage = product
        ? Number(product.discount_percentage ?? 0)
        : 0;
      const pricing = calculateLinePricing(
        catalogPrice,
        discountPercentage,
        item.quantity,
      );

      original_subtotal = roundMoney(
        original_subtotal + pricing.original_line_total,
      );
      product_discount_total = roundMoney(
        product_discount_total + pricing.line_discount_amount,
      );
      discounted_subtotal = roundMoney(
        discounted_subtotal + pricing.discounted_line_total,
      );

      return {
        ...rest,
        product_id: product?.id ?? null,
        original_price: pricing.original_price,
        discount_percentage: pricing.discount_percentage,
        discounted_price: pricing.discounted_price,
        discount_amount: pricing.line_discount_amount,
        original_line_total: pricing.original_line_total,
        price: pricing.discounted_price,
        line_total: pricing.discounted_line_total,
      };
    });

    return {
      cart_items,
      subtotal: discounted_subtotal,
      original_subtotal,
      product_discount_total,
      discounted_subtotal,
      item_count: items.length,
    };
  }
}