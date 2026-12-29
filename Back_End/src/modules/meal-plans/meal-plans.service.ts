import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { MealPlan } from "./entities/meal-plan.entity";
import { CreateMealPlanDto, UpdateMealPlanDto } from "./dto/meal-plans.dto";

@Injectable()
export class MealPlansService {
  constructor(
    @InjectRepository(MealPlan)
    private readonly mealPlanRepository: Repository<MealPlan>,
  ) {}

  async create(userId: string, dto: CreateMealPlanDto): Promise<MealPlan> {
    const plan = this.mealPlanRepository.create({
      user_id: userId,
      name: dto.name.trim(),
      start_date: dto.start_date,
      people_count: dto.people_count,
      preferences: dto.preferences ?? {},
      meals: dto.meals ?? {},
    });
    return await this.mealPlanRepository.save(plan);
  }

  async findAllForUser(userId: string): Promise<MealPlan[]> {
    return await this.mealPlanRepository.find({
      where: { user_id: userId },
      order: { updated_at: "DESC" },
    });
  }

  async findOneForUser(id: string, userId: string): Promise<MealPlan> {
    const plan = await this.mealPlanRepository.findOne({ where: { id } });

    if (!plan) {
      throw new NotFoundException("Meal plan not found");
    }

    if (plan.user_id !== userId) {
      throw new ForbiddenException("You do not have access to this meal plan");
    }

    return plan;
  }

  async updateForUser(
    id: string,
    userId: string,
    dto: UpdateMealPlanDto,
  ): Promise<MealPlan> {
    const plan = await this.findOneForUser(id, userId);

    if (dto.name !== undefined) plan.name = dto.name.trim();
    if (dto.start_date !== undefined) plan.start_date = dto.start_date;
    if (dto.people_count !== undefined) plan.people_count = dto.people_count;
    if (dto.preferences !== undefined) plan.preferences = dto.preferences;
    if (dto.meals !== undefined) plan.meals = dto.meals;

    return await this.mealPlanRepository.save(plan);
  }

  async removeForUser(
    id: string,
    userId: string,
  ): Promise<{ deleted: true; id: string }> {
    const plan = await this.findOneForUser(id, userId);
    await this.mealPlanRepository.remove(plan);
    return { deleted: true, id };
  }
}
