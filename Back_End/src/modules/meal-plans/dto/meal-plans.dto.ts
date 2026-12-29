import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import {
  MealPlanPreferences,
  StoredMealRecipe,
} from "../entities/meal-plan.entity";

export class CreateMealPlanDto {
  @IsString()
  @IsNotEmpty({ message: "Plan name is required" })
  @MaxLength(120)
  name!: string;

  @IsDateString({}, { message: "start_date must be a valid YYYY-MM-DD date" })
  start_date!: string;

  @IsInt()
  @Min(1)
  @Max(12)
  people_count!: number;

  @IsOptional()
  @IsObject()
  preferences?: MealPlanPreferences;

  @IsObject()
  meals!: Record<string, StoredMealRecipe>;
}

export class UpdateMealPlanDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty({ message: "Plan name cannot be empty" })
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsDateString({}, { message: "start_date must be a valid YYYY-MM-DD date" })
  start_date?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  people_count?: number;

  @IsOptional()
  @IsObject()
  preferences?: MealPlanPreferences;

  @IsOptional()
  @IsObject()
  meals?: Record<string, StoredMealRecipe>;
}
