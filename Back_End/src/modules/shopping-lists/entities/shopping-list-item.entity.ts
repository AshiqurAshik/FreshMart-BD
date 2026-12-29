import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { ShoppingList } from "./shopping-list.entity";
import { Product } from "../../products/entities/products.entity";

@Entity({ name: "shopping_list_items" })
export class ShoppingListItem {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  shopping_list_id!: string;

  @ManyToOne(() => ShoppingList, (list) => list.items, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "shopping_list_id" })
  shopping_list!: ShoppingList;

  @Column({ type: "uuid", nullable: true })
  product_id!: string | null;

  @ManyToOne(() => Product, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "product_id" })
  product!: Product | null;

  @Column({ type: "varchar", length: 180 })
  item_name!: string;

  @Column({ type: "numeric", precision: 10, scale: 2, default: 1 })
  quantity!: number;

  @Column({ type: "varchar", length: 40, nullable: true })
  unit!: string | null;

  @Column({ type: "boolean", default: false })
  is_completed!: boolean;

  @Column({ type: "text", nullable: true })
  notes!: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;
}
