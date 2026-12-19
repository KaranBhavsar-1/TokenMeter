
export type SavingsByLever = {
  modelChange: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity: number;
};

export type SavingsChartItem = {
  label: string;
  value: number;
};

export function buildSavingsChartData(
  savings: SavingsByLever
): SavingsChartItem[] {
  return [
    { label: "Model changes", value: savings.modelChange },
    { label: "Caching", value: savings.caching },
    { label: "Batch", value: savings.batch },
    { label: "Routing", value: savings.routing },
  ];
}

export function hasPositiveSavings(
  data: SavingsChartItem[]
): boolean {
  return data.some((item) => item.value > 0);
}

export type SavingsCtaType = "high" | "low" | "standard";

export function getSavingsCtaType(
  monthlySavings: number,
  status: "optimized" | "no_bill_to_optimize"
): SavingsCtaType {
  if (monthlySavings > 1000) return "high";

  if (monthlySavings < 50 || status === "no_bill_to_optimize") {
    return "low";
  }

  return "standard";
}
