"use client";

import { useEffect, useState } from "react";
import {
  useFieldArray,
  useForm,
  useWatch,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, RotateCcw, ArrowRight } from "lucide-react";

import { providers, models, getModelsForProvider } from "@/lib/models";

import {
  workloadFormSchema,
  workloadLinesSchema,
  type WorkloadLine,
} from "@/lib/workload-schema";

const STORAGE_KEY = "meterline-workload-draft";
const STORAGE_VERSION = 1;

type Draft = {
  version: number;
  workloads: WorkloadLine[];
};

const createDefaultWorkload = (): WorkloadLine => ({
  id: "workload-1",
  providerId: "openai",
  modelId: "gpt-4.1-mini",
  monthlyRequests: 100000,
  averageInputTokens: 1000,
  averageOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 0,
  batchEligiblePercent: 0,
});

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
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-2">
      <label className="text-sm font-medium text-slate-200">
        {children}
      </label>
      {hint && (
        <p className="mt-1 text-xs leading-5 text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20";

const selectClass = inputClass;

export default function WorkloadForm() {
  const [hydrated, setHydrated] = useState(false);
  const [status, setStatus] = useState("");
  const [validatedCount, setValidatedCount] = useState<number | null>(null);

//   const form = useForm<{ workloads: WorkloadLine[] }>({
//     resolver: zodResolver(
//       // Validate the complete array, not just individual fields.
//       workloadLinesSchema.transform((workloads) => ({ workloads }))
//     ),
//     defaultValues: {
//       workloads: [createDefaultWorkload()],
//     },
//     mode: "onBlur",
//   });

const form = useForm<{ workloads: WorkloadLine[] }>({
  resolver: zodResolver(workloadFormSchema),
  defaultValues: {
    workloads: [createDefaultWorkload()],
  },
  mode: "onBlur",
});

  const { control, register, handleSubmit, reset, setValue, formState } = form;

//   const { fields, append, remove } = useFieldArray({
//     control,
//     name: "workloads",
//   });

const { fields, append, remove } = useFieldArray({
  control,
  name: "workloads",
  keyName: "fieldKey",
});

const watchedWorkloads =
    useWatch({ control, name: "workloads" }) ?? [];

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
          setStatus("Your previous draft has been restored.");
        } else {
          // Unsupported or invalid data: discard it safely.
          localStorage.removeItem(STORAGE_KEY);
          setStatus("An old or invalid draft was cleared.");
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
      setStatus("A damaged saved draft was cleared.");
    } finally {
      setHydrated(true);
    }
  }, [reset]);

  // Save changes after restoration has finished.
  useEffect(() => {
    if (!hydrated) return;

    try {
      const draft: Draft = {
        version: STORAGE_VERSION,
        workloads: watchedWorkloads as WorkloadLine[],
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      setStatus("Could not save draft. Check your browser storage.");
    }
  }, [watchedWorkloads, hydrated]);

  // function addWorkload() {
  //   const newId =
  //     typeof crypto !== "undefined" && "randomUUID" in crypto
  //       ? crypto.randomUUID()
  //       : `workload-${Date.now()}`;

  //   append({
  //     ...createDefaultWorkload(),
  //     // id: newId,
  //     id: "workload-1",
  //   });

  //   setValidatedCount(null);
  //   setStatus("");
  // }

function addWorkload() {
  const newId = crypto.randomUUID();

  append({
    ...createDefaultWorkload(),
    id: newId,
  });

  setValidatedCount(null);
  setStatus("");
}

  function removeWorkload(index: number) {
    if (fields.length <= 1) {
      setStatus("You must keep at least one workload.");
      return;
    }

    remove(index);
    setValidatedCount(null);
    setStatus("");
  }

  function clearDraft() {
    const confirmed = window.confirm(
      "Clear all workload entries and delete the saved draft?"
    );

    if (!confirmed) return;

    reset({ workloads: [createDefaultWorkload()] });
    localStorage.removeItem(STORAGE_KEY);
    setValidatedCount(null);
    setStatus("Draft cleared. A fresh workload has been started.");
  }

  function onSubmit(data: { workloads: WorkloadLine[] }) {
    setValidatedCount(data.workloads.length);
    setStatus(
      "All workload entries are valid. Cost analysis will be connected in the next phase."
    );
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
            Add the models and usage patterns your application currently
            uses. We will use this information to estimate costs and
            identify potential savings.
          </p>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Your workloads</h2>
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

        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <div className="space-y-6">
            {fields.map((field, index) => {
              const selectedProvider = watchedWorkloads[index]?.providerId;
              const availableModels = getModelsForProvider(
                selectedProvider || ""
              );

              const errors = formState.errors.workloads?.[index];

              return (
                <section
                //   key={field.id}
                key={field.fieldKey}
                  className="rounded-2xl border border-slate-800 bg-[#101624] p-5 sm:p-7"
                >
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">
                        Workload {index + 1}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Configure the usage for this workload.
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
                      <FieldLabel>Current provider</FieldLabel>
                      <select
                        className={selectClass}
                        {...register(`workloads.${index}.providerId`, {
                          onChange: (event) => {
                            const nextProvider = event.target.value;
                            const firstModel =
                              getModelsForProvider(nextProvider)[0];

                            setValue(
                              `workloads.${index}.modelId`,
                              firstModel?.id ?? "",
                              { shouldValidate: true }
                            );
                            setValidatedCount(null);
                          },
                        })}
                      >
                        {providers.map((provider) => (
                          <option key={provider.id} value={provider.id}>
                            {provider.name}
                          </option>
                        ))}
                      </select>
                      <FieldError message={errors?.providerId?.message} />
                    </div>

                    <div>
                      <FieldLabel>Current model</FieldLabel>
                      <select
                        className={selectClass}
                        {...register(`workloads.${index}.modelId`)}
                      >
                        {availableModels.map((model) => (
                          <option key={model.id} value={model.id}>
                            {model.name}
                          </option>
                        ))}
                      </select>
                      <FieldError message={errors?.modelId?.message} />
                    </div>

                    <div>
                      <FieldLabel hint="Total number of requests made in a typical month.">
                        Monthly requests
                      </FieldLabel>
                      <input
                        type="number"
                        min="1"
                        max="100000000"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.monthlyRequests`,
                          { valueAsNumber: true }
                        )}
                      />
                      <FieldError message={errors?.monthlyRequests?.message} />
                    </div>

                    <div>
                      <FieldLabel hint="Average number of input tokens sent per request.">
                        Average input tokens
                      </FieldLabel>
                      <input
                        type="number"
                        min="0"
                        max="10000000"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.averageInputTokens`,
                          { valueAsNumber: true }
                        )}
                      />
                      <FieldError message={errors?.averageInputTokens?.message} />
                    </div>

                    <div>
                      <FieldLabel hint="Average number of tokens generated in each response.">
                        Average output tokens
                      </FieldLabel>
                      <input
                        type="number"
                        min="0"
                        max="10000000"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.averageOutputTokens`,
                          { valueAsNumber: true }
                        )}
                      />
                      <FieldError message={errors?.averageOutputTokens?.message} />
                    </div>

                    <div>
                      <FieldLabel hint="What is the main job this model performs?">
                        Task type
                      </FieldLabel>
                      <select
                        className={selectClass}
                        {...register(`workloads.${index}.taskType`)}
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
                      <FieldLabel hint="How much model capability does this task need?">
                        Quality requirement
                      </FieldLabel>
                      <select
                        className={selectClass}
                        {...register(
                          `workloads.${index}.qualityRequirement`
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
                      <FieldError message={errors?.qualityRequirement?.message} />
                    </div>

                    <div>
                      <FieldLabel hint="Percentage of input tokens that repeat across requests, such as a shared system prompt or document prefix.">
                        Repeated input prefix (%)
                      </FieldLabel>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.repeatedPrefixPercent`,
                          { valueAsNumber: true }
                        )}
                      />
                      <FieldError
                        message={errors?.repeatedPrefixPercent?.message}
                      />
                    </div>

                    <div>
                      <FieldLabel hint="Percentage of requests that can wait up to 24 hours for processing.">
                        Batch eligible requests (%)
                      </FieldLabel>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        className={inputClass}
                        {...register(
                          `workloads.${index}.batchEligiblePercent`,
                          { valueAsNumber: true }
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
            className="mt-6 inline-flex items-center gap-2 rounded-lg border border-dashed border-slate-600 px-4 py-3 text-sm font-medium text-cyan-300 hover:border-cyan-400 hover:bg-cyan-400/5"
          >
            <Plus size={18} />
            Add another workload
          </button>

          <div className="mt-8 flex flex-col gap-4 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">
              Your draft is saved in this browser. No provider account is connected.
            </p>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-400 px-6 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
            >
              Continue
              <ArrowRight size={18} />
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
              {validatedCount} workload{validatedCount === 1 ? "" : "s"} passed
              validation. The cost calculation will be added in Phase 3.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
