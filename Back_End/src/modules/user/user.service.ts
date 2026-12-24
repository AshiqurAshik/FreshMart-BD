import {
  Injectable,
  BadRequestException,
  ConflictException,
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

  // GET ALL USERS
  async getUsers(includeAddresses = false) {
    return await this.userRepository.find({
      relations: includeAddresses ? ["addresses"] : [],
      order: {
        created_at: "DESC",
      },
    });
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
  async changeStatus(id: string, dto: ChangeStatusDto) {
    const user = await this.userRepository.findOneBy({ id });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (user.role === "super_admin" && dto.account_status !== "active") {
      const superAdminCount = await this.userRepository.count({
        where: {
          role: "super_admin",
          account_status: "active",
        },
      });

      if (superAdminCount <= 1) {
        throw new BadRequestException(
          "Cannot deactivate or ban the last active super_admin in the system",
        );
      }
    }

    user.account_status = dto.account_status;

    const result = await this.userRepository.save(user);

    if (dto.account_status !== "active") {
      await this.removeRefreshToken(id);
    }

    return {
      message: `User account status updated to ${dto.account_status} successfully`,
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
