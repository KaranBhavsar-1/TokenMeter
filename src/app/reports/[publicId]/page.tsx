
import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import PublicReportView from "./public-report-view";
import { getPublicReportPreview } from "@/lib/reports/public-preview";

type Props = {
  params: Promise<{ publicId: string }>;
};

export async function generateMetadata({
  params,
}: Props): Promise<Metadata> {
  const { publicId } = await params;
  const report = await getPublicReportPreview(publicId);

  if (!report) {
    return {
      title: "Report Unavailable | Meterline",
      description: "This shared Meterline report is unavailable.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return {
    title: `AI Workload Report — ${report.savingsPercentage.toFixed(1)}% Potential Savings | Meterline`,
    description:
      `Explore ${report.workloadCount} AI workloads, estimated monthly costs of $${report.currentMonthlySpend.toFixed(2)}, and potential monthly savings of $${report.monthlySavings.toFixed(2)}.`,
    robots: {
      index: false,
      follow: false,
    },
    openGraph: {
      title: `Meterline Report — ${report.savingsPercentage.toFixed(1)}% Potential Savings`,
      description:
        `Estimated monthly savings of $${report.monthlySavings.toFixed(2)} across ${report.workloadCount} AI workloads.`,
      type: "website",
      siteName: "Meterline",
    },
    twitter: {
      card: "summary_large_image",
      title: `Meterline Report — ${report.savingsPercentage.toFixed(1)}% Potential Savings`,
      description:
        `Explore estimated AI workload costs and potential savings.`,
    },
  };
}

// async function DynamicMetadataMarker() {
//   await connection();
//   return null;
// }
async function ReportContent({
  params,
}: Props) {
  await connection();

  const { publicId } = await params;

  return <PublicReportView publicId={publicId} />;
}

export default function PublicReportPage({
  params,
}: Props) {
  return (
    <Suspense fallback={null}>
      <ReportContent params={params} />
    </Suspense>
  );
}