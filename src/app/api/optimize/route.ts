import { NextRequest, NextResponse } from "next/server";

import { workloadLinesSchema } from "@/lib/workload-schema";
import { validatedCatalog } from "@/lib/pricing/catalog";
import { optimizeWorkloads } from "@/lib/pricing/engine/optimizer";
import { readLimitedRequestBody } from "@/lib/reports/request-body";

const MAX_OPTIMIZE_BODY_BYTES = 64 * 1024;

export async function POST(request: NextRequest) {
  try {
    const limitedBody = await readLimitedRequestBody(
      request,
      MAX_OPTIMIZE_BODY_BYTES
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

    if (
      !body ||
      typeof body !== "object" ||
      !("workloads" in body)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "A workloads array is required.",
        },
        { status: 400 }
      );
    }

    const parsed = workloadLinesSchema.safeParse(body.workloads);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "One or more workload entries are invalid.",
          errors: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const result = optimizeWorkloads(
      parsed.data,
      validatedCatalog
    );

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error(
      "Optimization API error:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to calculate workload optimization.",
      },
      { status: 500 }
    );
  }
}
