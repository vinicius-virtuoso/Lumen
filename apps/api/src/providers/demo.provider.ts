import { Injectable } from "@nestjs/common";
import { RefreshResult, ReportProvider, ReportRecord, ReportViewModel } from "./report-provider";
import { genericSample, SAMPLES } from "./samples";

/** Serves built-in synthetic data. Every result is marked `simulated`. */
@Injectable()
export class DemoProvider implements ReportProvider {
  readonly id = "demo" as const;

  async getViewModel(report: ReportRecord): Promise<ReportViewModel> {
    const widgets = (report.externalRef && SAMPLES[report.externalRef]) || genericSample(report.id);
    return { title: report.name, widgets, lastRefreshedAt: report.lastRefreshedAt, simulated: true };
  }

  async refresh(report: ReportRecord): Promise<RefreshResult> {
    return {
      status: "succeeded",
      simulated: true,
      message: `Atualização simulada de "${report.name}" (modo demonstração).`,
      finishedAt: new Date(),
    };
  }
}
