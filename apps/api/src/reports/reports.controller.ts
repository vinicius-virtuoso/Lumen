import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { CreateReportInput, createReportSchema, UpdateReportInput, updateReportSchema } from "@lumen/shared";
import { AuthUser } from "../auth/auth.service";
import { CurrentUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { ZodPipe } from "../common/zod.pipe";
import { PermissionsService } from "./permissions.service";
import { ReportsService } from "./reports.service";

const uuid = new ParseUUIDPipe();

@Controller("reports")
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReportsController {
  constructor(
    private readonly reports: ReportsService,
    private readonly permissions: PermissionsService,
  ) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.reports.list(user);
  }

  @Get(":id")
  get(@CurrentUser() user: AuthUser, @Param("id", uuid) id: string) {
    return this.reports.get(user, id);
  }

  @Get(":id/view")
  view(@CurrentUser() user: AuthUser, @Param("id", uuid) id: string) {
    return this.reports.view(user, id);
  }

  @Post()
  @Roles("ADMIN", "MANAGER")
  create(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(createReportSchema)) body: CreateReportInput) {
    return this.reports.create(actor, body);
  }

  @Patch(":id")
  @Roles("ADMIN", "MANAGER")
  update(
    @CurrentUser() actor: AuthUser,
    @Param("id", uuid) id: string,
    @Body(new ZodPipe(updateReportSchema)) body: UpdateReportInput,
  ) {
    return this.reports.update(actor, id, body);
  }

  @Get(":id/permissions")
  @Roles("ADMIN", "MANAGER")
  listPermissions(@Param("id", uuid) id: string) {
    return this.permissions.listPermissions(id);
  }

  @Put(":id/permissions/groups/:groupId")
  @Roles("ADMIN", "MANAGER")
  grantGroup(@CurrentUser() actor: AuthUser, @Param("id", uuid) id: string, @Param("groupId", uuid) groupId: string) {
    return this.permissions.grantToGroup(actor, id, groupId);
  }

  @Delete(":id/permissions/groups/:groupId")
  @Roles("ADMIN", "MANAGER")
  @HttpCode(204)
  revokeGroup(@CurrentUser() actor: AuthUser, @Param("id", uuid) id: string, @Param("groupId", uuid) groupId: string) {
    return this.permissions.revokeFromGroup(actor, id, groupId);
  }

  @Put(":id/permissions/users/:userId")
  @Roles("ADMIN", "MANAGER")
  grantUser(@CurrentUser() actor: AuthUser, @Param("id", uuid) id: string, @Param("userId", uuid) userId: string) {
    return this.permissions.grantToUser(actor, id, userId);
  }

  @Delete(":id/permissions/users/:userId")
  @Roles("ADMIN", "MANAGER")
  @HttpCode(204)
  revokeUser(@CurrentUser() actor: AuthUser, @Param("id", uuid) id: string, @Param("userId", uuid) userId: string) {
    return this.permissions.revokeFromUser(actor, id, userId);
  }
}
