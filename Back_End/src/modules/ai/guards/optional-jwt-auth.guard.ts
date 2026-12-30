import { Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

/**
 * Allows both guests and authenticated users to access /ai/chat.
 * Attaches req.user when a valid JWT cookie/header is present,
 * and silently continues as guest otherwise.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard("jwt") {
  handleRequest<TUser = any>(err: any, user: TUser): TUser | null {
    if (err || !user) {
      return null;
    }
    return user;
  }
}
