import {
  Body,
  Controller,
  Injectable,
  Post,
  Req,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { OrdersService } from "./orders.service";
import { ValidatePromoCodeDto } from "./dto/orders.dto";

@Injectable()
class OptionalJwtAuthGuard extends AuthGuard("jwt") {
  handleRequest<TUser = any>(_err: any, user: TUser): TUser {
    return user || (null as TUser);
  }
}

@Controller("orders")
export class PromoController {
  constructor(private readonly ordersService: OrdersService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @Post("validate-promo")
  async validatePromo(
    @Req() req: { user?: { user_id?: string } | null },
    @Body(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: false,
      }),
    )
    dto: ValidatePromoCodeDto,
  ) {
    const userId = req.user?.user_id ?? null;
    return await this.ordersService.validatePromo(dto, userId);
  }
}
