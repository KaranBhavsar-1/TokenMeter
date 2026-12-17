
export const METERLINE_COMMITTED_DISCOUNT = 0.20;

export function calculateCommittedCapacityScenario(
  eligibleMonthlySpend: number
) {
  if (
    !Number.isFinite(eligibleMonthlySpend) ||
    eligibleMonthlySpend < 0
  ) {
    throw new Error("Invalid eligible monthly spend");
  }

  const savings =
    eligibleMonthlySpend * METERLINE_COMMITTED_DISCOUNT;

  return {
    discountPercent: 20,
    baselineCost: eligibleMonthlySpend,
    optimizedCost: eligibleMonthlySpend - savings,
    savings,
    assumption:
      "Assignment assumption: Meterline committed capacity provides a flat 20% discount from list price. This is not a verified public provider offer and is not an existing customer discount.",
  };
}
