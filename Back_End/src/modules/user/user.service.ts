import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";

import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

import { User } from "./entities/user.entity";
import { Order } from "../orders/entities/orders.entity";

import {
  CreateUserDto,
  CreateAdminDto,
  UpdateUserDto,
  ChangeRoleDto,
  ChangeStatusDto,
  UpdateVipStatusDto,
  CreateVipCustomerDto,
  BAN_REASONS,
} from "./dto/user.dto";

import * as bcrypt from "bcrypt";

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
  ) {}

  // GET ALL USERS (SUPER ADMIN ONLY - INCLUDES ADMIN BAN METADATA)
  async getUsers(includeAddresses = false) {
    const query = this.userRepository
      .createQueryBuilder("user")
      .addSelect([
        "user.ban_reason",
        "user.ban_details",
        "user.banned_by",
        "user.banned_at",
      ])
      .orderBy("user.created_at", "DESC");

    if (includeAddresses) {
      query.leftJoinAndSelect("user.addresses", "addresses");
    }

    const users = await query.getMany();

    const userNamesById = new Map<string, string>();
    for (const user of users) {
      userNamesById.set(user.id, user.name);
    }

    return users.map((user) => ({
      ...user,
      banned_by_name: user.banned_by
        ? (userNamesById.get(user.banned_by) ?? null)
        : null,
    }));
  }

  // INTERNAL: GET ONLY BAN REASON FOR AUTHENTICATED LOGIN ERROR
  async getBanReason(userId: string): Promise<string | null> {
    const user = await this.userRepository
      .createQueryBuilder("user")
      .select(["user.id", "user.ban_reason"])
      .where("user.id = :userId", { userId })
      .getOne();

    return user?.ban_reason ?? null;
  }

  // GET SINGLE USER
  async getUser(id: string, includeAddresses = false) {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: includeAddresses ? ["addresses"] : [],
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  // FIND USER BY EMAIL FOR AUTHENTICATION
  async findOneByEmailForAuth(email: string): Promise<User | null> {
    return await this.userRepository
      .createQueryBuilder("user")
      .addSelect("user.password_hash")
      .where("user.email = :email", { email })
      .getOne();
  }

  // FIND USER BY FIREBASE UID
  async findOneByFirebaseUid(firebase_uid: string): Promise<User | null> {
    return await this.userRepository.findOne({
      where: { firebase_uid },
    });
  }

  // LINK EXISTING USER ACCOUNT WITH FIREBASE
  async linkFirebaseAccount(
    userId: string,
    data: {
      firebase_uid: string;
      name: string;
      phone?: string | null;
    },
  ): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.firebase_uid && user.firebase_uid !== data.firebase_uid) {
      throw new ConflictException(
        "This account is already linked to another Firebase account",
      );
    }

    const linkedUser = await this.userRepository.findOne({
      where: { firebase_uid: data.firebase_uid },
    });

    if (linkedUser && linkedUser.id !== userId) {
      throw new ConflictException(
        "This Firebase account is already linked to another user",
      );
    }

    user.firebase_uid = data.firebase_uid;
    user.name = data.name;

    if (data.phone) {
      user.phone = data.phone;
    }

    // Firebase will handle password authentication.
    user.password_hash = null;

    return await this.userRepository.save(user);
  }

  // FIND OR CREATE FIREBASE USER
  async findOrCreateFirebaseUser(data: {
    firebase_uid: string;
    name: string;
    email: string;
    phone?: string | null;
  }): Promise<User> {
    const firebaseUser = await this.userRepository.findOne({
      where: { firebase_uid: data.firebase_uid },
    });

    if (firebaseUser) {
      if (firebaseUser.account_status !== "active") {
        throw new BadRequestException("Your account is not active");
      }

      return firebaseUser;
    }

    const existingUser = await this.userRepository.findOne({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictException(
        "An account with this email already exists. Please use your existing login.",
      );
    }

    const newUser = this.userRepository.create({
      firebase_uid: data.firebase_uid,
      name: data.name,
      email: data.email,
      phone: data.phone ?? null,
      password_hash: null,
      refresh_token_hash: null,
      role: "customer",
      account_status: "active",
    });

    return await this.userRepository.save(newUser);
  }

  // SET CURRENT REFRESH TOKEN HASH
  async setCurrentRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    try {
      const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);

      await this.userRepository.update(userId, {
        refresh_token_hash: hashedRefreshToken,
      });
    } catch {
      // Column may not be migrated yet
    }
  }

  // REMOVE REFRESH TOKEN
  async removeRefreshToken(userId: string): Promise<void> {
    try {
      await this.userRepository.update(userId, {
        refresh_token_hash: null,
      });
    } catch {
      // Column may not be migrated yet
    }
  }

  // GET USER IF REFRESH TOKEN MATCHES
  async getUserIfRefreshTokenMatches(
    userId: string,
    refreshToken: string,
  ): Promise<User | null> {
    try {
      const user = await this.userRepository
        .createQueryBuilder("user")
        .addSelect("user.refresh_token_hash")
        .where("user.id = :userId", { userId })
        .getOne();

      if (!user || !user.refresh_token_hash) {
        return null;
      }

      const isMatching = await bcrypt.compare(
        refreshToken,
        user.refresh_token_hash,
      );

      return isMatching ? user : null;
    } catch {
      return await this.userRepository.findOneBy({
        id: userId,
      });
    }
  }

  // CREATE USER (LEGACY REGISTRATION)
  async createUser(data: CreateUserDto) {
    const existingUser = await this.userRepository.findOneBy({
      email: data.email,
    });

    if (existingUser) {
      throw new ConflictException("Email already exists");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = this.userRepository.create({
      name: data.name,
      email: data.email,
      phone: data.phone,
      password_hash: hashedPassword,
      role: "customer",
      account_status: "active",
    });

    const result = await this.userRepository.save(user);

    return {
      message: "User registered successfully",
      user: {
        id: result.id,
        name: result.name,
        email: result.email,
        phone: result.phone,
        role: result.role,
        account_status: result.account_status,
      },
    };
  }

  // CREATE ADMIN
  async createAdminUser(data: CreateAdminDto) {
    const existingUser = await this.userRepository.findOneBy({
      email: data.email,
    });

    if (existingUser) {
      throw new ConflictException("Email already exists");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = this.userRepository.create({
      name: data.name,
      email: data.email,
      phone: data.phone,
      password_hash: hashedPassword,
      role: "admin",
      account_status: "active",
    });

    const result = await this.userRepository.save(user);

    return {
      message: "Admin created successfully",
      user: {
        id: result.id,
        name: result.name,
        email: result.email,
        phone: result.phone,
        role: result.role,
        account_status: result.account_status,
      },
    };
  }

  // UPDATE PROFILE
  async updateUser(id: string, data: UpdateUserDto) {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (data.email && data.email !== user.email) {
      const existingUser = await this.userRepository.findOneBy({
        email: data.email,
      });

      if (existingUser) {
        throw new ConflictException("Email already exists");
      }
    }

    const safeData: Partial<User> = {};

    if (data.name !== undefined) {
      safeData.name = data.name;
    }

    if (data.email !== undefined) {
      safeData.email = data.email;
    }

    if (data.phone !== undefined) {
      safeData.phone = data.phone;
    }

    Object.assign(user, safeData);

    const result = await this.userRepository.save(user);

    return {
      message: "User updated successfully",
      user: {
        id: result.id,
        name: result.name,
        email: result.email,
        phone: result.phone,
        role: result.role,
        account_status: result.account_status,
      },
    };
  }

  // CHANGE USER ROLE
  async changeRole(id: string, dto: ChangeRoleDto) {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.role === "super_admin" && dto.role !== "super_admin") {
      const superAdminCount = await this.userRepository.count({
        where: {
          role: "super_admin",
          account_status: "active",
        },
      });

      if (superAdminCount <= 1) {
        throw new BadRequestException(
          "Cannot demote the last active super_admin in the system",
        );
      }
    }

    user.role = dto.role;

    const result = await this.userRepository.save(user);

    return {
      message: `User role updated to ${dto.role} successfully`,
      user: {
        id: result.id,
        name: result.name,
        email: result.email,
        phone: result.phone,
        role: result.role,
        account_status: result.account_status,
      },
    };
  }

  // CHANGE ACCOUNT STATUS
  async changeStatus(
    id: string,
    dto: ChangeStatusDto,
    actorUserId?: string,
  ) {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (actorUserId && id === actorUserId && dto.account_status !== "active") {
      throw new ForbiddenException(
        "You cannot ban or deactivate your own account",
      );
    }

    if (user.role === "super_admin" && dto.account_status !== "active") {
      throw new ForbiddenException(
        "Super Admin accounts are protected and cannot be banned or deactivated",
      );
    }

    if (dto.account_status === "banned") {
      if (!dto.ban_reason || !BAN_REASONS.includes(dto.ban_reason)) {
        throw new BadRequestException("Please select a valid ban reason");
      }

      const trimmedDetails = (dto.ban_details ?? "").trim();

      if (trimmedDetails.length > 500) {
        throw new BadRequestException(
          "Additional details cannot exceed 500 characters",
        );
      }

      if (dto.ban_reason === "Other" && trimmedDetails.length === 0) {
        throw new BadRequestException(
          "Additional details are required when Other is selected",
        );
      }

      const bannedAt = new Date();
      const banDetailsValue = trimmedDetails.length > 0 ? trimmedDetails : null;
      const bannedByValue = actorUserId ?? null;

      // Save account status, ban metadata, and refresh-token revocation atomically
      await this.userRepository.update(id, {
        account_status: "banned",
        ban_reason: dto.ban_reason,
        ban_details: banDetailsValue,
        banned_by: bannedByValue,
        banned_at: bannedAt,
        refresh_token_hash: null,
      });

      return {
        message: "User account banned successfully",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          account_status: "banned",
          ban_reason: dto.ban_reason,
          ban_details: banDetailsValue,
          banned_by: bannedByValue,
          banned_at: bannedAt,
        },
      };
    }

    if (dto.account_status === "active") {
      const wasBanned = user.account_status === "banned";

      // Restore status and clear active ban metadata atomically
      await this.userRepository.update(id, {
        account_status: "active",
        ban_reason: null,
        ban_details: null,
        banned_by: null,
        banned_at: null,
      });

      return {
        message: wasBanned
          ? "User account unbanned and restored to active successfully"
          : "User account activated successfully",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
          account_status: "active",
          ban_reason: null,
          ban_details: null,
          banned_by: null,
          banned_at: null,
        },
      };
    }

    // Deactivate account and revoke refresh token atomically
    await this.userRepository.update(id, {
      account_status: "inactive",
      refresh_token_hash: null,
    });

    return {
      message: "User account deactivated successfully",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        account_status: "inactive",
      },
    };
  }

  // GET ALL REGISTERED CUSTOMERS WITH REAL ORDER STATS (SUPER ADMIN ONLY)
  async getVipCustomers() {
    const rows = (await this.userRepository.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.phone,
        u.role,
        u.account_status,
        u.is_vip,
        u.created_at,
        u.updated_at,
        COUNT(o.id)::int AS total_orders,
        COALESCE(
          SUM(o.total_amount) FILTER (
            WHERE o.payment_status = 'paid'
              AND o.order_status = 'delivered'
          ),
          0
        )::numeric AS total_spent
      FROM users u
      LEFT JOIN orders o ON o.user_id = u.id
      WHERE u.role = 'customer'
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `)) as Array<{
      id: string;
      name: string;
      email: string;
      phone: string | null;
      role: string;
      account_status: string;
      is_vip: boolean;
      created_at: Date | string;
      updated_at: Date | string;
      total_orders: number | string;
      total_spent: number | string;
    }>;

    const customers = rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      account_status: row.account_status,
      is_vip: Boolean(row.is_vip),
      created_at: row.created_at,
      updated_at: row.updated_at,
      total_orders: Number(row.total_orders) || 0,
      total_spent: Number((Number(row.total_spent) || 0).toFixed(2)),
    }));

    const totalCustomers = customers.length;
    const vipCustomers = customers.filter((customer) => customer.is_vip).length;
    const regularCustomers = totalCustomers - vipCustomers;

    return {
      statistics: {
        totalCustomers,
        vipCustomers,
        regularCustomers,
      },
      customers,
    };
  }

  // CREATE VIP CUSTOMER (SUPER ADMIN ONLY)
  async createVipCustomer(data: CreateVipCustomerDto) {
    const normalizedEmail = data.email.trim().toLowerCase();
    const trimmedName = data.name.trim();
    const trimmedPhone = data.phone.trim();

    const existingByEmail = await this.userRepository
      .createQueryBuilder("user")
      .where("LOWER(user.email) = :email", { email: normalizedEmail })
      .getOne();

    if (existingByEmail) {
      if (existingByEmail.role === "customer") {
        throw new ConflictException(
          existingByEmail.is_vip
            ? "An account with this email is already a VIP Customer."
            : "An account with this email already exists as a customer. Please use the Make VIP option instead.",
        );
      }

      throw new ConflictException("Email already exists");
    }

    if (trimmedPhone) {
      const existingByPhone = await this.userRepository.findOneBy({
        phone: trimmedPhone,
      });

      if (existingByPhone) {
        throw new ConflictException(
          "This phone number is already registered to another account.",
        );
      }
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = this.userRepository.create({
      name: trimmedName,
      email: normalizedEmail,
      phone: trimmedPhone,
      password_hash: hashedPassword,
      role: "customer",
      is_vip: true,
      account_status: "active",
    });

    const result = await this.userRepository.save(user);

    return {
      message: `VIP Customer account for ${result.name} created successfully.`,
      customer: {
        id: result.id,
        name: result.name,
        email: result.email,
        phone: result.phone,
        role: result.role,
        account_status: result.account_status,
        is_vip: Boolean(result.is_vip),
        total_orders: 0,
        total_spent: 0,
        created_at: result.created_at,
        updated_at: result.updated_at,
      },
    };
  }

  // UPDATE CUSTOMER VIP MEMBERSHIP (SUPER ADMIN ONLY)
  async updateVipStatus(id: string, dto: UpdateVipStatusDto) {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException("Customer not found");
    }

    if (user.role !== "customer") {
      throw new BadRequestException(
        "VIP membership can only be assigned to customer accounts",
      );
    }

    if (dto.is_vip && user.account_status !== "active") {
      throw new BadRequestException(
        user.account_status === "banned"
          ? "Banned customers cannot receive VIP membership"
          : "Inactive customers cannot receive VIP membership",
      );
    }

    await this.userRepository.update(id, {
      is_vip: dto.is_vip,
    });

    const updated = await this.userRepository.findOneBy({ id });

    return {
      message: dto.is_vip
        ? `${user.name} has been upgraded to VIP Customer.`
        : `${user.name} has been moved back to Regular Customer.`,
      customer: updated
        ? {
            id: updated.id,
            name: updated.name,
            email: updated.email,
            phone: updated.phone,
            role: updated.role,
            account_status: updated.account_status,
            is_vip: Boolean(updated.is_vip),
            created_at: updated.created_at,
            updated_at: updated.updated_at,
          }
        : null,
    };
  }

  // DELETE USER
  async deleteUser(id: string) {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.role === "super_admin") {
      const superAdminCount = await this.userRepository.count({
        where: {
          role: "super_admin",
          account_status: "active",
        },
      });

      if (superAdminCount <= 1) {
        throw new BadRequestException(
          "Cannot delete the last active super_admin in the system",
        );
      }
    }

    const orderCount = await this.orderRepository.count({
      where: {
        user: { id },
      },
    });

    if (orderCount > 0) {
      user.account_status = "inactive";

      await this.userRepository.save(user);
      await this.removeRefreshToken(id);

      return {
        message: "User account deactivated to preserve historical orders",
        account_status: user.account_status,
      };
    }

    await this.userRepository.remove(user);

    return {
      message: "User deleted successfully",
    };
  }
}
