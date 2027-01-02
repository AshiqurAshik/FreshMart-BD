import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Order } from "./entities/orders.entity";
import { OrderCancellationRequest } from "./entities/order-cancellation-request.entity";
import { Cart } from "../carts/entities/carts.entity";
import { Product } from "../products/entities/products.entity";
import { User } from "../user/entities/user.entity";

import { OrdersController } from "./orders.controller";
import { PromoController } from "./promo.controller";
import { OrdersService } from "./orders.service";

import { UserModule } from "../user/user.module";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      OrderCancellationRequest,
      Cart,
      Product,
      User,
    ]),
    UserModule,
  ],
  controllers: [PromoController, OrdersController],
  providers: [OrdersService, JwtAuthGuard],
  exports: [OrdersService],
})
export class OrdersModule {}
