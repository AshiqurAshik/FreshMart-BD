import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import { FoodPairingsService } from "./food-pairings.service";
import {
  CartPairingRecommendationsDto,
  CreateFoodPairingDto,
  UpdateFoodPairingDto,
} from "./dto/food-pairings.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

const bodyPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

@Controller("food-pairings")
export class FoodPairingsController {
  constructor(private readonly foodPairingsService: FoodPairingsService) {}

  // PUBLIC: Complementary product pairings for a product detail page
  @Get("product/:productId")
  async getForProduct(
    @Param("productId", new ParseUUIDPipe()) productId: string,
    @Query("limit") limit?: string,
  ) {
    const parsedLimit = limit ? Math.min(Math.max(1, Number(limit) || 6), 12) : 6;
    const pairings = await this.foodPairingsService.getPairingsForProduct(
      productId,
      parsedLimit,
    );
    return { pairings };
  }

  // PUBLIC: Complementary recommendations for items currently in a cart
  @Post("recommendations")
  async getCartRecommendations(
    @Body(bodyPipe) dto: CartPairingRecommendationsDto,
  ) {
    const pairings = await this.foodPairingsService.getRecommendationsForCart(
      dto.product_ids,
      dto.limit ?? 6,
    );
    return { pairings };
  }

  // ADMIN & SUPER ADMIN: Manage all pairings
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Get()
  async listAll() {
    const pairings = await this.foodPairingsService.listAll();
    return { pairings };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Post()
  async create(@Req() req: any, @Body(bodyPipe) dto: CreateFoodPairingDto) {
    return await this.foodPairingsService.create(dto, req.user?.user_id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Patch(":id")
  async update(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(bodyPipe) dto: UpdateFoodPairingDto,
  ) {
    return await this.foodPairingsService.update(id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("admin", "super_admin")
  @Delete(":id")
  async remove(@Param("id", new ParseUUIDPipe()) id: string) {
    return await this.foodPairingsService.remove(id);
  }
}
