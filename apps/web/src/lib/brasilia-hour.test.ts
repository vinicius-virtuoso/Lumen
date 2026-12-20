import { describe, expect, it } from "vitest";
import { brasiliaHour, utcHour } from "./format";

describe("brasiliaHour", () => {
  it("subtracts three hours from UTC", () => {
    expect(brasiliaHour(6)).toBe("03");
    expect(brasiliaHour(23)).toBe("20");
  });

  it("wraps to the previous day before 03:00 UTC", () => {
    expect(brasiliaHour(0)).toBe("21");
    expect(brasiliaHour(2)).toBe("23");
  });
});

describe("utcHour", () => {
  it("adds three hours and wraps past midnight", () => {
    expect(utcHour(3)).toBe(6);
    expect(utcHour(21)).toBe(0);
    expect(utcHour(23)).toBe(2);
  });
});
