import { describe, expect, it } from "vitest";
import { brasiliaHour } from "./format";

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
