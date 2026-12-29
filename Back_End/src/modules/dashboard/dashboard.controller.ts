import {
  Controller,
  Get,
  Query,
  UseGuards,
} from "@nestjs/common";

import { DashboardService } from "./dashboard.service";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { RolesGuard } from "../auth/guards/roles.guard";
import { Roles } from "../auth/decorators/roles.decorator";

@Controller("super-admin")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("super_admin")
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("dashboard")
  getDashboard(@Query("period") period?: string) {
    return this.dashboardService.getDashboardAnalytics(period);
  }
}
