import { Module } from "@nestjs/common";
import { ProvidersModule } from "../providers/providers.module";
import { RefreshController } from "./refresh.controller";
import { RefreshService } from "./refresh.service";
import { SchedulerService } from "./scheduler.service";

@Module({
  imports: [ProvidersModule],
  controllers: [RefreshController],
  providers: [RefreshService, SchedulerService],
  exports: [RefreshService, SchedulerService],
})
export class RefreshModule {}
