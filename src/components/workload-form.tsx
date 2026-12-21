"use client";

// import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { OptimizerResult } from "@/lib/pricing/engine/optimizer";
import {
  startTransition,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

import {
  mapExtractedWorkload,
  type ClientExtractedWorkload,
  type WorkloadField,
  type WorkloadMeta,
} from "@/lib/intake/client-mapping";

import {
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Plus,
  Trash2,
  RotateCcw,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import {
  providers,
  getModelsForProvider,
} from "@/lib/models";

import {
  workloadFormSchema,
  workloadLinesSchema,
  type WorkloadLine,
} from "@/lib/workload-schema";

const STORAGE_KEY = "meterline-workload-draft";
const STORAGE_VERSION = 2;


type Draft = {
  version: number;
  workloads: WorkloadLine[];
  metadata?: Record<string, WorkloadMeta>;
};

type OptimizeResponse =
  | {
      success: true;
      data: OptimizerResult;
    }
  | {
      success: false;
      message?: string;
    };

type IntakeResponse =
  | {
      success: true;
      data: {
        workloads: ClientExtractedWorkload[];
      };
    }
  | {
      success: false;
      message?: string;
      status?: string;
    };

const createDefaultWorkload = (): WorkloadLine => ({
  id: "workload-1",
  providerId: "openai",
  // modelId: "gpt-4.1-mini",
  modelId: "openai-gpt-6-2-sol",
  monthlyRequests: 100000,
  averageInputTokens: 1000,
  averageOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 0,
  batchEligiblePercent: 0,
});

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20";

const selectClass = inputClass;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p className="mt-1 text-sm text-red-400" role="alert">
      {message}
    </p>
  );
}


function FieldLabel({
  children,
  htmlFor,
  hint,
  inferred,
  missing,
}: {
  children: ReactNode;
  htmlFor: string;
  hint?: string;
  inferred?: boolean;
  missing?: boolean;
}) {
  return (
    <div className="mb-2">
      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor={htmlFor}
          className="text-sm font-medium text-slate-200"
        >
          {children}
        </label>

        {inferred && (
          <span className="rounded-full border border-violet-700 bg-violet-950/40 px-2 py-0.5 text-[10px] font-medium text-violet-300">
            AI inferred
          </span>
        )}

        {missing && (
          <span className="rounded-full border border-amber-700 bg-amber-950/40 px-2 py-0.5 text-[10px] font-medium text-amber-300">
            Required
          </span>
        )}
      </div>

      {hint && (
        <p className="mt-1 text-xs leading-5 text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}



function isValidMetadata(
  value: unknown
): value is Record<string, WorkloadMeta> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  return Object.values(value).every((item) => {
    if (!item || typeof item !== "object") return false;

    const meta = item as WorkloadMeta;

    return (
      Array.isArray(meta.inferred) &&
      Array.isArray(meta.missing) &&
      meta.inferred.every((field) => typeof field === "string") &&
      meta.missing.every((field) => typeof field === "string")
    );
  });
}

export default function WorkloadForm() {
  const router = useRouter();
  const [calculating, setCalculating] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [status, setStatus] = useState("");
  const [validatedCount, setValidatedCount] = useState<number | null>(null);

  const [description, setDescription] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [metadata, setMetadata] = useState<Record<string, WorkloadMeta>>({});

  const form = useForm<{ workloads: WorkloadLine[] }>({
    resolver: zodResolver(workloadFormSchema),
    defaultValues: {
      workloads: [createDefaultWorkload()],
    },
    mode: "onBlur",
  });

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState,
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: "workloads",
    keyName: "fieldKey",
  });

const watchedWorkloadsValue = useWatch({
  control,
  name: "workloads",
});

const watchedWorkloads = useMemo(
  () => watchedWorkloadsValue ?? [],
  [watchedWorkloadsValue]
);

// Restore a previously saved draft once when the page loads.
useEffect(() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const parsed = JSON.parse(saved) as Draft;

      if (
        parsed.version === STORAGE_VERSION &&
        workloadLinesSchema.safeParse(parsed.workloads).success
      ) {
        reset({ workloads: parsed.workloads });

        startTransition(() => {
          if (isValidMetadata(parsed.metadata)) {
            setMetadata(parsed.metadata);
          }

          setStatus("Your previous draft has been restored.");
        });
      } else {
        localStorage.removeItem(STORAGE_KEY);

        startTransition(() => {
          setStatus("An old or invalid draft was cleared.");
        });
      }
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);

    startTransition(() => {
      setStatus("A damaged saved draft was cleared.");
    });
  } finally {
    setHydrated(true);
  }
}, [reset]);

