import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/security/client-ip";

import { intakeRequestSchema } from "@/lib/intake/request-schema";
import { runIntake } from "@/lib/intake/service";
import { checkIntakeRateLimit } from "@/lib/intake/rate-limit";
import { readLimitedRequestBody } from "@/lib/reports/request-body";

import {
  reserveGeminiBudget,
  settleGeminiReservation,
  releaseGeminiReservation,
} from "@/lib/intake/usage-guard";

const MAX_INTAKE_BODY_BYTES = 8 * 1024;

export async function POST(request: NextRequest) {
  let reservation:
    | Awaited<ReturnType<typeof reserveGeminiBudget>>
    | null = null;

  try {
    const limitedBody = await readLimitedRequestBody(
      request,
      MAX_INTAKE_BODY_BYTES
    );

    if (!limitedBody.success) {
      return NextResponse.json(
        { success: false, message: limitedBody.message },
        { status: limitedBody.status }
      );
    }

    let body: unknown;

    try {
      body = JSON.parse(limitedBody.text);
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

    const clientIp = getClientIp(request.headers);

    if (!clientIp) {
      return NextResponse.json(
        { success: false, message: "Unable to identify request." },
        { status: 503 }
      );
    }

    const rateLimit = await checkIntakeRateLimit(clientIp);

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
              Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))
            ),
          },
        }
      );
    }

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

    const result = await runIntake(validation.data.description);

    if (!result.success) {
      if (result.status === "unavailable") {
        await releaseGeminiReservation(reservation);
      }

      return NextResponse.json(result, { status: 503 });
    }

    const { promptTokens, candidateTokens, thoughtsTokens } = result.usage;

    if (promptTokens !== null && candidateTokens !== null) {
      const outputTokens = candidateTokens + (thoughtsTokens ?? 0);

      await settleGeminiReservation(
        reservation,
        promptTokens,
        outputTokens
      );

      reservation = null;
    }

    const workloads = result.data.workloads.map((workload) => {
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
    });

    return NextResponse.json({
      success: true,
      data: { workloads },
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
