
import { NextRequest, NextResponse } from "next/server";

import { intakeRequestSchema } from "@/lib/intake/request-schema";
import { runIntake } from "@/lib/intake/service";
import { checkIntakeRateLimit } from "@/lib/intake/rate-limit";

import {
  reserveGeminiBudget,
  settleGeminiReservation,
  releaseGeminiReservation,
} from "@/lib/intake/usage-guard";

// export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  let reservation:
    | Awaited<ReturnType<typeof reserveGeminiBudget>>
    | null = null;

  try {
    // 1. Validate request body.
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: "Request body must contain valid JSON.",
        },
        { status: 400 }
      );
    }

    const validation = intakeRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid workload description.",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    // 2. Identify the request IP.
    const forwardedFor =
      request.headers.get("x-forwarded-for");

    const ip =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip");

    if (!ip) {
      return NextResponse.json(
        {
          success: false,
          message: "Unable to identify request.",
        },
        { status: 400 }
      );
    }

    // 3. Apply rate limit BEFORE Gemini.
    const rateLimit = await checkIntakeRateLimit(ip);

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          success: false,
          status: "rate_limited",
          message: "You have reached the AI intake limit. Please use manual entry.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(
              Math.max(
                1,
                Math.ceil(
                  (rateLimit.reset - Date.now()) / 1000
                )
              )
            ),
          },
        }
      );
    }

    // 4. Reserve daily budget atomically BEFORE Gemini.
    reservation = await reserveGeminiBudget();

    if (!reservation) {
      return NextResponse.json(
        {
          success: false,
          status: "daily_budget_reached",
          message: "AI intake has reached its daily budget. Manual entry remains available.",
        },
        { status: 503 }
      );
    }

    // 5. Run extraction.
    const result = await runIntake(
      validation.data.description
    );

    if (!result.success) {
      // No API call was made when Gemini is not configured.
      // For timeouts and other failures, retain the reservation
      // because server-side processing may still have occurred.
      if (result.status === "unavailable") {
        await releaseGeminiReservation(reservation);
      }

      return NextResponse.json(result, {
        status: 503,
      });
    }

    // 6. Settle using actual usage metadata.
    const { promptTokens, candidateTokens, thoughtsTokens } =
      result.usage;

    if (
      promptTokens !== null &&
      candidateTokens !== null
    ) {
      // Gemini thinking tokens are billed at the output rate.
      // They are counted separately from candidate tokens.
      const outputTokens =
        candidateTokens + (thoughtsTokens ?? 0);

      await settleGeminiReservation(
        reservation,
        promptTokens,
        outputTokens
      );

      reservation = null;
    }

    // If usage metadata is missing, keep the reservation
    // temporarily rather than recording an invented cost.

    // 7. Return reviewable draft.
    const workloads = result.data.workloads.map(
      (workload) => {
        const fields = workload as Record<
          string,
          { value: unknown; inferred: boolean }
        >;

        const inferredFields = Object.entries(fields)
          .filter(([, field]) => field.inferred)
          .map(([name]) => name);

        const missingFields = Object.entries(fields)
          .filter(([, field]) => field.value === null)
          .map(([name]) => name);

        return {
          ...workload,
          inferredFields,
          missingFields,
        };
      }
    );

    return NextResponse.json({
      success: true,
      data: {
        workloads,
      },
    });
  } catch (error) {
    console.error(
      "Intake API failure:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        success: false,
        status: "failed",
        message: "AI intake is unavailable. Please use manual entry.",
      },
      { status: 503 }
    );
  }
}