// Save workload changes and review metadata after draft restoration.
useEffect(() => {
  if (!hydrated) return;

  const draft: Draft = {
    version: STORAGE_VERSION,
    workloads: watchedWorkloads as WorkloadLine[],
    metadata,
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Keep the form usable if browser storage is unavailable.
  }
}, [watchedWorkloads, metadata, hydrated]);

  function markFieldEdited(
    workloadId: string,
    field: WorkloadField
  ) {
    setMetadata((current) => {
      const existing = current[workloadId];
      if (!existing) return current;

      return {
        ...current,
        [workloadId]: {
          ...existing,
          inferred: existing.inferred.filter(
            (item) => item !== field
          ),
          missing: existing.missing.filter(
            (item) => item !== field
          ),
        },
      };
    });

    setValidatedCount(null);
  }

  function addWorkload() {
    if (fields.length >= 10) {
      setStatus("You can add a maximum of 10 workloads.");
      return;
    }

    append({
      ...createDefaultWorkload(),
      id: crypto.randomUUID(),
    });

    setValidatedCount(null);
    setStatus("");
  }

  function removeWorkload(index: number) {
    if (fields.length <= 1) {
      setStatus("You must keep at least one workload.");
      return;
    }

    const removedId = fields[index]?.id;
    remove(index);

    if (removedId) {
      setMetadata((current) => {
        const next = { ...current };
        delete next[removedId];
        return next;
      });
    }

    setValidatedCount(null);
    setStatus("");
  }

  function clearDraft() {
    const confirmed = window.confirm(
      "Clear all workload entries and delete the saved draft?"
    );

    if (!confirmed) return;

    reset({ workloads: [createDefaultWorkload()] });
    setMetadata({});
    localStorage.removeItem(STORAGE_KEY);
    setValidatedCount(null);
    setStatus("Draft cleared. A fresh workload has been started.");
  }

  async function extractWorkloads() {
    if (description.trim().length < 10) {
      setStatus("Please describe your workload in at least 10 characters.");
      return;
    }

    setExtracting(true);
    setStatus("");
    setValidatedCount(null);

    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description: description.trim(),
        }),
      });

      const result = (await response.json()) as IntakeResponse;

      if (!response.ok || !result.success) {
        const message =
          "message" in result && result.message
            ? result.message
            : "AI extraction failed. You can still enter workloads manually.";

        setStatus(message);
        return;
      }

      if (
        !result.data?.workloads ||
        result.data.workloads.length === 0
      ) {
        setStatus("No workloads were extracted. Please use manual entry.");
        return;
      }

      const mapped = result.data.workloads.map(mapExtractedWorkload);

      const nextWorkloads = mapped.map((item) => item.workload);
      const nextMetadata = Object.fromEntries(
        mapped.map((item) => [
          item.workload.id,
          item.metadata,
        ])
      );

      reset({ workloads: nextWorkloads });
      setMetadata(nextMetadata);

      const needsReview = mapped.some(
        (item) => item.metadata.missing.length > 0
      );

      setStatus(
        needsReview
          ? `${mapped.length} workload(s) extracted. Review the highlighted fields and fill in all required values.`
          : `${mapped.length} workload(s) extracted. Review the values before continuing.`
      );
    } catch {
      setStatus(
        "Could not reach the intake service. Your manual entry form is still available."
      );
    } finally {
      setExtracting(false);
    }
  }

