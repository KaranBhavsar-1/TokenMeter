// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

import ResultsDashboard from "./results-dashboard";
import type { OptimizerResult } from "@/lib/pricing/engine/optimizer";
import type { WorkloadLine } from "@/lib/workload-schema";

vi.mock("recharts", () => {
  const Stub = ({ children }: { children?: ReactNode }) => <div>{children}</div>;
  return {
    CartesianGrid: Stub,
    Bar: Stub,
    BarChart: Stub,
    ResponsiveContainer: Stub,
    Tooltip: Stub,
    XAxis: Stub,
    YAxis: Stub,
  };
});

vi.mock("@/components/save-report-button", () => ({
  default: () => <button type="button">Save this report</button>,
}));

const STORAGE_KEY = "meterline-optimization-result";

const workloads = [
  {
    id: "workload-1",
    providerId: "openai",
    modelId: "openai-gpt-6-2-sol",
    monthlyRequests: 100000,
    averageInputTokens: 1000,
    averageOutputTokens: 300,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercent: 0,
    batchEligiblePercent: 0,
  },
] as WorkloadLine[];

function makeResult(overrides: Partial<OptimizerResult> = {}) {
  return {
    productGuidance: "Optimization opportunities identified.",
    status: "optimized",
    currency: "USD",
    currentMonthlySpend: 1000,
    optimizedMonthlySpend: 800,
    monthlySavings: 200,
    savingsPercentage: 20,
    annualSavings: 2400,
    selectedScenario: "model-change-caching-batch",
    catalogVersion: 1,
    pricingCheckedAt: "2026-12-21",
    committedCapacityScenario: {},
    workloads: [
      {
        workloadId: "workload-1",
        currentCost: 1000,
        optimizedCost: 800,
        recommendedModel: "openai-gpt-6-2-sol",
        recommendationReason: "A lower-cost eligible model was selected.",
        topModelOptions: [],
      },
    ],
    savingsByLever: {
      modelChange: 200,
      caching: 0,
      batch: 0,
      routing: 0,
      committedCapacity: 0,
    },
    assumptions: ["Calculations use the validated catalog."],
    unsupportedOptimizations: [],
    ...overrides,
  } as unknown as OptimizerResult;
}

function storeResults(result = makeResult()) {
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ result, workloads })
  );
}

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ResultsDashboard", () => {
  it("shows an actionable empty state when no results are stored", async () => {
    render(<ResultsDashboard />);

    expect(await screen.findByRole("heading", { name: "Results unavailable" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start a new analysis" })).toHaveAttribute("href", "/analyze");
  });

  it("renders saved metrics, workload recommendations, assumptions, and report action", async () => {
    storeResults();
    render(<ResultsDashboard />);

    expect(await screen.findByRole("heading", { name: "Your AI workload results" })).toBeInTheDocument();
    expect(screen.getByText("Current monthly spend")).toBeInTheDocument();
    expect(screen.getByText("Optimized monthly spend")).toBeInTheDocument();
    expect(screen.getByText("Monthly savings")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Workload recommendations" })).toBeInTheDocument();
    expect(screen.getByText("workload-1")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Where your savings come from" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /bar chart showing estimated monthly savings/i })).toBeInTheDocument();
    expect(screen.getByText("Calculations use the validated catalog.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save this report" })).toBeInTheDocument();
  });

  it("shows the no-positive-savings message when every savings lever is zero", async () => {
    const result = makeResult({
      status: "no_bill_to_optimize",
      currentMonthlySpend: 0,
      optimizedMonthlySpend: 0,
      monthlySavings: 0,
      savingsPercentage: 0,
      annualSavings: 0,
      savingsByLever: {
        modelChange: 0,
        caching: 0,
        batch: 0,
        routing: 0,
        committedCapacity: 0,
      },
    });

    storeResults(result);
    render(<ResultsDashboard />);

    expect(await screen.findByRole("heading", { name: "Your AI workload results" })).toBeInTheDocument();
    expect(screen.getByText(/No positive savings contributions were identified/i)).toBeInTheDocument();
    expect(screen.getByText("Your current AI stack is already relatively efficient.")).toBeInTheDocument();
  });

  it("handles malformed session storage data", async () => {
    sessionStorage.setItem(STORAGE_KEY, "{not-json");
    render(<ResultsDashboard />);

    expect(await screen.findByRole("heading", { name: "Results unavailable" })).toBeInTheDocument();
    expect(screen.getByText(/couldn't load your results/i)).toBeInTheDocument();
  });
});
