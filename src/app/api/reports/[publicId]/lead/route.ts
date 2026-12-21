
import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/security/client-ip";
import { Resend } from "resend";
import { z } from "zod";

import { checkLeadRateLimit } from "@/lib/reports/lead-rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { readLimitedRequestBody } from "@/lib/reports/request-body";
import type { OptimizerResult } from "@/lib/pricing/engine/optimizer";

const MAX_REQUEST_BYTES = 4 * 1024;

const paramsSchema = z.object({
  publicId: z.string().regex(/^[A-Za-z0-9_-]{32}$/),
});

const spendBands = [
  "under_1000",
  "1000_5000",
  "5000_20000",
  "20000_100000",
  "over_100000",
  "prefer_not_to_say",
] as const;

const leadSchema = z.object({
  email: z.string().trim().email().max(254),
  companyName: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).optional(),
  monthlySpendBand: z.enum(spendBands).optional(),
  consent: z.literal(true),
}).strict();



function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ publicId: string }> }
) {
  try {
    const { publicId } = await context.params;
    const parsedParams = paramsSchema.safeParse({ publicId });

    if (!parsedParams.success) {
      return NextResponse.json(
        { success: false, message: "Report not found." },
        { status: 404 }
      );
    }

    const clientIp = getClientIp(request.headers);

    if (!clientIp) {
      return NextResponse.json(
        { success: false, message: "Unable to identify request." },
        { status: 503 }
      );
    }

    const rateLimit = await checkLeadRateLimit(clientIp);

    if (!rateLimit.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Too many submissions. Please try again later.",
        },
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

    const parsed = leadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Please provide a valid email and accept the consent requirement.",
          errors: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { data: report, error: reportError } = await getSupabaseAdmin()
      .from("reports")
      .select("id, public_id, calculation_result")
      .eq("public_id", publicId)
      .eq("is_public", true)
      .maybeSingle();

    if (reportError) {
      console.error("Lead report lookup failed:", reportError);

      return NextResponse.json(
        { success: false, message: "Unable to process your submission." },
        { status: 500 }
      );
    }

    if (!report) {
      return NextResponse.json(
        { success: false, message: "Report not found." },
        { status: 404 }
      );
    }

    const { error: insertError } = await getSupabaseAdmin()
      .from("leads")
      .insert({
        report_id: report.id,
        email: parsed.data.email.toLowerCase(),
        company_name: parsed.data.companyName || null,
        role: parsed.data.role || null,
        monthly_spend_band: parsed.data.monthlySpendBand || null,
        consent: true,
        consent_at: new Date().toISOString(),
      });

    if (insertError) {
      console.error("Lead persistence error:", insertError);

      return NextResponse.json(
        { success: false, message: "Unable to save your submission." },
        { status: 500 }
      );
    }

    // The lead is persisted before attempting email delivery.
    // Email failure must not delete or roll back the saved lead.
    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.RESEND_FROM_EMAIL;

    let emailSent = false;

    try {
      if (!apiKey || !fromEmail) {
        throw new Error("RESEND_ENV_MISSING");
      }

      const appUrl = new URL(
        process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
      );

      if (!["http:", "https:"].includes(appUrl.protocol)) {
        throw new Error("INVALID_APP_URL");
      }

      const reportUrl = new URL(
        `/reports/${report.public_id}`,
        appUrl.origin
      ).toString();

      const result = report.calculation_result as unknown as OptimizerResult;

      const money = (amount: number) =>
        new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: result.currency,
          maximumFractionDigits: 2,
        }).format(amount);

      const workloadHtml = result.workloads
        .map(
          (workload) => `
            <tr>
              <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">
                ${escapeHtml(workload.workloadId)}
              </td>
              <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">
                ${escapeHtml(workload.recommendedModel)}
              </td>
              <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">
                ${money(workload.currentCost)}
              </td>
              <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">
                ${money(workload.optimizedCost)}
              </td>
            </tr>
          `
        )
        .join("");

      const workloadText = result.workloads
        .map(
          (workload) =>
            `- ${workload.workloadId}: ${workload.recommendedModel}\n  Current: ${money(workload.currentCost)} | Optimized: ${money(workload.optimizedCost)}\n  ${workload.recommendationReason}`
        )
        .join("\n\n");

      const resend = new Resend(apiKey);

      const { error: emailError } = await resend.emails.send({
        from: fromEmail,
        to: parsed.data.email.toLowerCase(),
        subject: "Your Meterline AI workload report",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 650px; margin: auto; color: #0f172a; line-height: 1.6;">
            <h1>Your Meterline report is ready</h1>
            <p>Here is a summary of your AI workload optimization results.</p>

            <table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
              <tr><td style="padding: 10px;">Current monthly spend</td><td style="padding: 10px; text-align: right;"><strong>${money(result.currentMonthlySpend)}</strong></td></tr>
              <tr><td style="padding: 10px;">Optimized monthly spend</td><td style="padding: 10px; text-align: right;"><strong>${money(result.optimizedMonthlySpend)}</strong></td></tr>
              <tr><td style="padding: 10px;">Estimated monthly savings</td><td style="padding: 10px; text-align: right; color: #059669;"><strong>${money(result.monthlySavings)}</strong></td></tr>
              <tr><td style="padding: 10px;">Estimated annual savings</td><td style="padding: 10px; text-align: right; color: #059669;"><strong>${money(result.annualSavings)}</strong></td></tr>
              <tr><td style="padding: 10px;">Estimated savings rate</td><td style="padding: 10px; text-align: right;"><strong>${result.savingsPercentage.toFixed(1)}%</strong></td></tr>
            </table>

            <h2>Workload recommendations</h2>
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <thead>
                  <tr style="background: #f1f5f9; text-align: left;">
                    <th style="padding: 10px;">Workload</th>
                    <th style="padding: 10px;">Recommended model</th>
                    <th style="padding: 10px;">Current</th>
                    <th style="padding: 10px;">Optimized</th>
                  </tr>
                </thead>
                <tbody>${workloadHtml}</tbody>
              </table>
            </div>

            <p style="margin: 28px 0;">
              <a href="${escapeHtml(reportUrl)}"
                 style="display: inline-block; padding: 12px 20px; background: #22d3ee; color: #0f172a; text-decoration: none; border-radius: 8px; font-weight: bold;">
                View full report
              </a>
            </p>

            <p style="font-size: 13px; color: #64748b;">
              This link works only while the report owner keeps public sharing enabled.
              Meterline provides estimates, not guaranteed savings.
            </p>
          </div>
        `,
        text: `Your Meterline AI workload report is ready.

FINANCIAL SUMMARY
Current monthly spend: ${money(result.currentMonthlySpend)}
Optimized monthly spend: ${money(result.optimizedMonthlySpend)}
Estimated monthly savings: ${money(result.monthlySavings)}
Estimated annual savings: ${money(result.annualSavings)}
Estimated savings rate: ${result.savingsPercentage.toFixed(1)}%

WORKLOAD RECOMMENDATIONS
${workloadText || "No workload recommendations available."}

View your full report: ${reportUrl}

This link works only while the report owner keeps public sharing enabled.
Meterline provides estimates, not guaranteed savings.`,
      });

      if (emailError) {
        throw emailError;
      }

      emailSent = true;
    } catch (emailError) {
      console.error("Lead email delivery failed:", emailError);
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          emailSent,
        },
        message: emailSent
          ? "Your details were saved and the report link was emailed."
          : "Your details were saved, but we could not send the email.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Lead API error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to process your submission." },
      { status: 500 }
    );
  }
}
