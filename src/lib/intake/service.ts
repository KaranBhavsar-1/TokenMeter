import { extractWorkloads } from "./gemini";
import type { ExtractionResponse } from "./output-schema";

export type IntakeResult =
  | {
      success: true;
      data: ExtractionResponse;
    }
  | {
      success: false;
      status: "unavailable" | "timeout" | "failed";
      message: string;
    };

export async function runIntake(
  description: string
): Promise<IntakeResult> {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 15000);

  try {
    const extractionPromise = extractWorkloads(description);

    const timeoutPromise = new Promise<never>(
      (_, reject) => {
        controller.signal.addEventListener(
          "abort",
          () => reject(new Error("INTAKE_TIMEOUT")),
          { once: true }
        );
      }
    );

    const data = await Promise.race([
      extractionPromise,
      timeoutPromise,
    ]);

    return {
      success: true,
      data,
    };
  // } catch (error) {
  //   const message =
  //     error instanceof Error ? error.message : "";

  //   if (
  //     message === "GEMINI_UNAVAILABLE"
  //   ) {
  //     return {
  //       success: false,
  //       status: "unavailable",
  //       message: "AI intake is currently unavailable. Please use manual entry.",
  //     };
  //   }

  //   if (
  //     message === "INTAKE_TIMEOUT" ||
  //     controller.signal.aborted
  //   ) {
  //     return {
  //       success: false,
  //       status: "timeout",
  //       message: "AI intake took too long. Please use manual entry.",
  //     };
  //   }

  //   return {
  //     success: false,
  //     status: "failed",
  //     message: "We couldn't extract your workload. Please use manual entry.",
  //   };
  // } 
  
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    // Development diagnostics. Never log the user's description or API key.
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
  }
  finally {
    clearTimeout(timeout);
  }
}