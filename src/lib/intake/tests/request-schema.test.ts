import { describe, expect, it } from "vitest";
import { intakeRequestSchema } from "../request-schema";

describe("intakeRequestSchema", () => {
  it("accepts a valid description", () => {
    const result = intakeRequestSchema.safeParse({
      description:
        "We use GPT-4.1 for customer support.",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an empty description", () => {
    const result = intakeRequestSchema.safeParse({
      description: "",
    });

    expect(result.success).toBe(false);
  });

  it("rejects descriptions longer than 3000 characters", () => {
    const result = intakeRequestSchema.safeParse({
      description: "a".repeat(3001),
    });

    expect(result.success).toBe(false);
  });

  it("rejects missing descriptions", () => {
    const result = intakeRequestSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it("rejects unexpected properties", () => {
    const result = intakeRequestSchema.safeParse({
      description: "Valid description here.",
      email: "test@example.com",
    });

    expect(result.success).toBe(false);
  });
});