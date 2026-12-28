
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Category } from "./entities/category.entity";
import { CategoryController } from "./category.controller";
import { CategoryService } from "./category.service";
import { Product } from "../products/entities/products.entity";

import { UserModule } from "../user/user.module";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { UploadsModule } from "../uploads/uploads.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([Category, Product]),
    UserModule,
    UploadsModule,
  ],
  controllers: [CategoryController],
  providers: [CategoryService, JwtAuthGuard],
  exports: [CategoryService],
})
export class CategoryModule {}
