
import "server-only";

import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const previewResultSchema = z.object({
  currentMonthlySpend: z.number(),
  optimizedMonthlySpend: z.number(),
  monthlySavings: z.number(),
  savingsPercentage: z.number(),
});

export type PublicReportPreview = {
  publicId: string;
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  monthlySavings: number;
  savingsPercentage: number;
  workloadCount: number;
};

export async function getPublicReportPreview(
  publicId: string
): Promise<PublicReportPreview | null> {
  if (!/^[A-Za-z0-9_-]{32}$/.test(publicId)) {
    return null;
  }

  const { data, error } = await getSupabaseAdmin()
    .from("reports")
    .select("public_id, workload_data, calculation_result")
    .eq("public_id", publicId)
    .eq("is_public", true)
    .maybeSingle();

  if (error) {
    console.error("Public report preview lookup failed:", error);
    return null;
  }

  if (!data) {
    return null;
  }

  const parsedResult = previewResultSchema.safeParse(
    data.calculation_result
  );

  if (
    !parsedResult.success ||
    !Array.isArray(data.workload_data)
  ) {
    return null;
  }

  return {
    publicId: data.public_id,
    ...parsedResult.data,
    workloadCount: data.workload_data.length,
  };
}
