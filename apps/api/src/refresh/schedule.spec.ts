import { advance, firstRunAt, type ScheduleSpec } from "./schedule";

const at = (iso: string) => new Date(iso);
const spec = (partial: Partial<ScheduleSpec> & Pick<ScheduleSpec, "frequency">): ScheduleSpec => ({ hour: 0, minute: 0, interval: 1, ...partial });

describe("firstRunAt", () => {
  describe("daily, weekly and days (a time of day)", () => {
    it("is today at the time when it is still ahead", () => {
      expect(firstRunAt(at("2026-12-19T05:30:00Z"), spec({ frequency: "daily", hour: 6 })).toISOString()).toBe("2026-12-19T06:00:00.000Z");
    });

    it("is tomorrow when the time is now or already past (strictly after now)", () => {
      expect(firstRunAt(at("2026-12-19T06:00:00Z"), spec({ frequency: "daily", hour: 6 })).toISOString()).toBe("2026-12-20T06:00:00.000Z");
    });

    it("crosses the end of the year", () => {
      expect(firstRunAt(at("2026-12-31T23:10:00Z"), spec({ frequency: "weekly", hour: 6 })).toISOString()).toBe("2027-01-01T06:00:00.000Z");
    });

    it("honors the minute", () => {
      expect(firstRunAt(at("2026-12-19T06:10:00Z"), spec({ frequency: "days", hour: 6, minute: 30, interval: 3 })).toISOString()).toBe("2026-12-19T06:30:00.000Z");
      expect(firstRunAt(at("2026-12-19T06:30:00Z"), spec({ frequency: "daily", hour: 6, minute: 30 })).toISOString()).toBe("2026-12-20T06:30:00.000Z");
    });
  });

  describe("weekly with a weekday", () => {
    // 2026-12-19 is a Saturday.
    it("is the next chosen weekday at the time", () => {
      expect(firstRunAt(at("2026-12-19T12:00:00Z"), spec({ frequency: "weekly", hour: 6, weekday: 1 })).toISOString()).toBe("2026-12-21T06:00:00.000Z");
      expect(firstRunAt(at("2026-12-19T12:00:00Z"), spec({ frequency: "weekly", hour: 6, weekday: 0 })).toISOString()).toBe("2026-12-20T06:00:00.000Z");
    });

    it("is today when it is that weekday and the time is still ahead, otherwise a week later", () => {
      expect(firstRunAt(at("2026-12-19T05:30:00Z"), spec({ frequency: "weekly", hour: 6, weekday: 6 })).toISOString()).toBe("2026-12-19T06:00:00.000Z");
      expect(firstRunAt(at("2026-12-19T06:00:00Z"), spec({ frequency: "weekly", hour: 6, weekday: 6 })).toISOString()).toBe("2026-12-26T06:00:00.000Z");
    });

    it("crosses the end of the year", () => {
      expect(firstRunAt(at("2026-12-31T12:00:00Z"), spec({ frequency: "weekly", hour: 9, minute: 15, weekday: 5 })).toISOString()).toBe("2027-01-01T09:15:00.000Z");
    });
  });

  describe("minutes", () => {
    it("is one interval from now", () => {
      expect(firstRunAt(at("2026-12-19T10:07:30Z"), spec({ frequency: "minutes", interval: 15 })).toISOString()).toBe("2026-12-19T10:22:30.000Z");
    });
  });

  describe("hours", () => {
    it("is the next slot at the chosen minute, this hour when still ahead", () => {
      expect(firstRunAt(at("2026-12-19T10:10:00Z"), spec({ frequency: "hours", minute: 30, interval: 6 })).toISOString()).toBe("2026-12-19T10:30:00.000Z");
    });

    it("moves to the next hour when the minute has passed", () => {
      expect(firstRunAt(at("2026-12-19T10:30:00Z"), spec({ frequency: "hours", minute: 30 })).toISOString()).toBe("2026-12-19T11:30:00.000Z");
      expect(firstRunAt(at("2026-12-19T23:45:00Z"), spec({ frequency: "hours", minute: 15 })).toISOString()).toBe("2026-12-20T00:15:00.000Z");
    });
  });
});

describe("advance", () => {
  it("daily: steps one day at a time from the slot that was due, never drifting", () => {
    expect(advance(at("2026-12-17T06:00:00Z"), spec({ frequency: "daily", hour: 6 }), at("2026-12-19T12:00:00Z")).toISOString()).toBe("2026-12-20T06:00:00.000Z");
  });

  it("weekly: steps seven days", () => {
    expect(advance(at("2026-12-10T06:00:00Z"), spec({ frequency: "weekly", hour: 6 }), at("2026-12-19T12:00:00Z")).toISOString()).toBe("2026-12-24T06:00:00.000Z");
  });

  it("always moves at least one step, even when run a few seconds late", () => {
    expect(advance(at("2026-12-19T06:00:00Z"), spec({ frequency: "daily", hour: 6 }), at("2026-12-19T06:00:05Z")).toISOString()).toBe("2026-12-20T06:00:00.000Z");
    expect(advance(at("2026-12-19T06:00:00Z"), spec({ frequency: "weekly", hour: 6 }), at("2026-12-19T06:00:05Z")).toISOString()).toBe("2026-12-26T06:00:00.000Z");
  });

  it("days: steps N days", () => {
    expect(advance(at("2026-12-10T06:00:00Z"), spec({ frequency: "days", hour: 6, interval: 3 }), at("2026-12-19T12:00:00Z")).toISOString()).toBe("2026-12-22T06:00:00.000Z");
  });

  it("hours: steps N hours at the same minute, skipping the slots missed while the app was down", () => {
    expect(advance(at("2026-12-19T00:30:00Z"), spec({ frequency: "hours", minute: 30, interval: 6 }), at("2026-12-19T13:00:00Z")).toISOString()).toBe("2026-12-19T18:30:00.000Z");
  });

  it("minutes: steps N minutes without running the missed ones", () => {
    expect(advance(at("2026-12-19T10:00:00Z"), spec({ frequency: "minutes", interval: 15 }), at("2026-12-19T10:40:00Z")).toISOString()).toBe("2026-12-19T10:45:00.000Z");
    expect(advance(at("2026-12-19T10:00:00Z"), spec({ frequency: "minutes", interval: 15 }), at("2026-12-19T10:00:30Z")).toISOString()).toBe("2026-12-19T10:15:00.000Z");
  });
});
