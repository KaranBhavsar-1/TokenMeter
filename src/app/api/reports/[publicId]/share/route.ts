
import {
  createHash,
  timingSafeEqual,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/security/client-ip";
import { z } from "zod";

import { checkShareRateLimit } from "@/lib/reports/share-rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { readLimitedRequestBody } from "@/lib/reports/request-body";

const MAX_REQUEST_BYTES = 1024;

const paramsSchema = z.object({
  publicId: z.string().regex(/^[A-Za-z0-9_-]{32}$/),
});

const shareSchema = z.object({
  isPublic: z.boolean(),
}).strict();



function unauthorized() {
  return NextResponse.json(
    { success: false, message: "Invalid report or management token." },
    { status: 401 }
  );
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ publicId: string }> }
) {
  try {
    const { publicId } = await context.params;
    const validParams = paramsSchema.safeParse({ publicId });

    if (!validParams.success) {
      return unauthorized();
    }

    const authorization = request.headers.get("authorization");
    const tokenMatch = authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/);

    if (!tokenMatch) {
      return unauthorized();
    }

    const clientIp = getClientIp(request.headers);

    if (!clientIp) {
      return NextResponse.json(
        { success: false, message: "Unable to identify request." },
        { status: 503 }
      );
    }

    const rateLimit = await checkShareRateLimit(clientIp);

    if (!rateLimit.success) {
      return NextResponse.json(
        { success: false, message: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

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

    const parsed = shareSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "A valid isPublic boolean is required." },
        { status: 400 }
      );
    }

    const manageTokenHash = createHash("sha256")
      .update(tokenMatch[1])
      .digest("hex");

    const { data: report, error: lookupError } = await getSupabaseAdmin()
      .from("reports")
      .select("id, manage_token_hash")
      .eq("public_id", publicId)
      .maybeSingle();

    if (lookupError) {
      console.error("Report authorization lookup failed:", lookupError);
      return NextResponse.json(
        { success: false, message: "Unable to update sharing settings." },
        { status: 500 }
      );
    }

    if (
      !report?.manage_token_hash ||
      !/^[a-f0-9]{64}$/.test(report.manage_token_hash)
    ) {
      return unauthorized();
    }

    const storedHash = Buffer.from(report.manage_token_hash, "hex");
    const suppliedHash = Buffer.from(manageTokenHash, "hex");

    if (
      storedHash.length !== suppliedHash.length ||
      !timingSafeEqual(storedHash, suppliedHash)
    ) {
      return unauthorized();
    }

    const { data: updatedReport, error: updateError } =
      await getSupabaseAdmin()
        .from("reports")
        .update({ is_public: parsed.data.isPublic })
        .eq("id", report.id)
        .eq("manage_token_hash", manageTokenHash)
        .select("is_public")
        .maybeSingle();

    if (updateError) {
      console.error("Report sharing update failed:", updateError);
      return NextResponse.json(
        { success: false, message: "Unable to update sharing settings." },
        { status: 500 }
      );
    }

    if (!updatedReport) {
      return unauthorized();
    }

    return NextResponse.json({
      success: true,
      data: {
        isPublic: updatedReport.is_public,
      },
    });
  } catch (error) {
    console.error("Report sharing API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update sharing settings." },
      { status: 500 }
    );
  }
}
