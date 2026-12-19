
import { describe, expect, it } from "vitest";
import {
  buildSavingsChartData,
  getSavingsCtaType,
  hasPositiveSavings,
} from "./dashboard-utils";

describe("Dashboard utilities", () => {
  describe("buildSavingsChartData", () => {
    it("includes all four optimization categories", () => {
      const data = buildSavingsChartData({
        modelChange: 467,
        caching: 0,
        batch: 0,
        routing: 0,
        committedCapacity: 100,
      });

      expect(data).toEqual([
        { label: "Model changes", value: 467 },
        { label: "Caching", value: 0 },
        { label: "Batch", value: 0 },
        { label: "Routing", value: 0 },
      ]);
    });

    it("does not include committed capacity", () => {
      const data = buildSavingsChartData({
        modelChange: 100,
        caching: 20,
        batch: 30,
        routing: 40,
        committedCapacity: 500,
      });

      expect(data).toHaveLength(4);
      expect(data.some((item) => item.value === 500)).toBe(false);
    });
  });

  describe("hasPositiveSavings", () => {
    it("returns true when at least one lever has savings", () => {
      expect(
        hasPositiveSavings([
          { label: "Model changes", value: 467 },
          { label: "Caching", value: 0 },
        ])
      ).toBe(true);
    });

    it("returns false when all levers have zero savings", () => {
      expect(
        hasPositiveSavings([
          { label: "Model changes", value: 0 },
          { label: "Caching", value: 0 },
          { label: "Batch", value: 0 },
          { label: "Routing", value: 0 },
        ])
      ).toBe(false);
    });
  });

  describe("getSavingsCtaType", () => {
    it("returns high for savings above $1000", () => {
      expect(getSavingsCtaType(1200, "optimized")).toBe("high");
    });

    it("returns low for savings below $50", () => {
      expect(getSavingsCtaType(25, "optimized")).toBe("low");
    });

    it("returns low when there is no bill to optimize", () => {
      expect(getSavingsCtaType(100, "no_bill_to_optimize")).toBe("low");
    });

    it("returns standard for other savings", () => {
      expect(getSavingsCtaType(467, "optimized")).toBe("standard");
    });
  });
});
