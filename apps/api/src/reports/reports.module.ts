import { Module } from "@nestjs/common";
import { PermissionsService } from "./permissions.service";
import { ReportsController } from "./reports.controller";
import { ReportsService } from "./reports.service";

@Module({
  controllers: [ReportsController],
  providers: [ReportsService, PermissionsService],
  exports: [ReportsService, PermissionsService],
})
export class ReportsModule {}
