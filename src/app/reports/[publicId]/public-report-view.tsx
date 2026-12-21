"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import type { OptimizerResult } from "@/lib/pricing/engine/optimizer";
import type { WorkloadLine } from "@/lib/workload-schema";

type PublicReport = {
  public_id: string;
  created_at: string;
  workload_data: WorkloadLine[];
  calculation_result: OptimizerResult;
  pricing_catalog_version: string | null;
  pricing_checked_at: string | null;
};

type ApiResponse = {
  success: boolean;
  message?: string;
  data?: PublicReport;
};

const currency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);

const percentage = (value: number) => `${value.toFixed(1)}%`;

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

export default function PublicReportView({
  publicId,
}: {
  publicId: string;
}) {
  const [report, setReport] = useState<PublicReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadReport() {
      try {
        const response = await fetch(
          `/api/reports/${encodeURIComponent(publicId)}`,
          { cache: "no-store" }
        );

        const payload = (await response.json()) as ApiResponse;

        if (!response.ok || !payload.success || !payload.data) {
          throw new Error(
            payload.message || "This report is unavailable."
          );
        }

        if (active) {
          setReport(payload.data);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this report."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadReport();

    return () => {
      active = false;
    };
  }, [publicId]);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-5 py-24">
        <p className="text-slate-400">Loading shared report...</p>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-24 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
          Meterline
        </p>
        <h1 className="mt-4 text-3xl font-bold">
          Report unavailable
        </h1>
        <p className="mt-4 text-slate-400">
          {error || "This report does not exist or is no longer public."}
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex rounded-lg bg-cyan-400 px-6 py-3 font-semibold text-slate-950 hover:bg-cyan-300"
        >
          Visit Meterline
        </Link>
      </main>
    );
  }

  const result = report.calculation_result;
  const workloads = report.workload_data;

  const savingsLevers = [
    { label: "Model changes", value: result.savingsByLever.modelChange },
    { label: "Caching", value: result.savingsByLever.caching },
    { label: "Batch processing", value: result.savingsByLever.batch },
    { label: "Model routing", value: result.savingsByLever.routing },
    {
      label: "Committed capacity",
      value: result.savingsByLever.committedCapacity,
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-5 py-12">
      <header className="border-b border-slate-800 pb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
          Meterline · Shared report
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          AI workload optimization report
        </h1>

        <p className="mt-3 max-w-2xl text-slate-400">
          A read-only summary of estimated AI workload costs and
          optimization opportunities.
        </p>

        <p className="mt-4 text-xs text-slate-500">
          Created {new Date(report.created_at).toLocaleString("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: "UTC",
          })} UTC
        </p>
      </header>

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

      <section>
        <h2 className="text-2xl font-bold">Workload recommendations</h2>
        <p className="mt-2 text-sm text-slate-400">
          Estimated monthly costs for each workload.
        </p>

        <div className="mt-5 space-y-5">
          {result.workloads.map((item, index) => {
            const original = workloads.find(
              (workload) => workload.id === item.workloadId
            );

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

                  <span className="rounded-lg bg-emerald-400/10 px-3 py-2 text-sm font-semibold text-emerald-400">
                    {currency(lineSavings)} estimated savings
                  </span>
                </div>

                <div className="mt-6 grid gap-5 md:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-500">Current model</p>
                    <p className="mt-1 font-semibold">
                      {original?.modelId ?? "Unavailable"}
                    </p>
                    <p className="text-sm text-slate-400">
                      {original?.providerId ?? ""}
                    </p>
                    <p className="mt-2 text-sm text-slate-300">
                      {currency(item.currentCost)} / month
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Recommended model
                    </p>
                    <p className="mt-1 font-semibold break-all">
                      {item.recommendedModel}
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
                          key={`${option.providerId}-${option.modelId}`}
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

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-7">
        <h2 className="text-2xl font-bold">Savings breakdown</h2>
        <p className="mt-2 text-sm text-slate-400">
          Estimated monthly savings attributed to each optimization lever.
        </p>

        <div className="mt-6 space-y-4">
          {savingsLevers.map((lever) => (
            <div
              key={lever.label}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3"
            >
              <span className="text-sm text-slate-300">
                {lever.label}
              </span>
              <span className="font-semibold text-cyan-400">
                {currency(lever.value)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 sm:p-7">
        <h2 className="text-xl font-bold">Calculation details</h2>

        <div className="mt-4 grid gap-3 text-sm text-slate-400 sm:grid-cols-2">
          <p>
            <span className="text-slate-200">Pricing checked:</span>{" "}
            {report.pricing_checked_at ?? result.pricingCheckedAt}
          </p>
          <p>
            <span className="text-slate-200">Catalog version:</span>{" "}
            {report.pricing_catalog_version ?? result.catalogVersion}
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

        <h3 className="mt-6 font-semibold">Assumptions</h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-400">
          {result.assumptions.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>

        <h3 className="mt-6 font-semibold">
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
      </section>

      <footer className="border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
        <p>
          Meterline provides estimates, not guaranteed savings. Validate
          model quality, pricing, and production performance before making
          changes.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block text-cyan-400 hover:text-cyan-300"
        >
          Learn more about Meterline
        </Link>
      </footer>
    </main>
  );
}