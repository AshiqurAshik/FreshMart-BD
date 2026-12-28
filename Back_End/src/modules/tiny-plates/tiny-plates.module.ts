import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { ConfigModule } from "@nestjs/config";
import { TinyPlatesController } from "./tiny-plates.controller";
import { TinyPlatesService } from "./tiny-plates.service";

@Module({
  imports: [
    ConfigModule,
    HttpModule.register({
      baseURL: "https://api.tinyplates.dev",
      timeout: 10000,
    }),
  ],
  controllers: [TinyPlatesController],
  providers: [TinyPlatesService],
  exports: [TinyPlatesService],
})
export class TinyPlatesModule {}
