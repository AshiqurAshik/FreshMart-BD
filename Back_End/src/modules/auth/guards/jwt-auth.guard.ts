import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from "@nestjs/common";

import { firebaseAdminAuth } from "../../../config/firebase-admin";
import { UserService } from "../../user/user.service";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly userService: UserService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const authorization = request.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      throw new UnauthorizedException("Authentication token is required");
    }

    const token = authorization.split(" ")[1];

    try {
      const decodedToken = await firebaseAdminAuth.verifyIdToken(token);

      const user = await this.userService.findOneByFirebaseUid(
        decodedToken.uid,
      );

      if (!user) {
        throw new UnauthorizedException("User account not found");
      }

      if (user.account_status !== "active") {
        throw new UnauthorizedException("Your account is not active");
      }

      request.user = user;

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      throw new UnauthorizedException("Invalid or expired Firebase token");
    }
  }
}
