import { describe, expect, it } from "vitest";
import { navFor } from "./nav";

const hrefs = (role: Parameters<typeof navFor>[0]) => navFor(role).map((item) => item.href);

describe("navFor", () => {
  it("shows a USER only the reports", () => {
    expect(hrefs("USER")).toEqual(["/reports"]);
  });

  it("shows a MANAGER the admin screens except users", () => {
    expect(hrefs("MANAGER")).toContain("/admin/reports");
    expect(hrefs("MANAGER")).not.toContain("/admin/users");
  });

  it("shows an ADMIN everything", () => {
    expect(hrefs("ADMIN")).toContain("/admin/users");
  });
});
