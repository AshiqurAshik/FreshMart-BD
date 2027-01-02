import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";

import { UserService } from "../user/user.service";
import { User } from "../user/entities/user.entity";

import { AuthDto } from "./dto/auth.dto";

import { appConfig } from "../../config";
import { firebaseAdminAuth } from "../../config/firebase-admin";

@Injectable()
export class AuthService {
  constructor(
    private userService: UserService,
    private jwt: JwtService,
  ) {}

  // LEGACY EMAIL/PASSWORD LOGIN
  async signIn(dto: AuthDto) {
    const user = await this.checkUserByEmail(dto.email);

    await this.validateUser(user, dto.password);

    await this.checkAccountStatus(user);

    // Prevent unverified Firebase-linked accounts from obtaining a session via legacy /auth/login
    if (user.firebase_uid) {
      try {
        const fbUser = await firebaseAdminAuth.getUser(user.firebase_uid);
        if (!fbUser.emailVerified) {
          throw new UnauthorizedException(
            "Please verify your email before logging in. Check your inbox and click the verification link.",
          );
        }
      } catch (err) {
        if (
          err instanceof UnauthorizedException ||
          err instanceof ServiceUnavailableException
        ) {
          throw err;
        }
        throw new UnauthorizedException(
          "Please verify your email before logging in. Check your inbox and click the verification link.",
        );
      }
    }

    const tokens = await this.signTokens(user);

    await this.userService.setCurrentRefreshToken(
      user.id,
      tokens.refresh_token,
    );

    return {
      message: "Login successful",
      user: this.getPublicUser(user),
      ...tokens,
    };
  }

  // FIREBASE GOOGLE LOGIN
  async signInWithGoogle(idToken: string) {
    const decodedToken = await this.verifyFirebaseToken(idToken);

    if (decodedToken.email_verified !== true) {
      throw new UnauthorizedException("A verified Google email is required");
    }

    return this.syncFirebaseUser(decodedToken);
  }

  // FIREBASE EMAIL/PASSWORD LOGIN
  async signInWithFirebase(
    idToken: string,
    profile?: {
      name?: string;
      phone?: string | null;
    },
  ) {
    const decodedToken = await this.verifyFirebaseToken(idToken);

    return this.syncFirebaseUser(decodedToken, profile);
  }

  // VERIFY FIREBASE ID TOKEN
  private async verifyFirebaseToken(idToken: string) {
    try {
      return await firebaseAdminAuth.verifyIdToken(idToken);
    } catch (err) {
      if (err instanceof ServiceUnavailableException) {
        throw err;
      }
      throw new UnauthorizedException("Invalid or expired Firebase ID token");
    }
  }

  // Check live Firebase Admin record when a freshly verified user's JWT claim lags behind.
  private async isEmailVerifiedInFirebase(decodedToken: {
    uid: string;
    email_verified?: boolean;
  }): Promise<boolean> {
    if (decodedToken.email_verified === true) {
      return true;
    }

    try {
      const liveUser = await firebaseAdminAuth.getUser(decodedToken.uid);
      return liveUser.emailVerified === true;
    } catch {
      return false;
    }
  }

  // FIND OR CREATE POSTGRESQL USER FROM FIREBASE
  private async syncFirebaseUser(
    decodedToken: {
      uid: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
      phone_number?: string;
    },
    profile?: {
      name?: string;
      phone?: string | null;
    },
  ) {
    if (!decodedToken.uid || !decodedToken.email) {
      throw new UnauthorizedException(
        "Firebase user information is incomplete",
      );
    }

    const email = decodedToken.email.trim().toLowerCase();
    const isVerified = await this.isEmailVerifiedInFirebase(decodedToken);

    // Check whether this Firebase UID is already linked.
    let user = await this.userService.findOneByFirebaseUid(decodedToken.uid);

    if (!user) {
      // Check whether an existing PostgreSQL account uses this email.
      const existingUser = await this.userService.findOneByEmailForAuth(email);

      if (existingUser) {
        // Existing accounts can only be linked after email verification.
        if (!isVerified) {
          throw new UnauthorizedException(
            "Please verify your email before logging in. Check your inbox and click the verification link.",
          );
        }

        // Link the existing account without changing its ID or role.
        user = await this.userService.linkFirebaseAccount(existingUser.id, {
          firebase_uid: decodedToken.uid,
          name: profile?.name?.trim() || decodedToken.name || existingUser.name,
          phone:
            profile?.phone ?? decodedToken.phone_number ?? existingUser.phone,
        });
      } else {
        // Create a new PostgreSQL account.
        user = await this.userService.findOrCreateFirebaseUser({
          firebase_uid: decodedToken.uid,
          name:
            profile?.name?.trim() || decodedToken.name || email.split("@")[0],
          email,
          phone: profile?.phone ?? decodedToken.phone_number ?? null,
        });
      }
    }

    // Verify account status.
    await this.checkAccountStatus(user);

    // Block unverified email accounts from receiving backend JWT session tokens.
    // Google sign-in accounts already have email_verified === true.
    if (!isVerified) {
      throw new UnauthorizedException(
        "Please verify your email before logging in. Check your inbox and click the verification link.",
      );
    }

    // Generate NestJS JWT tokens for verified Firebase users.
    const tokens = await this.signTokens(user);

    // Persist refresh token in PostgreSQL.
    await this.userService.setCurrentRefreshToken(
      user.id,
      tokens.refresh_token,
    );

    return {
      message: "Firebase authentication successful",
      user: this.getPublicUser(user),
      ...tokens,
    };
  }

