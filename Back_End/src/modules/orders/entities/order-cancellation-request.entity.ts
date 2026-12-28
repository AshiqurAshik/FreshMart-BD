import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { Order } from "./orders.entity";
import { User } from "../../user/entities/user.entity";

export type CancellationRequestStatus = "pending" | "approved" | "rejected";

@Entity({ name: "order_cancellation_requests" })
export class OrderCancellationRequest {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid" })
  order_id!: string;

  @ManyToOne(() => Order, (order) => order.cancellation_requests, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "order_id" })
  order!: Order;

  @Column({ type: "uuid" })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @Column({ type: "text" })
  reason!: string;

  @Column({ type: "varchar", length: 30 })
  previous_order_status!: string;

  @Column({ type: "varchar", length: 20, default: "pending" })
  status!: CancellationRequestStatus;

  @Column({ type: "text", nullable: true })
  rejection_reason!: string | null;

  @Column({ type: "uuid", nullable: true })
  reviewed_by!: string | null;

  @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "reviewed_by" })
  reviewer?: User | null;

  @Column({ type: "timestamptz", nullable: true })
  reviewed_at!: Date | null;

  @Column({ type: "boolean", default: false })
  stock_restored!: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  created_at!: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updated_at!: Date;
}