async function onSubmit(data: { workloads: WorkloadLine[] }) {
  const unresolved = data.workloads.flatMap((workload, index) => {
    const missing = metadata[workload.id]?.missing ?? [];

    return missing.map(
      (field) => `Workload ${index + 1}: ${field}`
    );
  });

  if (unresolved.length > 0) {
    setValidatedCount(null);
    setStatus(
      `Please complete the highlighted fields before continuing: ${unresolved.join(", ")}.`
    );
    return;
  }

  setCalculating(true);
  setValidatedCount(null);
  setStatus("Calculating your workload costs and optimization opportunities...");

  try {
    const response = await fetch("/api/optimize", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        workloads: data.workloads,
      }),
    });

    const result = (await response.json()) as OptimizeResponse;

    if (!response.ok || !result.success) {
      setStatus(
        result.success
          ? "Optimization failed. Please review your workloads and try again."
          : result.message ?? "Optimization failed. Please try again."
      );
      return;
    }

    sessionStorage.setItem(
      "meterline-optimization-result",
      JSON.stringify({
        result: result.data,
        workloads: data.workloads,
      })
    );

    setValidatedCount(data.workloads.length);
    setStatus("Optimization complete. Opening your results...");

    router.push("/results");
  } catch {
    setStatus(
      "Could not complete the cost analysis. Please check your connection and try again."
    );
  } finally {
    setCalculating(false);
  }
}

  return (
    <main className="min-h-screen bg-[#080b14] px-4 py-12 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-10">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-400">
            Meterline / Workload analysis
          </p>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Describe your AI workloads
          </h1>

          <p className="mt-3 max-w-2xl text-slate-400">
            Describe how your application uses AI models. You can let AI
            extract the details or enter everything manually.
          </p>
        </div>

        <section className="mb-10 rounded-2xl border border-cyan-900/70 bg-[#101624] p-5 sm:p-7">
          <div className="mb-4 flex items-center gap-3">
            <div className="rounded-lg bg-cyan-400/10 p-2 text-cyan-300">
              <Sparkles size={20} />
            </div>

            <div>
              <h2 className="text-lg font-semibold">
                Describe your workload in plain English
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Gemini will extract details for you to review.
              </p>
            </div>
          </div>

          <label
  htmlFor="workload-description"
  className="mb-2 block text-sm font-medium text-slate-200"
>
  Describe your workload in plain English
</label>

          <textarea
            id="workload-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={3000}
            rows={5}
            placeholder="Example: We use GPT-4.1 mini for around 50,000 customer support requests each month. Each request uses about 1,000 input tokens and generates 300 output tokens."
            className={`${inputClass} resize-y`}
          />


          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {description.length}/3000 characters. Avoid including personal
              or confidential customer data.
            </p>

            <button
              type="button"
              onClick={extractWorkloads}
              disabled={extracting || description.trim().length < 10}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles size={16} />
              {extracting ? "Extracting..." : "Extract with AI"}
            </button>
          </div>

          <p className="mt-3 text-xs text-slate-500">
            AI extraction is optional. If it fails or is unavailable, you can
            continue using the manual form below.
          </p>
        </section>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Review your workloads</h2>
            <p className="mt-1 text-sm text-slate-400">
              {fields.length} workload{fields.length === 1 ? "" : "s"} added
            </p>
          </div>

          <button
            type="button"
            onClick={clearDraft}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            <RotateCcw size={16} />
            Reset draft
          </button>
        </div>

        <div className="mb-5 flex flex-wrap gap-4 text-xs text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-violet-400" />
            AI inferred value
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Required field needs review
          </span>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-6">
            {fields.map((field, index) => {
              const workload = watchedWorkloads[index];
              const selectedProvider = workload?.providerId ?? "";
              const availableModels =
                getModelsForProvider(selectedProvider);

              const errors = formState.errors.workloads?.[index];
              const meta = metadata[field.id];

              const isInferred = (name: WorkloadField) =>
                meta?.inferred.includes(name) ?? false;

              const isMissing = (name: WorkloadField) =>
                meta?.missing.includes(name) ?? false;

              return (
                <section
                  key={field.fieldKey}
                  className="rounded-2xl border border-slate-800 bg-[#101624] p-5 sm:p-7"
                >
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">
                        {meta?.label || `Workload ${index + 1}`}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Review and correct the extracted or manually entered
                        values.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeWorkload(index)}
                      disabled={fields.length === 1}
                      className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Trash2 size={16} />
                      Remove
                    </button>
                  </div>

                  <input
                    type="hidden"
                    {...register(`workloads.${index}.id`)}
                  />

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-provider`}
                        inferred={isInferred("providerId")}
                        missing={isMissing("providerId")}
                      >
                        Current provider
                      </FieldLabel>

                      <select
                      id={`workload-${index}-provider`}
                        className={selectClass}
                        {...register(`workloads.${index}.providerId`, {
                          onChange: (event) => {
                            const nextProvider = event.target.value;

                            markFieldEdited(field.id, "providerId");

                            setValue(
                              `workloads.${index}.modelId`,
                              "",
                              { shouldValidate: true }
                            );

                            setMetadata((current) => {
                              const existing = current[field.id];
                              if (!existing) return current;

                              return {
                                ...current,
                                [field.id]: {
                                  ...existing,
                                  inferred: existing.inferred.filter(
                                    (item) => item !== "modelId"
                                  ),
                                  missing: [
                                    ...existing.missing.filter(
                                      (item) => item !== "modelId"
                                    ),
                                    "modelId",
                                  ],
                                },
                              };
                            });

                            if (!nextProvider) {
                              setStatus("Please select a provider.");
                            }
                          },
                        })}
                      >
                        <option value="">Select provider</option>
                        {providers.map((provider) => (
                          <option key={provider.id} value={provider.id}>
                            {provider.name}
                          </option>
                        ))}
                      </select>

                      <FieldError message={errors?.providerId?.message} />
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-model`}
                        inferred={isInferred("modelId")}
                        missing={isMissing("modelId")}
                      >
                        Current model
                      </FieldLabel>

                      <select
                      id={`workload-${index}-model`}
                        className={selectClass}
                        {...register(`workloads.${index}.modelId`, {
                          onChange: () =>
                            markFieldEdited(field.id, "modelId"),
                        })}
                      >
                        <option value="">Select model</option>
                        {availableModels.map((model) => (
                          <option key={model.id} value={model.id}>
                            {model.name}
                          </option>
                        ))}
                      </select>

                      <FieldError message={errors?.modelId?.message} />

                      {isMissing("modelId") && (
                        <p className="mt-1 text-xs text-amber-300">
                          The extracted model could not be confirmed. Select
                          the correct model.
                        </p>
                      )}
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-requests`}
                        hint="Total number of requests made in a typical month."
                        inferred={isInferred("monthlyRequests")}
                        missing={isMissing("monthlyRequests")}
                      >
                        Monthly requests
                      </FieldLabel>

                      <input
                      id={`workload-${index}-requests`}
                        type="number"
                        min="1"
                        max="100000000"
                        step="1"
                        className={inputClass}
                        {...register(`workloads.${index}.monthlyRequests`, {
                          valueAsNumber: true,
                          onChange: () =>
                            markFieldEdited(field.id, "monthlyRequests"),
                        })}
                      />

                      <FieldError message={errors?.monthlyRequests?.message} />
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-input-tokens`}
                        hint="Average number of input tokens sent per request."
                        inferred={isInferred("averageInputTokens")}
                        missing={isMissing("averageInputTokens")}
                      >
                        Average input tokens
                      </FieldLabel>

                      <input
                      id={`workload-${index}-input-tokens`}
                        type="number"
                        min="0"
                        max="10000000"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.averageInputTokens`,
                          {
                            valueAsNumber: true,
                            onChange: () =>
                              markFieldEdited(
                                field.id,
                                "averageInputTokens"
                              ),
                          }
                        )}
                      />

                      <FieldError
                        message={errors?.averageInputTokens?.message}
                      />
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-output-tokens`}
                        hint="Average number of tokens generated in each response."
                        inferred={isInferred("averageOutputTokens")}
                        missing={isMissing("averageOutputTokens")}
                      >
                        Average output tokens
                      </FieldLabel>

                      <input
                      id={`workload-${index}-output-tokens`}
                        type="number"
                        min="0"
                        max="10000000"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.averageOutputTokens`,
                          {
                            valueAsNumber: true,
                            onChange: () =>
                              markFieldEdited(
                                field.id,
                                "averageOutputTokens"
                              ),
                          }
                        )}
                      />

                      <FieldError
                        message={errors?.averageOutputTokens?.message}
                      />
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-task-type`}
                        inferred={isInferred("taskType")}
                        missing={isMissing("taskType")}
                      >
                        Task type
                      </FieldLabel>

                      <select
                      id={`workload-${index}-task-type`}
                        className={selectClass}
                        {...register(`workloads.${index}.taskType`, {
                          onChange: () =>
                            markFieldEdited(field.id, "taskType"),
                        })}
                      >
                        <option value="chat">Chat / conversation</option>
                        <option value="classification_extraction">
                          Classification / extraction
                        </option>
                        <option value="summarization">Summarization</option>
                        <option value="code_generation">Code generation</option>
                        <option value="rag_qa">RAG / question answering</option>
                        <option value="agentic_multi_step">
                          Agentic / multi-step tasks
                        </option>
                      </select>

                      <FieldError message={errors?.taskType?.message} />
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-quality`}
                        inferred={isInferred("qualityRequirement")}
                        missing={isMissing("qualityRequirement")}
                      >
                        Quality requirement
                      </FieldLabel>

                      <select
                      id={`workload-${index}-quality`}
                        className={selectClass}
                        {...register(
                          `workloads.${index}.qualityRequirement`,
                          {
                            onChange: () =>
                              markFieldEdited(
                                field.id,
                                "qualityRequirement"
                              ),
                          }
                        )}
                      >
                        <option value="frontier">
                          Frontier — highest capability
                        </option>
                        <option value="good_enough">
                          Good enough — balanced quality and cost
                        </option>
                        <option value="cheapest_that_works">
                          Cheapest that works — cost is the priority
                        </option>
                      </select>

                      <FieldError
                        message={errors?.qualityRequirement?.message}
                      />
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-prefix`}
                        hint="Percentage of input tokens that repeat across requests."
                        inferred={isInferred("repeatedPrefixPercent")}
                        missing={isMissing("repeatedPrefixPercent")}
                      >
                        Repeated input prefix (%)
                      </FieldLabel>

                      <input
                      id={`workload-${index}-prefix`}
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.repeatedPrefixPercent`,
                          {
                            valueAsNumber: true,
                            onChange: () =>
                              markFieldEdited(
                                field.id,
                                "repeatedPrefixPercent"
                              ),
                          }
                        )}
                      />

                      <FieldError
                        message={errors?.repeatedPrefixPercent?.message}
                      />
                    </div>

                    <div>
                      <FieldLabel
                        htmlFor={`workload-${index}-batch`}
                        hint="Percentage of requests that can wait up to 24 hours for processing."
                        inferred={isInferred("batchEligiblePercent")}
                        missing={isMissing("batchEligiblePercent")}
                      >
                        Batch eligible requests (%)
                      </FieldLabel>

                      <input
                      id={`workload-${index}-batch`}
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.batchEligiblePercent`,
                          {
                            valueAsNumber: true,
                            onChange: () =>
                              markFieldEdited(
                                field.id,
                                "batchEligiblePercent"
                              ),
                          }
                        )}
                      />

                      <FieldError
                        message={errors?.batchEligiblePercent?.message}
                      />
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addWorkload}
            disabled={fields.length >= 10}
            className="mt-6 inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-600 px-4 py-3 text-sm font-medium text-cyan-300 hover:border-cyan-400 hover:bg-cyan-400/5"
          >
            <Plus size={18} />
            {fields.length >= 10 ? "Maximum of 10 workloads reached" : "Add another workload"}
          </button>

          <div className="mt-8 flex flex-col gap-4 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Your draft and review markers are saved in this browser.
              No provider account is connected.
            </p>

<button
  type="submit"
  disabled={calculating}
  className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
>
  {calculating ? "Calculating..." : "Continue"}
  {!calculating && <ArrowRight size={18} />}
</button>
          </div>
        </form>

        {status && (
          <p
            className="mt-5 rounded-lg border border-slate-700 bg-slate-900 p-4 text-sm text-slate-300"
            role="status"
          >
            {status}
          </p>
        )}

        {validatedCount !== null && (
          <div className="mt-4 rounded-xl border border-emerald-800 bg-emerald-950/30 p-4">
            <p className="font-medium text-emerald-300">
              Validation successful
            </p>
            <p className="mt-1 text-sm text-slate-300">
              {validatedCount} workload
              {validatedCount === 1 ? "" : "s"} passed validation and are
              ready for cost analysis.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
