
export type LimitedRequestBodyResult =
  | {
      success: true;
      text: string;
    }
  | {
      success: false;
      status: 400 | 413;
      message: string;
    };

export async function readLimitedRequestBody(
  request: Request,
  maxBytes: number,
): Promise<LimitedRequestBodyResult> {
  const contentLength = request.headers.get("content-length");

  if (contentLength !== null) {
    const declaredLength = Number(contentLength);

    if (
      !Number.isSafeInteger(declaredLength) ||
      declaredLength < 0
    ) {
      return {
        success: false,
        status: 400,
        message: "Invalid Content-Length header.",
      };
    }

    if (declaredLength > maxBytes) {
      return {
        success: false,
        status: 413,
        message: "Request is too large.",
      };
    }
  }

  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) {
    throw new Error("INVALID_REQUEST_BODY_LIMIT");
  }

  if (!request.body) {
    return { success: true, text: "" };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > maxBytes) {
        await reader.cancel();

        return {
          success: false,
          status: 413,
          message: "Request is too large.",
        };
      }

      chunks.push(value);
    }

    const bytes = new Uint8Array(totalBytes);
    let offset = 0;

    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }

    try {
      return {
        success: true,
        text: new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      };
    } catch {
      return {
        success: false,
        status: 400,
        message: "Request body must contain valid UTF-8.",
      };
    }
  } catch {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancellation errors.
    }

    return {
      success: false,
      status: 400,
      message: "Unable to read request body.",
    };
  } finally {
    reader.releaseLock();
  }
}
