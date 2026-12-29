import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "../../user/entities/user.entity";

export interface MealPlanPreferences {
  cuisine?: string;
  diet?: string;
  excluded_ingredients?: string[];
  selected_meals?: string[];
}

export interface StoredMealRecipe {
  id: string;
  title: string;
  description?: string;
  image?: string;
  totalTime?: string;
  prepTime?: string;
  cookTime?: string;
  servings?: number | string;
}

@Entity({ name: "meal_plans" })
export class MealPlan {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @Column({ type: "varchar", length: 120 })
  name!: string;

  @Column({ type: "date" })
  start_date!: string;

  @Column({ type: "int", default: 2 })
  people_count!: number;

  @Column({ type: "jsonb", default: () => "'{}'::jsonb" })
  preferences!: MealPlanPreferences;

  @Column({ type: "jsonb", default: () => "'{}'::jsonb" })
  meals!: Record<string, StoredMealRecipe>;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;
}
