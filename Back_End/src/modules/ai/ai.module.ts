import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ThrottlerModule } from "@nestjs/throttler";
import { Product } from "../products/entities/products.entity";
import { Category } from "../category/entities/category.entity";
import { CustomerAiPreference } from "./entities/customer-ai-preference.entity";
import { AiController } from "./ai.controller";
import { AiService } from "./ai.service";
import { GeminiService } from "./gemini.service";
import { AiToolsService } from "./ai-tools.service";
import { AiPreferencesService } from "./ai-preferences.service";
import { OptionalJwtAuthGuard } from "./guards/optional-jwt-auth.guard";
import { FoodPairingsModule } from "../food-pairings/food-pairings.module";
import { CartsModule } from "../carts/carts.module";
import { OrdersModule } from "../orders/orders.module";
import { UserModule } from "../user/user.module";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, Category, CustomerAiPreference]),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 30 }]),
    FoodPairingsModule,
    CartsModule,
    OrdersModule,
    UserModule,
  ],
  controllers: [AiController],
  providers: [
    AiService,
    GeminiService,
    AiToolsService,
    AiPreferencesService,
    OptionalJwtAuthGuard,
    JwtAuthGuard,
  ],
  exports: [AiService],
})
export class AiModule {}
