
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
} from "typeorm";

import { Address } from "../../addresse/entities/address.entity";
import { Cart } from "../../carts/entities/carts.entity";
import { Order } from "../../orders/entities/orders.entity";

@Entity({ name: "users" })
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ type: "varchar" })
    name!: string;

    @Column({ type: "varchar", unique: true })
    email!: string;

    @Column({
        type: "varchar",
        nullable: true,
    })
    phone!: string | null;

    @Column({
        name: "firebase_uid",
        type: "varchar",
        unique: true,
        nullable: true,
    })
    firebase_uid!: string | null;

    @Column({
        name: "password_hash",
        type: "text",
        nullable: true,
        select: false,
    })
    password_hash!: string | null;

    @Column({
        name: "refresh_token_hash",
        type: "text",
        nullable: true,
        select: false,
    })
    refresh_token_hash!: string | null;

    @Column({
        type: "varchar",
        default: "customer",
    })
    role!: string;

    @Column({
        name: "account_status",
        type: "varchar",
        default: "active",
    })
    account_status!: string;

    @Column({
        name: "is_vip",
        type: "boolean",
        default: false,
    })
    is_vip!: boolean;

    @Column({
        name: "ban_reason",
        type: "varchar",
        length: 100,
        nullable: true,
        select: false,
    })
    ban_reason!: string | null;

    @Column({
        name: "ban_details",
        type: "text",
        nullable: true,
        select: false,
    })
    ban_details!: string | null;

    @Column({
        name: "banned_by",
        type: "uuid",
        nullable: true,
        select: false,
    })
    banned_by!: string | null;

    @Column({
        name: "banned_at",
        type: "timestamptz",
        nullable: true,
        select: false,
    })
    banned_at!: Date | null;

    @OneToMany(() => Address, (address) => address.user)
    addresses!: Address[];

    @OneToMany(() => Cart, (cart) => cart.user)
    carts!: Cart[];

    @OneToMany(() => Order, (order) => order.user)
    orders!: Order[];

    @CreateDateColumn({ type: "timestamptz" })
    created_at!: Date;

    @UpdateDateColumn({ type: "timestamptz" })
    updated_at!: Date;
}
