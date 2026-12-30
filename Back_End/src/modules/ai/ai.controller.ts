import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Req,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import { Throttle, ThrottlerGuard } from "@nestjs/throttler";
import { AiService } from "./ai.service";
import { AiPreferencesService } from "./ai-preferences.service";
import {
  AiChatRequestDto,
  ConfirmCartActionDto,
  ConfirmSavePreferenceDto,
  RecalculateBudgetDto,
  UpdateAiPreferencesDto,
} from "./dto/ai.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";
import { OptionalJwtAuthGuard } from "./guards/optional-jwt-auth.guard";

const bodyPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

@Controller("ai")
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly aiPreferencesService: AiPreferencesService,
  ) {}

  @Get("status")
  getStatus() {
    return this.aiService.getStatus();
  }

  // Scoped rate limit: max 20 chat requests per minute per client
  @UseGuards(ThrottlerGuard, OptionalJwtAuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @Post("chat")
  async chat(@Req() req: any, @Body(bodyPipe) dto: AiChatRequestDto) {
    const userId = req.user?.user_id ?? null;
    return await this.aiService.chat(dto, userId);
  }

  // Deterministic server-side budget recalculation
  @Post("budget/recalculate")
  async recalculateBudget(@Body(bodyPipe) dto: RecalculateBudgetDto) {
    return await this.aiService.recalculateBudget(dto);
  }

  // Authenticated customer confirmation to add proposed products to cart
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("customer", "super_admin")
  @Post("cart/confirm")
  async confirmCartAction(
    @Req() req: any,
    @Body(bodyPipe) dto: ConfirmCartActionDto,
  ) {
    return await this.aiService.confirmCartAction(req.user.user_id, dto);
  }

  // Opt-in Personal Shopping Memory (strictly isolated per authenticated customer)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("customer", "super_admin")
  @Get("preferences")
  async getPreferences(@Req() req: any) {
    return await this.aiPreferencesService.getForUser(req.user.user_id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("customer", "super_admin")
  @Patch("preferences")
  async updatePreferences(
    @Req() req: any,
    @Body(bodyPipe) dto: UpdateAiPreferencesDto,
  ) {
    return await this.aiPreferencesService.updateForUser(req.user.user_id, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("customer", "super_admin")
  @Post("preferences/confirm")
  async confirmSavePreference(
    @Req() req: any,
    @Body(bodyPipe) dto: ConfirmSavePreferenceDto,
  ) {
    return await this.aiPreferencesService.confirmSavePreference(
      req.user.user_id,
      dto,
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("customer", "super_admin")
  @Delete("preferences")
  async deletePreferences(@Req() req: any) {
    return await this.aiPreferencesService.deleteForUser(req.user.user_id);
  }
}
