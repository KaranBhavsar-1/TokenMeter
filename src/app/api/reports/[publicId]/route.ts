import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/security/client-ip";
import { z } from "zod";

import { checkPublicReportRateLimit } from "@/lib/reports/public-rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const paramsSchema = z.object({
  publicId: z.string().regex(/^[A-Za-z0-9_-]{32}$/),
});



function notFound() {
  return NextResponse.json(
    { success: false, message: "Report not found." },
    { status: 404 }
  );
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ publicId: string }> }
) {
  try {
    const { publicId } = await context.params;
    const parsedParams = paramsSchema.safeParse({ publicId });

    if (!parsedParams.success) {
      return notFound();
    }

    const clientIp = getClientIp(request.headers);

    if (!clientIp) {
      return NextResponse.json(
        { success: false, message: "Unable to identify request." },
        { status: 503 }
      );
    }

    const rateLimit = await checkPublicReportRateLimit(clientIp);

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many requests. Please try again later.",
        },
        { status: 429 }
      );
    }

    const { data: report, error } = await getSupabaseAdmin()
      .from("reports")
      .select(
        "public_id, created_at, workload_data, calculation_result, pricing_catalog_version, pricing_checked_at"
      )
      .eq("public_id", publicId)
      .eq("is_public", true)
      .maybeSingle();

    if (error) {
      console.error("Public report lookup failed:", error);

      return NextResponse.json(
        {
          success: false,
          message: "Unable to retrieve this report.",
        },
        { status: 500 }
      );
    }

    if (!report) {
      return notFound();
    }

    return NextResponse.json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error("Public report API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to retrieve this report.",
      },
      { status: 500 }
    );
  }
}