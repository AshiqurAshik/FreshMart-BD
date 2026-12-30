import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "../../user/entities/user.entity";

@Entity({ name: "customer_ai_preferences" })
export class CustomerAiPreference {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid", unique: true })
  user_id!: string;

  @OneToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @Column({ type: "boolean", default: false })
  personalization_enabled!: boolean;

  @Column({ type: "jsonb", default: () => "'[]'::jsonb" })
  preferred_brands!: string[];

  @Column({ type: "jsonb", default: () => "'[]'::jsonb" })
  product_preferences!: string[];

  @Column({ type: "jsonb", default: () => "'[]'::jsonb" })
  shopping_habits!: string[];

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;
}
