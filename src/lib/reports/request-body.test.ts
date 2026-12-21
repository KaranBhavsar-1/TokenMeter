
import { describe, expect, it } from "vitest";

import { readLimitedRequestBody } from "./request-body";

describe("readLimitedRequestBody", () => {
  it("accepts a request within the size limit", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "hello" }),
    });

    const result = await readLimitedRequestBody(request, 1024);

    expect(result).toEqual({
      success: true,
      text: '{"message":"hello"}',
    });
  });

  it("rejects a request exceeding the declared content length", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-length": "2048" },
      body: "small",
    });

    const result = await readLimitedRequestBody(request, 1024);

    expect(result).toEqual({
      success: false,
      status: 413,
      message: "Request is too large.",
    });
  });

  it("rejects an oversized streamed body without content length", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      body: "a".repeat(1025),
    });

    const result = await readLimitedRequestBody(request, 1024);

    expect(result).toEqual({
      success: false,
      status: 413,
      message: "Request is too large.",
    });
  });

  it("rejects malformed UTF-8", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      body: new Uint8Array([0xc3, 0x28]),
    });

    const result = await readLimitedRequestBody(request, 1024);

    expect(result).toEqual({
      success: false,
      status: 400,
      message: "Request body must contain valid UTF-8.",
    });
  });

  it("accepts an empty request body", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
    });

    const result = await readLimitedRequestBody(request, 1024);

    expect(result).toEqual({
      success: true,
      text: "",
    });
  });

  it("rejects an invalid content length", async () => {
    const request = new Request("http://localhost/api/test", {
      method: "POST",
      headers: { "content-length": "-1" },
      body: "test",
    });

    const result = await readLimitedRequestBody(request, 1024);

    expect(result).toEqual({
      success: false,
      status: 400,
      message: "Invalid Content-Length header.",
    });
  });
});
