import { describe, expect, it } from "vitest";

import { getClientIp } from "./client-ip";

describe("getClientIp", () => {
  it("accepts a valid IPv4 address", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10",
    });

    expect(getClientIp(headers)).toBe("203.0.113.10");
  });

  it("accepts a valid IPv6 address", () => {
    const headers = new Headers({
      "x-forwarded-for": "2001:db8::1",
    });

    expect(getClientIp(headers)).toBe("2001:db8::1");
  });

  it("trims surrounding whitespace", () => {
    const headers = new Headers({
      "x-forwarded-for": " 203.0.113.10 ",
    });

    expect(getClientIp(headers)).toBe("203.0.113.10");
  });

  it("rejects a missing forwarded IP", () => {
    expect(getClientIp(new Headers())).toBeNull();
  });

  it("does not fall back to x-real-ip", () => {
    const headers = new Headers({
      "x-real-ip": "203.0.113.10",
    });

    expect(getClientIp(headers)).toBeNull();
  });

  it("rejects malformed IP values", () => {
    const headers = new Headers({
      "x-forwarded-for": "not-an-ip",
    });

    expect(getClientIp(headers)).toBeNull();
  });

  it("rejects comma-separated forwarded IP chains", () => {
    const headers = new Headers({
      "x-forwarded-for": "203.0.113.10, 198.51.100.20",
    });

    expect(getClientIp(headers)).toBeNull();
  });
});
