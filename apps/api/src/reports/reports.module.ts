import { Module } from "@nestjs/common";
import { ProvidersModule } from "../providers/providers.module";
import { PermissionsService } from "./permissions.service";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({
  imports: [ProvidersModule],
  controllers: [ReportsController],
  providers: [ReportsService, PermissionsService],
  exports: [ReportsService, PermissionsService],
})
export class ReportsModule {}
