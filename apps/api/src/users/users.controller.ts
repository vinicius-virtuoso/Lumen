import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { CreateUserInput, createUserSchema, UpdateUserInput, updateUserSchema } from "@lumen/shared";
import { AuthUser } from "../auth/auth.service";
import { CurrentUser, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { Roles, RolesGuard } from "../auth/roles.guard";
import { ZodPipe } from "../common/zod.pipe";
import { UsersService } from "./users.service";

@Controller("users")
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Managers need the list to grant access, but cannot change accounts. */
  @Get()
  @Roles("ADMIN", "MANAGER")
  list() {
    return this.users.list();
  }

  @Post()
  @Roles("ADMIN")
  create(@CurrentUser() actor: AuthUser, @Body(new ZodPipe(createUserSchema)) body: CreateUserInput) {
    return this.users.create(actor, body);
  }

  @Patch(":id")
  @Roles("ADMIN")
  update(
    @CurrentUser() actor: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body(new ZodPipe(updateUserSchema)) body: UpdateUserInput,
  ) {
    return this.users.update(actor, id, body);
  }

  @Delete(":id")
  @Roles("ADMIN")
  @HttpCode(204)
  remove(@CurrentUser() actor: AuthUser, @Param("id", ParseUUIDPipe) id: string) {
    return this.users.remove(actor, id);
  }
}
