import { beforeAll, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSessionToken, verifySessionToken } from "@/lib/auth/session";
import { siteConfig } from "@/config/site";
import { chatRequestSchema, loginSchema, signupSchema } from "@/lib/validation/schemas";

describe("Authentication helpers and schemas", () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = "docuchat-test-signing-secret-key-2026";
  });

  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("SecurePass123!");
    expect(hash).not.toBe("SecurePass123!");
    expect(await verifyPassword("SecurePass123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens", async () => {
    const token = await signSessionToken({
      userId: "507f1f77bcf86cd799439011",
      email: "prashant@example.com",
      name: "Prashant Kumar",
    });

    const verified = await verifySessionToken(token);
    expect(verified).toEqual({
      userId: "507f1f77bcf86cd799439011",
      email: "prashant@example.com",
      name: "Prashant Kumar",
    });

    expect(await verifySessionToken(`${token}tampered`)).toBeNull();
  });

  it("validates signup, login, and chat request schemas", () => {
    expect(
      signupSchema.safeParse({
        name: "Prashant Kumar",
        email: "PRASHANT@EXAMPLE.COM",
        password: "Password123",
      }).success
    ).toBe(true);

    expect(
      signupSchema.safeParse({
        name: "A",
        email: "invalid-email",
        password: "short",
      }).success
    ).toBe(false);

    expect(
      loginSchema.safeParse({
        email: "user@example.com",
        password: "Password123",
      }).success
    ).toBe(true);

    expect(
      chatRequestSchema.safeParse({
        question: "Summarize page 1",
        documentIds: [],
      }).success
    ).toBe(false);
  });
});

describe("Developer branding configuration", () => {
  it("contains all mandatory Prashant Kumar branding fields", () => {
    expect(siteConfig.name).toBe("DocuChat");
    expect(siteConfig.developer.name).toBe("Prashant Kumar");
    expect(siteConfig.developer.attribution).toBe("Developed by Prashant Kumar");
    expect(siteConfig.developer.email).toBe("developer.prashant@gmail.com");
    expect(siteConfig.developer.emailHref).toBe("mailto:developer.prashant@gmail.com");
    expect(siteConfig.developer.phone).toBe("+91 8102985206");
    expect(siteConfig.developer.phoneHref).toBe("tel:+918102985206");
    expect(siteConfig.developer.githubUrl).toBe(
      "https://github.com/prashantkumardeveloper"
    );
  });
});
