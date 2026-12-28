import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Product } from "./entities/products.entity";
import { Category } from "../category/entities/category.entity";

import { ProductController } from "./products.controller";
import { ProductService } from "./products.service";

import { UserModule } from "../user/user.module";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { UploadsModule } from "../uploads/uploads.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Category]),
    UserModule,
    UploadsModule,
  ],

  controllers: [ProductController],

  providers: [ProductService, JwtAuthGuard],

  exports: [ProductService],
})
export class ProductModule {}
