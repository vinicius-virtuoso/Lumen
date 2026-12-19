import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from "@nestjs/common";
import { ScheduleInput, scheduleSchema } from "@lumen/shared";
import { AuthUser } from "../auth/auth.service";
import { CurrentUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { ZodPipe } from "../common/zod.pipe";
import { RefreshService } from "./refresh.service";

@Controller("reports/:id/refresh")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "MANAGER")
export class RefreshController {
  constructor(private readonly refresh: RefreshService) {}

  @Get()
  state(@Param("id", ParseUUIDPipe) id: string) {
    return this.refresh.getState(id);
  }

  @Put("schedule")
  setSchedule(@Param("id", ParseUUIDPipe) id: string, @Body(new ZodPipe(scheduleSchema)) body: ScheduleInput) {
    return this.refresh.setSchedule(id, body);
  }

  @Delete("schedule")
  @HttpCode(204)
  clearSchedule(@Param("id", ParseUUIDPipe) id: string) {
    return this.refresh.clearSchedule(id);
  }

  @Post("run")
  run(@CurrentUser() actor: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.refresh.runNow(actor, id);
  }
}
