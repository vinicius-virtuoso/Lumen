import { CanActivate, ExecutionContext, Inject, Injectable, UnauthorizedException, createParamDecorator } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { eq } from "drizzle-orm";
import { DB, Db } from "../db/db.module";
import { users } from "../db/schema";
import { AuthUser } from "./auth.service";

/** Verifies the Bearer token, then loads the user so role changes and deletions apply immediately. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    @Inject(DB) private readonly db: Db,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const header: string | undefined = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new UnauthorizedException();

    let sub: string;
    try {
      ({ sub } = await this.jwt.verifyAsync<{ sub: string }>(header.slice(7)));
    } catch {
      throw new UnauthorizedException();
    }

    const [user] = await this.db.select({ id: users.id, role: users.role }).from(users).where(eq(users.id, sub)).limit(1);
    if (!user) throw new UnauthorizedException();

    req.user = { id: user.id, role: user.role } satisfies AuthUser;
    return true;
  }
}

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  return ctx.switchToHttp().getRequest().user;
});
