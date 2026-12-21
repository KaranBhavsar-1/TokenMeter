import { isIP } from "node:net";

/**
 * Reads the client IP supplied by Vercel's trusted ingress.
 *
 * This application expects direct Vercel ingress, without an additional
 * reverse proxy. Vercel overwrites x-forwarded-for at its edge.
 *
 * Do not fall back to x-real-ip or user-controlled application headers.
 */
export function getClientIp(headers: Headers): string | null {
  const forwardedFor = headers.get("x-forwarded-for")?.trim();

  if (!forwardedFor || forwardedFor.includes(",")) {
    return null;
  }

  return isIP(forwardedFor) !== 0 ? forwardedFor : null;
}
