import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { CreateGroupInput, createGroupSchema } from "@lumen/shared";
import { AuthUser } from "../auth/auth.service";
import { CurrentUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { ZodPipe } from "../common/zod.pipe";
import { GroupsService } from "./groups.service";

@Controller("groups")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("ADMIN", "MANAGER")
export class GroupsController {
  constructor(private readonly groups: GroupsService) {}

  @Get()
  list() {
    return this.groups.list();
  }

  @Post()
  create(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(createGroupSchema)) body: CreateGroupInput) {
    return this.groups.create(actor, body);
  }

  @Patch(":id")
  rename(
    @CurrentUser() actor: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(createGroupSchema)) body: CreateGroupInput,
  ) {
    return this.groups.rename(actor, id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  remove(@CurrentUser() actor: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.groups.remove(actor, id);
  }

  @Put(":id/members/:userId")
  addMember(
    @CurrentUser() actor: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Param("userId", ParseUUIDPipe) userId: string,
  ) {
    return this.groups.addMember(actor, id, userId);
  }

  @Delete(":id/members/:userId")
  @HttpCode(204)
  removeMember(
    @CurrentUser() actor: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Param("userId", ParseUUIDPipe) userId: string,
  ) {
    return this.groups.removeMember(actor, id, userId);
  }
}
