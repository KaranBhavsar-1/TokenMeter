"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CartesianGrid,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { OptimizerResult } from "@/lib/pricing/engine/optimizer";
import type { WorkloadLine } from "@/lib/workload-schema";
import { models, providers } from "@/lib/models";
import {
  buildSavingsChartData,
  getSavingsCtaType,
  hasPositiveSavings,
} from "@/lib/results/dashboard-utils";

import SaveReportButton from "@/components/save-report-button";

type StoredOptimization = {
  result: OptimizerResult;
  workloads: WorkloadLine[];
};

const STORAGE_KEY = "meterline-optimization-result";

const currency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

const percentage = (value: number) => `${value.toFixed(1)}%`;

function getModelName(modelId: string) {
  return models.find((model) => model.id === modelId)?.name ?? modelId;
}

function getProviderName(providerId: string) {
  return providers.find((provider) => provider.id === providerId)?.name ??
    providerId;
}

export default function ResultsDashboard() {
  const [stored, setStored] = useState<StoredOptimization | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

useEffect(() => {
  const loadResults = () => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);

      if (!raw) {
        setError(
          "No optimization results were found. Please submit your workloads first."
        );
        return;
      }

      const parsed = JSON.parse(raw) as StoredOptimization;

      if (!parsed.result || !Array.isArray(parsed.workloads)) {
        setError("The saved optimization results are invalid. Please try again.");
        return;
      }

      setStored(parsed);
    } catch {
      setError("We couldn't load your results. Please run the analysis again.");
    } finally {
      setLoading(false);
    }
  };

  queueMicrotask(loadResults);
}, []);

  if (loading) {
    return (
      <section className="mx-auto max-w-7xl px-5 py-20">
        <p className="text-slate-400">Loading your optimization results...</p>
      </section>
    );
  }

  if (error || !stored) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h1 className="text-3xl font-bold">Results unavailable</h1>
        <p className="mt-4 text-slate-400">
          {error || "Something went wrong while loading your results."}
        </p>
        <Link
          href="/analyze"
          className="mt-8 inline-flex rounded-lg bg-cyan-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
        >
          Start a new analysis
        </Link>
      </section>
    );
  }

  const { result, workloads } = stored;

const savingsChartData = buildSavingsChartData(result.savingsByLever);
const showSavingsChart = hasPositiveSavings(savingsChartData);

const ctaType = getSavingsCtaType(
  result.monthlySavings,
  result.status
);

