
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  ValidationPipe,
  UseGuards,
  UnauthorizedException,
} from "@nestjs/common";

import { Request, Response } from "express";

import { AuthService } from "./auth.service";

import { AuthDto, RefreshTokenDto, LogoutDto } from "./dto/auth.dto";

import { JwtAuthGuard } from "./guards/jwt-auth.guard";

import {
  setAuthCookies,
  clearAuthCookies,
  AUTH_COOKIE_NAMES,
} from "./auth-cookies";

@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  // LEGACY EMAIL/PASSWORD LOGIN
  @HttpCode(HttpStatus.OK)
  @Post("login")
  async login(
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    dto: AuthDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.signIn(dto);

    setAuthCookies(res, {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    });

    return result;
  }

  // FIREBASE GOOGLE LOGIN (KEEP EXISTING ENDPOINT)
  @HttpCode(HttpStatus.OK)
  @Post("google")
  async googleLogin(@Headers("authorization") authorization: string) {
    const idToken = this.extractFirebaseToken(authorization);

    return this.authService.signInWithGoogle(idToken);
  }

  // FIREBASE EMAIL/PASSWORD AUTHENTICATION
  @HttpCode(HttpStatus.OK)
  @Post("firebase")
  async firebaseLogin(
    @Headers("authorization") authorization: string,
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    body: {
      name?: string;
      phone?: string | null;
    },
  ) {
    const idToken = this.extractFirebaseToken(authorization);

    return this.authService.signInWithFirebase(idToken, body);
  }

  // EXTRACT FIREBASE ID TOKEN
  private extractFirebaseToken(authorization?: string): string {
    if (!authorization?.startsWith("Bearer ")) {
      throw new UnauthorizedException("Firebase ID token is required");
    }

    const idToken = authorization.substring(7).trim();

    if (!idToken) {
      throw new UnauthorizedException("Firebase ID token is required");
    }

    return idToken;
  }

  // REFRESH EXISTING LEGACY SESSION
  @HttpCode(HttpStatus.OK)
  @Post("refresh")
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
      }),
    )
    dto?: RefreshTokenDto,
  ) {
    const refreshToken =
      req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN] ||
      req.cookies?.refreshToken ||
      dto?.refresh_token;

    const result = await this.authService.refreshToken(refreshToken);

    setAuthCookies(res, {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    });

    return result;
  }

  // LOGOUT EXISTING LEGACY SESSION
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Post("logout")
  async logout(
    @Req() req: any,
    @Res({ passthrough: true }) res: Response,
    @Body(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: false,
      }),
    )
    dto?: LogoutDto,
  ) {
    const userId = req.user?.user_id || req.user?.id;

    const refreshToken =
      req.cookies?.[AUTH_COOKIE_NAMES.REFRESH_TOKEN] ||
      req.cookies?.refreshToken ||
      dto?.refresh_token;

    const result = await this.authService.logout(userId, refreshToken);

    clearAuthCookies(res);

    return result;
  }
}
