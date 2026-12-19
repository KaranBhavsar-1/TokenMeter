
import { extractWorkloads } from "./gemini";
import type { GeminiUsage } from "./gemini";

import type { ExtractionResponse } from "./output-schema";

export type IntakeResult =
  | {
      success: true;
      data: ExtractionResponse;
      usage: GeminiUsage;
    }
  | {
      success: false;
      status: "unavailable" | "timeout" | "failed";
      message: string;
    };

const INTAKE_TIMEOUT_MS = 15_000;

export async function runIntake(
  description: string
): Promise<IntakeResult> {
  const controller = new AbortController();

  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        controller.abort();
        reject(new Error("INTAKE_TIMEOUT"));
      }, INTAKE_TIMEOUT_MS);
    });

    const extractionPromise = extractWorkloads(
      description,
      controller.signal
    );

    const result = await Promise.race([
      extractionPromise,
      timeoutPromise,
    ]);

    return {
      success: true,
      data: result.data,
      usage: result.usage,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    if (process.env.NODE_ENV === "development") {
      console.error("Gemini intake extraction failed:", {
        name: error instanceof Error ? error.name : "UnknownError",
        message: message.slice(0, 500),
      });
    }

    if (message === "GEMINI_UNAVAILABLE") {
      return {
        success: false,
        status: "unavailable",
        message: "AI intake is currently unavailable. Please use manual entry.",
      };
    }

    if (
      message === "INTAKE_TIMEOUT" ||
      controller.signal.aborted
    ) {
      return {
        success: false,
        status: "timeout",
        message: "AI intake took too long. Please use manual entry.",
      };
    }

    return {
      success: false,
      status: "failed",
      message: "We couldn't extract your workload. Please use manual entry.",
    };
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }
}
