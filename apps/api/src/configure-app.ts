import { INestApplication } from "@nestjs/common";
import helmet from "helmet";

/** Settings shared by main.ts and the integration tests. */
export function configureApp(app: INestApplication): void {
  app.use(helmet());
  const hops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (hops > 0) {
    (app.getHttpAdapter().getInstance() as { set(key: string, value: unknown): void }).set("trust proxy", hops);
  }
}
