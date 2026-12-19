import { advance, firstRunAt } from "./schedule";

const at = (iso: string) => new Date(iso);

describe("schedule arithmetic (UTC)", () => {
  describe("firstRunAt", () => {
    it("is today at the hour when the hour is still ahead", () => {
      expect(firstRunAt(at("2026-12-19T05:30:00Z"), 6).toISOString()).toBe("2026-12-19T06:00:00.000Z");
    });

    it("is tomorrow when the hour is exactly now (strictly after now)", () => {
      expect(firstRunAt(at("2026-12-19T06:00:00Z"), 6).toISOString()).toBe("2026-12-20T06:00:00.000Z");
    });

    it("is tomorrow when the hour has passed, across a month boundary", () => {
      expect(firstRunAt(at("2026-12-31T23:10:00Z"), 6).toISOString()).toBe("2027-01-01T06:00:00.000Z");
    });
  });

  describe("advance", () => {
    it("moves a daily schedule to the first slot after now, keeping the hour", () => {
      expect(advance(at("2026-12-17T06:00:00Z"), "daily", at("2026-12-19T12:00:00Z")).toISOString()).toBe("2026-12-20T06:00:00.000Z");
    });

    it("moves a weekly schedule in steps of 7 days until after now", () => {
      expect(advance(at("2026-12-10T06:00:00Z"), "weekly", at("2026-12-19T12:00:00Z")).toISOString()).toBe("2026-12-24T06:00:00.000Z");
    });

    it("moves a just-run schedule by exactly one step", () => {
      expect(advance(at("2026-12-19T06:00:00Z"), "daily", at("2026-12-19T06:00:05Z")).toISOString()).toBe("2026-12-20T06:00:00.000Z");
      expect(advance(at("2026-12-19T06:00:00Z"), "weekly", at("2026-12-19T06:00:05Z")).toISOString()).toBe("2026-12-26T06:00:00.000Z");
    });
  });
});