const isHighSavings = ctaType === "high";
const isLowSavings = ctaType === "low";

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-5 py-12">
      {/* Page heading */}
      <section>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
          Optimization report
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Your AI workload results
        </h1>

        <p className="mt-3 max-w-2xl text-slate-400">
          Here&apos;s how your current AI workload costs compare with the
          recommended optimization scenario.
        </p>
      </section>

      {/* Main metrics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Current monthly spend"
          value={currency(result.currentMonthlySpend)}
          description="Estimated current cost"
        />

        <MetricCard
          label="Optimized monthly spend"
          value={currency(result.optimizedMonthlySpend)}
          description="Estimated after optimization"
        />

        <MetricCard
          label="Monthly savings"
          value={currency(result.monthlySavings)}
          description={`${percentage(result.savingsPercentage)} reduction`}
          highlighted
        />

        <MetricCard
          label="Annual savings"
          value={currency(result.annualSavings)}
          description="Projected over 12 months"
        />
      </section>

      {/* Workload breakdown */}
      <section>
        <div className="mb-5">
          <h2 className="text-2xl font-bold">Workload recommendations</h2>
          <p className="mt-2 text-sm text-slate-400">
            Review the current model, recommended model, and estimated cost
            difference for each workload.
          </p>
        </div>

        <div className="space-y-5">
          {result.workloads.map((item, index) => {
            const originalWorkload = workloads.find(
              (workload) => workload.id === item.workloadId
            );

            const providerId = originalWorkload?.providerId ?? "";
            const currentModelId = originalWorkload?.modelId ?? "";
const currentModelName = getModelName(currentModelId);

const recommendedModel = models.find(
  (model) => model.id === item.recommendedModel
);

const recommendedModelName = recommendedModel?.name ?? item.recommendedModel;

const recommendedProviderName = recommendedModel
  ? getProviderName(recommendedModel.providerId)
  : "Provider unavailable";

            const providerName = getProviderName(providerId);
            const lineSavings = item.currentCost - item.optimizedCost;

            return (
              <article
                key={item.workloadId}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Workload {index + 1}
                    </p>
                    <h3 className="mt-2 text-lg font-bold">
                      {item.workloadId}
                    </h3>
                  </div>

                  <div className="rounded-lg bg-emerald-400/10 px-3 py-2 text-sm font-semibold text-emerald-400">
                    {currency(lineSavings)} estimated savings
                  </div>
                </div>

                <div className="mt-6 grid gap-5 md:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-500">Current model</p>
                    <p className="mt-1 font-semibold">{currentModelName}</p>
                    <p className="text-sm text-slate-400">{providerName}</p>
                    <p className="mt-2 text-sm text-slate-300">
                      {currency(item.currentCost)} / month
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Recommended model
                    </p>
                    <p className="mt-1 font-semibold">
                      {recommendedModelName}
                    </p>
                    <p className="text-sm text-slate-400">
  {recommendedProviderName}
</p>
                    <p className="mt-2 text-sm text-slate-300">
                      {currency(item.optimizedCost)} / month
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Recommendation reason
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">
                      {item.recommendationReason}
                    </p>
                  </div>
                </div>

                {item.topModelOptions.length > 0 && (
                  <div className="mt-7 border-t border-slate-800 pt-5">
                    <h4 className="font-semibold">Top model alternatives</h4>

                    <div className="mt-4 grid gap-3 lg:grid-cols-3">
                      {item.topModelOptions.map((option) => (
                        <div
                          key={option.modelId}
                          className="rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                        >
                          <p className="font-semibold">{option.modelName}</p>

                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="text-xs capitalize text-slate-400">
                              {option.tier} tier
                            </span>
                            <span className="font-semibold text-cyan-400">
                              {currency(option.monthlyCost)}
                            </span>
                          </div>

                          <p className="mt-3 text-xs leading-relaxed text-slate-400">
                            {option.tradeOff}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Savings chart */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-7">
        <h2 className="text-2xl font-bold">Where your savings come from</h2>
        <p className="mt-2 text-sm text-slate-400">
          Estimated monthly savings attributed to each optimization lever.
        </p>

        {showSavingsChart ? (
          <div
            className="mt-6 h-80 w-full"
            role="img"
            aria-label="Bar chart showing estimated monthly savings by optimization lever"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={savingsChartData}
                margin={{ top: 10, right: 10, left: 10, bottom: 10 }}
              >
                <CartesianGrid
                  stroke="#334155"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#cbd5e1", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#94a3b8", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: number) => `$${value}`}
                />
                <Tooltip
                  formatter={(value) => currency(Number(value))}
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    border: "1px solid #334155",
                    borderRadius: "10px",
                    color: "#fff",
                  }}
                />
                <Bar
  dataKey="value"
  name="Monthly savings"
  fill="#22d3ee"
  radius={[6, 6, 0, 0]}
  maxBarSize={80}
/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="mt-6 rounded-xl bg-slate-950 p-5 text-sm text-slate-400">
            No positive savings contributions were identified in this
            optimization scenario.
          </p>
        )}

        <p className="mt-3 text-xs text-slate-500">
          These figures are estimates. Actual savings depend on workload
          behavior, implementation, and provider billing.
        </p>
      </section>

      {/* CTA */}
      <section className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-6 sm:p-8">
        {isHighSavings ? (
          <>
            <h2 className="text-2xl font-bold">
              Your workload has significant savings potential.
            </h2>
            <p className="mt-3 text-slate-300">
              The estimated savings are {currency(result.monthlySavings)} per
              month. Validate the recommendations against real workload
              quality before implementing them.
            </p>
          </>
        ) : isLowSavings ? (
          <>
            <h2 className="text-2xl font-bold">
              Your current AI stack is already relatively efficient.
            </h2>
            <p className="mt-3 text-slate-300">
              We found limited immediate optimization potential. Keep
              monitoring model prices and reassess when your workload changes.
            </p>
            <p className="mt-3 text-sm text-slate-400">
              Automated price-drop alerts are not configured yet.
            </p>
          </>
        ) : (
          <>
            <h2 className="text-2xl font-bold">
              Your workload has optimization opportunities.
            </h2>
            <p className="mt-3 text-slate-300">
              Estimated savings are {currency(result.monthlySavings)} per
              month. Review the recommendations and validate their quality
              before switching models.
            </p>
          </>
        )}
<SaveReportButton workloads={workloads} />
        <Link
          href="/analyze"
          className="mt-6 inline-flex rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
        >
          Analyze another workload
        </Link>
      </section>

      {/* Assumptions */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 sm:p-7">
        <h2 className="text-xl font-bold">How we calculated this</h2>

        <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2">
          <p>
            <span className="text-slate-200">Pricing checked:</span>{" "}
            {result.pricingCheckedAt}
          </p>
          <p>
            <span className="text-slate-200">Catalog version:</span>{" "}
            {result.catalogVersion}
          </p>
          <p>
            <span className="text-slate-200">Selected scenario:</span>{" "}
            {result.selectedScenario}
          </p>
          <p>
            <span className="text-slate-200">Currency:</span>{" "}
            {result.currency}
          </p>
        </div>

        <div className="mt-6">
          <h3 className="font-semibold text-slate-200">Assumptions</h3>

          {result.assumptions.length > 0 ? (
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-400">
              {result.assumptions.map((assumption, index) => (
                <li key={index}>{assumption}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-400">
              No additional assumptions were returned.
            </p>
          )}
        </div>

        <div className="mt-6">
          <h3 className="font-semibold text-slate-200">
            Unsupported optimizations and limitations
          </h3>

          {result.unsupportedOptimizations.length > 0 ? (
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-400">
              {result.unsupportedOptimizations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-400">
              No unsupported optimizations were reported.
            </p>
          )}
        </div>
      </section>

      <footer className="border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
        Meterline provides estimates, not guaranteed savings. Validate model
        quality, pricing, and production performance before making changes.
      </footer>
    </div>
  );
}

function MetricCard({
  label,
  value,
  description,
  highlighted = false,
}: {
  label: string;
  value: string;
  description: string;
  highlighted?: boolean;
}) {
  return (
    <article
      className={`rounded-2xl border p-5 ${
        highlighted
          ? "border-cyan-400/40 bg-cyan-400/5"
          : "border-slate-800 bg-slate-900/60"
      }`}
    >
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </article>
  );
}