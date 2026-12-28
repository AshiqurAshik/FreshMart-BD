import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  ValidationPipe,
} from "@nestjs/common";
import { OrdersService } from "./orders.service";
import {
  CancellationRequestQueryDto,
  CreateCancellationRequestDto,
  CreateOrderDto,
  RejectCancellationRequestDto,
  UpdateStatusDto,
} from "./dto/orders.dto";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

@Controller("orders")
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  // PLACE ORDER (CUSTOMER & SUPER ADMIN ONLY; FORCES AUTHENTICATED USER ID)
  @Roles("customer", "super_admin")
  @Post("checkout")
  async checkout(
    @Req() req: any,
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: false }))
    dto: CreateOrderDto,
  ) {
    const userId = req.user.user_id;
    return await this.ordersService.checkout(userId, dto);
  }

  // GET OWN ORDERS
  @Roles("customer", "admin", "super_admin")
  @Get("my-orders")
  async getMyOrdersSelf(@Req() req: any) {
    const userId = req.user.user_id;
    return await this.ordersService.getMyOrders(userId);
  }

  // GET ORDERS BY USER ID (WITH OWNERSHIP CHECK)
  @Roles("customer", "admin", "super_admin")
  @Get("my-orders/:userId")
  async getMyOrders(@Req() req: any, @Param("userId") userId: string) {
    if (req.user.role === "customer" && req.user.user_id !== userId) {
      throw new ForbiddenException("You cannot view another customer's orders");
    }
    return await this.ordersService.getMyOrders(userId);
  }

  // LIST ALL CANCELLATION REQUESTS (ADMIN & SUPER ADMIN ONLY)
  // Must stay declared above @Get(":id")
  @Roles("admin", "super_admin")
  @Get("cancellation-requests")
  async getAllCancellationRequests(
    @Query(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    query: CancellationRequestQueryDto,
  ) {
    return await this.ordersService.getAllCancellationRequests(query.status);
  }

  // APPROVE CANCELLATION REQUEST (ADMIN & SUPER ADMIN ONLY)
  @Roles("admin", "super_admin")
  @Patch("cancellation-requests/:requestId/approve")
  async approveCancellationRequest(
    @Req() req: any,
    @Param("requestId", new ParseUUIDPipe()) requestId: string,
  ) {
    return await this.ordersService.approveCancellationRequest(
      requestId,
      req.user.user_id,
    );
  }

  // REJECT CANCELLATION REQUEST (ADMIN & SUPER ADMIN ONLY)
  @Roles("admin", "super_admin")
  @Patch("cancellation-requests/:requestId/reject")
  async rejectCancellationRequest(
    @Req() req: any,
    @Param("requestId", new ParseUUIDPipe()) requestId: string,
    @Body(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    dto: RejectCancellationRequestDto,
  ) {
    return await this.ordersService.rejectCancellationRequest(
      requestId,
      req.user.user_id,
      dto,
    );
  }

  // GET ALL ORDERS (ADMIN & SUPER ADMIN ONLY)
  @Roles("admin", "super_admin")
  @Get()
  async getAllOrders() {
    return await this.ordersService.getAllOrders();
  }

  // GET SINGLE ORDER (WITH OWNERSHIP CHECK FOR CUSTOMER)
  @Roles("customer", "admin", "super_admin")
  @Get(":id")
  async getOrderById(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    const isAdminOrSuperAdmin = ["admin", "super_admin"].includes(
      req.user.role,
    );
    return await this.ordersService.getOrderById(
      id,
      req.user.user_id,
      isAdminOrSuperAdmin,
    );
  }

  // SUBMIT CANCELLATION REQUEST (ORDER OWNER CUSTOMER ONLY)
  @Roles("customer")
  @Post(":id/cancellation-request")
  async requestCancellation(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    dto: CreateCancellationRequestDto,
  ) {
    return await this.ordersService.requestCancellation(
      id,
      req.user.user_id,
      dto,
    );
  }

  // GET CANCELLATION REQUEST STATUS FOR AN ORDER (OWNER OR ADMIN)
  @Roles("customer", "admin", "super_admin")
  @Get(":id/cancellation-request")
  async getCancellationRequestStatus(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    const isAdminOrSuperAdmin = ["admin", "super_admin"].includes(
      req.user.role,
    );
    return await this.ordersService.getCancellationRequestForOrder(
      id,
      req.user.user_id,
      isAdminOrSuperAdmin,
    );
  }

  // UPDATE ORDER STATUS (ADMIN & SUPER ADMIN ONLY)
  @Roles("admin", "super_admin")
  @Patch(":id/status")
  async updateStatus(
    @Param("id", new ParseUUIDPipe()) id: string,
    @Body(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
    dto: UpdateStatusDto,
  ) {
    return await this.ordersService.updateStatus(id, dto);
  }

  // DIRECT CANCEL ORDER (BLOCKED FOR CUSTOMERS; ADMIN & SUPER ADMIN ONLY)
  @Roles("admin", "super_admin")
  @Patch(":id/cancel")
  async cancelOrder(
    @Req() req: any,
    @Param("id", new ParseUUIDPipe()) id: string,
  ) {
    const isAdminOrSuperAdmin = ["admin", "super_admin"].includes(
      req.user.role,
    );
    return await this.ordersService.cancelOrder(
      id,
      req.user.user_id,
      isAdminOrSuperAdmin,
    );
  }
}
