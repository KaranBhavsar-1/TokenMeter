
import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/security/client-ip";
import { z } from "zod";
import { readLimitedRequestBody } from "@/lib/reports/request-body";
import { workloadLinesSchema } from "@/lib/workload-schema";
import { validatedCatalog } from "@/lib/pricing/catalog";
import { optimizeWorkloads } from "@/lib/pricing/engine/optimizer";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { checkReportRateLimit } from "@/lib/reports/rate-limit";

const MAX_REQUEST_BYTES = 64 * 1024;

const saveReportSchema = z.object({
  workloads: workloadLinesSchema,
}).strict();



export async function POST(request: NextRequest) {
  try {
    const bodyResult = await readLimitedRequestBody(
      request,
      MAX_REQUEST_BYTES
    );

    if (!bodyResult.success) {
      return NextResponse.json(
        { success: false, message: bodyResult.message },
        { status: bodyResult.status }
      );
    }

    let body: unknown;

    try {
      body = JSON.parse(bodyResult.text);
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request." },
        { status: 400 }
      );
    }

    const parsed = saveReportSchema.safeParse(body);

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

    const clientIp = getClientIp(request.headers);

    if (!clientIp) {
      return NextResponse.json(
        { success: false, message: "Unable to identify request." },
        { status: 503 }
      );
    }

    const rateLimit = await checkReportRateLimit(clientIp);

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many reports saved. Please try again later.",
        },
        { status: 429 }
      );
    }

    // Always calculate on the server. Never trust a client-supplied result.
    const result = optimizeWorkloads(
      parsed.data.workloads,
      validatedCatalog
    );

    const publicId = randomBytes(24).toString("base64url");

    const manageToken = randomBytes(32).toString("base64url");

    const manageTokenHash = createHash("sha256")
      .update(manageToken)
      .digest("hex");

    const { data, error } = await getSupabaseAdmin()
      .from("reports")
      .insert({
        public_id: publicId,
        manage_token_hash: manageTokenHash,
        workload_data: parsed.data.workloads,
        calculation_result: JSON.parse(JSON.stringify(result)),
        pricing_catalog_version: String(validatedCatalog.version),
        pricing_checked_at: validatedCatalog.checkedAt,
        is_public: false,
      })
      .select("id, public_id, created_at")
      .single();

    if (error || !data) {
      console.error("Report persistence error:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to save your report. Please try again.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          reportId: data.id,
          publicId: data.public_id,
          manageToken,
          createdAt: data.created_at,
          isPublic: false,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Report API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to save your report.",
      },
      { status: 500 }
    );
  }
}
