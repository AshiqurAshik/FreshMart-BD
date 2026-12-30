import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FoodPairing } from "./entities/food-pairing.entity";
import { Product } from "../products/entities/products.entity";
import { FoodPairingsController } from "./food-pairings.controller";
import { FoodPairingsService } from "./food-pairings.service";
import { UserModule } from "../user/user.module";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@Module({
  imports: [TypeOrmModule.forFeature([FoodPairing, Product]), UserModule],
  controllers: [FoodPairingsController],
  providers: [FoodPairingsService, JwtAuthGuard],
  exports: [FoodPairingsService],
})
export class FoodPairingsModule {}
