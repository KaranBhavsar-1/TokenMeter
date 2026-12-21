
import { ImageResponse } from "next/og";

import { getPublicReportPreview } from "@/lib/reports/public-preview";

export const alt = "Meterline AI workload optimization report";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ publicId: string }>;
}) {
  const { publicId } = await params;
  const report = await getPublicReportPreview(publicId);

  const title = report
    ? "Your AI costs. Optimized."
    : "AI workload cost optimization";

  const savings = report
    ? `$${report.monthlySavings.toFixed(2)}`
    : "Meterline";

  const subtitle = report
    ? `${report.savingsPercentage.toFixed(1)}% potential monthly savings across ${report.workloadCount} workloads`
    : "Understand your AI spending and discover potential savings.";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "#020617",
          color: "#f8fafc",
          fontFamily: "Arial",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            color: "#22d3ee",
            fontSize: 30,
            fontWeight: 700,
          }}
        >
          METERLINE
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 700,
              letterSpacing: "-2px",
              maxWidth: "950px",
            }}
          >
            {title}
          </div>

          <div
            style={{
              marginTop: "28px",
              fontSize: 82,
              fontWeight: 700,
              color: "#22d3ee",
            }}
          >
            {savings}
          </div>

          <div
            style={{
              marginTop: "18px",
              fontSize: 28,
              color: "#94a3b8",
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "1px solid #334155",
            paddingTop: "24px",
            fontSize: 22,
            color: "#94a3b8",
          }}
        >
          <span>AI workload cost optimizer</span>
          <span>meterline</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
