import { hashPassword, verifyPassword } from "./password";

describe("password hashing", () => {
  it("hashPassword produces an argon2id hash that verifyPassword accepts", async () => {
    const hash = await hashPassword("correct-horse-battery");

    expect(hash.startsWith("$argon2id$")).toBe(true);
    expect(await verifyPassword(hash, "correct-horse-battery")).toBe(true);
  });

  it("verifyPassword rejects a different password and a malformed hash", async () => {
    const hash = await hashPassword("correct-horse-battery");

    expect(await verifyPassword(hash, "wrong-password")).toBe(false);
    expect(await verifyPassword("not-a-hash", "correct-horse-battery")).toBe(false);
  });
});
