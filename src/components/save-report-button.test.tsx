// @vitest-environment jsdom

import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SaveReportButton from "./save-report-button";
import type { WorkloadLine } from "@/lib/workload-schema";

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

const savedPayload = {
  success: true,
  data: {
    reportId: "report-123",
    publicId: "a".repeat(32),
    manageToken: "m".repeat(43),
    createdAt: "2026-12-21T00:00:00.000Z",
    isPublic: false,
  },
};

function response(payload: unknown, ok = true) {
  return {
    ok,
    json: async () => payload,
  };
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  sessionStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("SaveReportButton", () => {
  it("saves a report privately and stores the management token in session storage", async () => {
    fetchMock.mockResolvedValueOnce(response(savedPayload));
    const user = userEvent.setup();

    render(<SaveReportButton workloads={workloads} />);
    await user.click(screen.getByRole("button", { name: "Save this report" }));

    expect(await screen.findByText("Report saved successfully")).toBeInTheDocument();
    expect(screen.getByText("Private")).toBeInTheDocument();
    expect(sessionStorage.getItem("meterline:report:report-123:manage-token")).toBe("m".repeat(43));
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/reports",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ workloads }),
      })
    );
  });

  it("enables and disables public sharing using the saved management token", async () => {
    fetchMock
      .mockResolvedValueOnce(response(savedPayload))
      .mockResolvedValueOnce(response({ success: true, data: { isPublic: true } }))
      .mockResolvedValueOnce(response({ success: true, data: { isPublic: false } }));

    const user = userEvent.setup();
    render(<SaveReportButton workloads={workloads} />);

    await user.click(screen.getByRole("button", { name: "Save this report" }));
    await user.click(await screen.findByRole("button", { name: "Enable public sharing" }));

    expect(await screen.findByText("Public")).toBeInTheDocument();
    expect(screen.getByLabelText("Public report link")).toHaveValue(
      `${window.location.origin}/reports/${"a".repeat(32)}`
    );

    await user.click(screen.getByRole("button", { name: "Disable public sharing" }));
    expect(await screen.findByText("Private")).toBeInTheDocument();

    const shareRequest = fetchMock.mock.calls[1];
    expect(shareRequest[0]).toBe(`/api/reports/${"a".repeat(32)}/share`);
    expect(shareRequest[1].headers.Authorization).toBe(`Bearer ${"m".repeat(43)}`);
    expect(JSON.parse(shareRequest[1].body)).toEqual({ isPublic: true });
  });

  it("shows a useful error when saving fails", async () => {
    fetchMock.mockResolvedValueOnce(
      response({ success: false, message: "Unable to save your report." }, false)
    );

    const user = userEvent.setup();
    render(<SaveReportButton workloads={workloads} />);
    await user.click(screen.getByRole("button", { name: "Save this report" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Unable to save your report.");
    expect(screen.getByRole("button", { name: "Save this report" })).toBeInTheDocument();
  });

  it("submits lead details only after public sharing is enabled and consent is given", async () => {
    fetchMock
      .mockResolvedValueOnce(response(savedPayload))
      .mockResolvedValueOnce(response({ success: true, data: { isPublic: true } }))
      .mockResolvedValueOnce(response({ success: true, data: { emailSent: true } }));

    const user = userEvent.setup();
    render(<SaveReportButton workloads={workloads} />);

    await user.click(screen.getByRole("button", { name: "Save this report" }));
    await user.click(await screen.findByRole("button", { name: "Enable public sharing" }));

    await user.type(screen.getByLabelText("Email address *"), "person@example.com");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Email me this report" }));

    expect(await screen.findByText(/details were saved and the report link was emailed successfully/i)).toBeInTheDocument();

    const leadRequest = fetchMock.mock.calls[2];
    expect(leadRequest[0]).toBe(`/api/reports/${"a".repeat(32)}/lead`);
    expect(JSON.parse(leadRequest[1].body)).toMatchObject({
      email: "person@example.com",
      consent: true,
    });
  });

  it("copies the public report URL", async () => {
    fetchMock
      .mockResolvedValueOnce(response(savedPayload))
      .mockResolvedValueOnce(response({ success: true, data: { isPublic: true } }));

    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<SaveReportButton workloads={workloads} />);

    await user.click(screen.getByRole("button", { name: "Save this report" }));
    await user.click(await screen.findByRole("button", { name: "Enable public sharing" }));
    await user.click(screen.getByRole("button", { name: "Copy link" }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/reports/${"a".repeat(32)}`
      );
    });
    expect(await screen.findByText("Public report link copied.")).toBeInTheDocument();
  });
});
