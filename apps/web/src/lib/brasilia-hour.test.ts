import { describe, expect, it } from "vitest";
import { brasiliaHour, brasiliaWeekday, describeSchedule, utcHour, utcWeekday } from "./format";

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

describe("describeSchedule", () => {
  const base = { hour: 6, minute: 0, interval: 1 };

  it("words each mode, with the time of day in Brasília", () => {
    expect(describeSchedule({ ...base, frequency: "daily" })).toBe("Diária às 03:00 (Brasília)");
    expect(describeSchedule({ ...base, frequency: "weekly", minute: 30 })).toBe("Semanal às 03:30 (Brasília)");
    expect(describeSchedule({ ...base, frequency: "days", interval: 3, hour: 0, minute: 5 })).toBe("A cada 3 dias às 21:05 (Brasília)");
    expect(describeSchedule({ ...base, frequency: "minutes", interval: 15 })).toBe("A cada 15 minutos");
    expect(describeSchedule({ ...base, frequency: "hours", interval: 6, minute: 20 })).toBe("A cada 6 horas, no minuto 20");
  });

  it("says toda hora for every 1 hour", () => {
    expect(describeSchedule({ ...base, frequency: "hours", minute: 45 })).toBe("Toda hora, no minuto 45");
  });
});

describe("weekday conversion between Brasília and UTC", () => {
  it("keeps the weekday when the hour does not cross midnight in UTC", () => {
    expect(utcWeekday(1, 10)).toBe(1);
    expect(brasiliaWeekday(1, 13)).toBe(1);
  });

  it("moves to the next UTC day when the Brasília time is 21:00 or later", () => {
    expect(utcWeekday(1, 21)).toBe(2);
    expect(utcWeekday(6, 23)).toBe(0);
    expect(brasiliaWeekday(2, 0)).toBe(1);
    expect(brasiliaWeekday(0, 2)).toBe(6);
  });

  it("round-trips every weekday and hour", () => {
    for (let weekday = 0; weekday < 7; weekday++)
      for (let hour = 0; hour < 24; hour++) expect(brasiliaWeekday(utcWeekday(weekday, hour), utcHour(hour))).toBe(weekday);
  });
});

describe("describeSchedule weekly with a weekday", () => {
  it("names the weekday in Brasília time", () => {
    expect(describeSchedule({ frequency: "weekly", hour: 13, minute: 0, interval: 1, weekday: 1 })).toBe("Toda segunda-feira às 10:00 (Brasília)");
    expect(describeSchedule({ frequency: "weekly", hour: 2, minute: 30, interval: 1, weekday: 0 })).toBe("Todo sábado às 23:30 (Brasília)");
  });
});
