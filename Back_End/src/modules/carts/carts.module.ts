import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Cart } from "./entities/carts.entity";
import { Product } from "../products/entities/products.entity";
import { CartsController } from "./carts.controller";
import { CartsService } from "./carts.service";

import { UserModule } from "../user/user.module";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@Module({
  imports: [TypeOrmModule.forFeature([Cart, Product]), UserModule],
  controllers: [CartsController],
  providers: [CartsService, JwtAuthGuard],
  exports: [CartsService],
})
export class CartsModule {}
