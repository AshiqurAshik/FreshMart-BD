import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import { MealPlansService } from "./meal-plans.service";
import { CreateMealPlanDto, UpdateMealPlanDto } from "./dto/meal-plans.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

const bodyPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: false,
  transform: true,
});

@Controller("meal-plans")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("customer", "super_admin")
export class MealPlansController {
  constructor(private readonly mealPlansService: MealPlansService) {}

  @Post()
  async create(@Req() req: any, @Body(bodyPipe) dto: CreateMealPlanDto) {
    return await this.mealPlansService.create(req.user.user_id, dto);
  }

  @Get()
  async findAll(@Req() req: any) {
    return await this.mealPlansService.findAllForUser(req.user.user_id);
  }

  @Get(":id")
  async findOne(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return await this.mealPlansService.findOneForUser(id, req.user.user_id);
  }

  @Patch(":id")
  async update(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(bodyPipe) dto: UpdateMealPlanDto,
  ) {
    return await this.mealPlansService.updateForUser(
      id,
      req.user.user_id,
      dto,
    );
  }

  @Delete(":id")
  async remove(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    return await this.mealPlansService.removeForUser(id, req.user.user_id);
  }
}
