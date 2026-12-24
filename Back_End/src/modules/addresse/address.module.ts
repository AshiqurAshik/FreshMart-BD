import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { Address } from "./entities/address.entity";
import { User } from "../user/entities/user.entity";

import { AddressController } from "./address.controller";
import { AddressService } from "./address.service";

import { UserModule } from "../user/user.module";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";

@Module({
  imports: [TypeOrmModule.forFeature([Address, User]), UserModule],

  controllers: [AddressController],

  providers: [AddressService, JwtAuthGuard],

  exports: [AddressService],
})
export class AddressModule {}