  // CHECK ACCOUNT STATUS
  private async checkAccountStatus(user: User) {
    if (user.account_status === "banned") {
      const banReason = await this.userService.getBanReason(user.id);
      const message = banReason
        ? `Your account has been suspended.\nReason: ${banReason}\nPlease contact FreshMart BD support for assistance.`
        : `Your account has been suspended.\nPlease contact FreshMart BD support for assistance.`;

      throw new UnauthorizedException(message);
    }

    if (user.account_status !== "active") {
      throw new UnauthorizedException("Your account is not active");
    }
  }

  // PUBLIC USER RESPONSE
  private getPublicUser(user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      account_status: user.account_status,
    };
  }

  // FIND USER BY EMAIL
  async checkUserByEmail(email: string): Promise<User> {
    const user = await this.userService.findOneByEmailForAuth(email);

    if (!user) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return user;
  }

  // VALIDATE LEGACY EMAIL/PASSWORD
  async validateUser(user: User, password: string): Promise<boolean> {
    if (!user.password_hash) {
      throw new UnauthorizedException(
        "This account does not use email/password login",
      );
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      throw new UnauthorizedException("Invalid email or password");
    }

    return true;
  }

  // GENERATE JWT TOKENS
  async signTokens(user: User) {
    const accessPayload = {
      user_id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    const refreshPayload = {
      user_id: user.id,
    };

    const access_token = await this.jwt.signAsync(accessPayload, {
      secret: appConfig.env.JWT_BEARER_SECRET,
      expiresIn: "15m",
    });

    const refresh_token = await this.jwt.signAsync(refreshPayload, {
      secret: appConfig.env.JWT_REFRESH_SECRET,
      expiresIn: "7d",
    });

    return {
      access_token,
      refresh_token,
      expires_in: 900,
      token_type: "Bearer" as const,
    };
  }

  // REFRESH JWT TOKENS
  async refreshToken(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException("Refresh token is required");
    }

    try {
      const payload = await this.jwt.verifyAsync<{
        user_id: string;
      }>(refreshToken, {
        secret: appConfig.env.JWT_REFRESH_SECRET,
      });

      const user = await this.userService.getUserIfRefreshTokenMatches(
        payload.user_id,
        refreshToken,
      );

      if (!user) {
        throw new UnauthorizedException(
          "Invalid, expired, or revoked refresh token",
        );
      }

      await this.checkAccountStatus(user);

      const tokens = await this.signTokens(user);

      await this.userService.setCurrentRefreshToken(
        user.id,
        tokens.refresh_token,
      );

      return {
        message: "Tokens refreshed successfully",
        user: this.getPublicUser(user),
        ...tokens,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException(
        "Invalid, expired, or revoked refresh token",
      );
    }
  }

  // LOGOUT
  async logout(userId?: string, refreshToken?: string) {
    if (userId) {
      await this.userService.removeRefreshToken(userId);
    } else if (refreshToken) {
      try {
        const payload = await this.jwt.verifyAsync<{
          user_id: string;
        }>(refreshToken, {
          secret: appConfig.env.JWT_REFRESH_SECRET,
        });

        if (payload?.user_id) {
          await this.userService.removeRefreshToken(payload.user_id);
        }
      } catch {
        // Ignore invalid refresh tokens during logout.
      }
    }

    return {
      message: "Logout successful",
    };
  }
}
