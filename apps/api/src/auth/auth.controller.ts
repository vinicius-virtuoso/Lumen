import { Body, Controller, Get, Inject, NotFoundException, Post, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { eq } from "drizzle-orm";
import { demoLoginSchema, LoginInput, loginSchema, refreshTokenSchema } from "@lumen/shared";
import { z } from "zod";
import { ZodPipe } from "../common/zod.pipe";
import { DB, Db } from "../db/db.module";
import { users } from "../db/schema";
import { AuthService, AuthUser, TokenPair } from "./auth.service";
import { CurrentUser, JwtAuthGuard } from "./jwt-auth.guard";

type DemoLoginInput = z.infer<typeof demoLoginSchema>;

const authLimit =() => Number(process.env.THROTTLE_AUTH_LIMIT ?? 5);

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    @Inject(DB) private readonly db: Db,
  ) {}

  @Post("login")
  @Throttle({ default: { limit: authLimit, ttl: 60_000 } })
  login(@Body(new ZodPipe(loginSchema)) body: LoginInput): Promise<TokenPair> {
    return this.auth.login(body.email, body.password);
  }

  /** One-click sessions for the public demo; does not exist unless DEMO_MODE=true. */
  @Post("demo")
  @Throttle({ default: { limit: authLimit, ttl: 60_000 } })
  demo(@Body(new ZodPipe(demoLoginSchema)) body: DemoLoginInput): Promise<TokenPair> {
    if (process.env.DEMO_MODE !== "true") throw new NotFoundException();
    return this.auth.demoLogin(body.role);
  }

  @Post("refresh")
  refresh(@Body(new ZodPipe(refreshTokenSchema)) body: { refreshToken: string }): Promise<TokenPair> {
    return this.auth.refresh(body.refreshToken);
  }

  @Post("logout")
  async logout(@Body(new ZodPipe(refreshTokenSchema)) body: { refreshToken: string }): Promise<void> {
    await this.auth.logout(body.refreshToken);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() current: AuthUser) {
    const [user] = await this.db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role })
      .from(users)
      .where(eq(users.id, current.id));
    return user;
  }
}
