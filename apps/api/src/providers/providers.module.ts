import { Module } from "@nestjs/common";
import { DemoProvider } from "./demo.provider";
import { REPORT_PROVIDER, ReportProvider } from "./report-provider";

export function createProvider(name: string): ReportProvider {
  if (name === "demo") return new DemoProvider();
  throw new Error(`Unsupported REPORT_PROVIDER "${name}" (expected "demo")`);
}

@Module({
  providers: [{ provide: REPORT_PROVIDER, useFactory: () => createProvider(process.env.REPORT_PROVIDER ?? "demo") }],
  exports: [REPORT_PROVIDER],
})
export class ProvidersModule {}
