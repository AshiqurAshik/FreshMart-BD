import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { Product } from "../../products/entities/products.entity";

@Entity({ name: "food_pairings" })
@Unique("uq_food_pairings_primary_paired", [
  "primary_product_id",
  "paired_product_id",
])
export class FoodPairing {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  primary_product_id!: string;

  @ManyToOne(() => Product, { onDelete: "CASCADE" })
  @JoinColumn({ name: "primary_product_id" })
  primary_product!: Product;

  @Column({ type: "uuid" })
  paired_product_id!: string;

  @ManyToOne(() => Product, { onDelete: "CASCADE" })
  @JoinColumn({ name: "paired_product_id" })
  paired_product!: Product;

  @Column({ type: "varchar", length: 60, default: "complement" })
  pairing_category!: string;

  @Column({ type: "text" })
  reason!: string;

  @Column({ type: "int", default: 0 })
  priority!: number;

  @Column({ type: "boolean", default: true })
  is_active!: boolean;

  @Column({ type: "uuid", nullable: true })
  created_by!: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;
}
