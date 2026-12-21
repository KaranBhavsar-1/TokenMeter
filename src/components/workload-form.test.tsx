 // @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRouter } from "next/navigation";

import WorkloadForm from "./workload-form";
import { models } from "@/lib/models";

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
}));

const push = vi.fn();

const STORAGE_KEY = "meterline-workload-draft";
const RESULT_KEY = "meterline-optimization-result";

const openAiModel = models.find((model) => model.providerId === "openai");

if (!openAiModel) {
  throw new Error("OpenAI test model was not found.");
}

const defaultWorkload = {
  id: "workload-1",
  providerId: "openai",
  modelId: openAiModel.id,
  monthlyRequests: 100000,
  averageInputTokens: 1000,
  averageOutputTokens: 300,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercent: 0,
  batchEligiblePercent: 0,
};

function makeIntakeWorkload() {
  return {
    name: { value: "Customer support", inferred: false },
    providerName: { value: "OpenAI", inferred: false },
    modelName: { value: "Unknown model", inferred: false },
    monthlyRequests: { value: 50000, inferred: false },
    averageInputTokens: { value: 1000, inferred: false },
    averageOutputTokens: { value: 300, inferred: false },
    taskType: { value: "chat", inferred: false },
    qualityRequirement: { value: "good_enough", inferred: false },
    repeatedPrefixPercent: { value: 0, inferred: false },
    batchEligiblePercent: { value: 0, inferred: false },
    inferredFields: [],
    missingFields: [],
  };
}

function mockFetch(response: unknown, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    json: async () => response,
  });

  vi.stubGlobal("fetch", fetchMock);

  return fetchMock;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();

  push.mockReset();

vi.mocked(useRouter).mockReturnValue({
  push,
} as unknown as ReturnType<typeof useRouter>);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("WorkloadForm", () => {
  it("renders the manual workload form with accessible labels", async () => {
    render(<WorkloadForm />);

    expect(
      await screen.findByLabelText("Current provider")
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Current model")).toBeInTheDocument();
    expect(screen.getByLabelText("Monthly requests")).toBeInTheDocument();
    expect(screen.getByLabelText("Average input tokens")).toBeInTheDocument();
    expect(screen.getByLabelText("Average output tokens")).toBeInTheDocument();
    expect(screen.getByLabelText("Task type")).toBeInTheDocument();
    expect(screen.getByLabelText("Quality requirement")).toBeInTheDocument();
    expect(screen.getByLabelText("Repeated input prefix (%)")).toBeInTheDocument();
    expect(screen.getByLabelText("Batch eligible requests (%)")).toBeInTheDocument();

    expect(
      screen.getByLabelText("Describe your workload in plain English")
    ).toBeInTheDocument();
  });

  it("adds and removes workload rows while keeping at least one", async () => {
    const user = userEvent.setup();

    render(<WorkloadForm />);

    const removeButtons = await screen.findAllByRole("button", {
      name: "Remove",
    });

    expect(removeButtons).toHaveLength(1);
    expect(removeButtons[0]).toBeDisabled();

    await user.click(screen.getByRole("button", { name: /add another workload/i }));

    expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(2);

    await user.click(screen.getAllByRole("button", { name: "Remove" })[1]);

    expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
  });
    it("prevents adding more than 10 workloads", async () => {
    const user = userEvent.setup();

    render(<WorkloadForm />);

    const addButton = await screen.findByRole("button", {
      name: /add another workload/i,
    });

    for (let i = 0; i < 9; i += 1) {
      await user.click(addButton);
    }

    expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(10);

    expect(
      screen.getByRole("button", {
        name: /maximum of 10 workloads reached/i,
      })
    ).toBeDisabled();
  });

  it("keeps manual entry available when AI extraction fails", async () => {
    const user = userEvent.setup();

    mockFetch(
      {
        success: false,
        message: "AI service is temporarily unavailable.",
      },
      false
    );

    render(<WorkloadForm />);

    const description = await screen.findByLabelText(
      "Describe your workload in plain English"
    );

    await user.type(
      description,
      "A customer support application using AI chat."
    );

    await user.click(screen.getByRole("button", { name: "Extract with AI" }));

    expect(
      await screen.findByText("AI service is temporarily unavailable.")
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Current provider")).toBeInTheDocument();
    expect(screen.getByLabelText("Monthly requests")).toBeInTheDocument();
  });

  it("extracts workloads and highlights an unrecognized model for review", async () => {
    const user = userEvent.setup();

    const fetchMock = mockFetch({
      success: true,
      data: {
        workloads: [makeIntakeWorkload()],
      },
    });

    render(<WorkloadForm />);

    const description = await screen.findByLabelText(
      "Describe your workload in plain English"
    );

    await user.type(
      description,
      "Our application handles customer support conversations."
    );

    await user.click(screen.getByRole("button", { name: "Extract with AI" }));

    expect(
      await screen.findByText(/1 workload\(s\) extracted/)
    ).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/intake",
      expect.objectContaining({
        method: "POST",
      })
    );

    expect(
      await screen.findByText(/The extracted model could not be confirmed/)
    ).toBeInTheDocument();

    expect(screen.getByLabelText("Current model")).toHaveValue("");
    expect(screen.getByText("Required")).toBeInTheDocument();
  });

  it("submits a valid manual workload and navigates to results", async () => {
    const user = userEvent.setup();

    const fetchMock = mockFetch({
      success: true,
      data: {},
    });

    render(<WorkloadForm />);

    await screen.findByLabelText("Current provider");

    await waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    });

    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/optimize",
        expect.objectContaining({
          method: "POST",
        })
      );
    });

    await waitFor(() => {
      expect(push).toHaveBeenCalledWith("/results");
    });

    const savedResult = JSON.parse(
      sessionStorage.getItem(RESULT_KEY) ?? "{}"
    );

    expect(savedResult.result).toEqual({});
    expect(savedResult.workloads).toHaveLength(1);
    expect(savedResult.workloads[0].providerId).toBe("openai");
  });

  it("restores a valid saved workload draft", async () => {
    const savedWorkload = {
      ...defaultWorkload,
      id: "restored-workload",
      monthlyRequests: 250000,
    };

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        workloads: [savedWorkload],
      })
    );

    render(<WorkloadForm />);

    expect(
      await screen.findByText("Your previous draft has been restored.")
    ).toBeInTheDocument();

    expect(await screen.findByLabelText("Monthly requests")).toHaveValue(250000);
  });

  it("clears an invalid saved draft", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        workloads: [],
      })
    );

    render(<WorkloadForm />);

    expect(
      await screen.findByText("An old or invalid draft was cleared.")
    ).toBeInTheDocument();

    await waitFor(() => {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) ?? "{}"
      );

      expect(saved.version).toBe(2);
      expect(saved.workloads).toHaveLength(1);
    });
  });
});
