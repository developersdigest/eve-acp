import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EVE_PACKAGE_NAME } from "#internal/package-name.js";
import {
  FIRECRAWL_API_KEY_ENV,
  firecrawlScrape,
  firecrawlSearch,
} from "#execution/firecrawl/client.js";

function jsonResponse(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
    status: 200,
    ...init,
  });
}

describe("firecrawlScrape", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env[FIRECRAWL_API_KEY_ENV];
  });

  it("posts keyless to the scrape endpoint and returns the data", async () => {
    delete process.env[FIRECRAWL_API_KEY_ENV];
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { markdown: "# Hi" } }));

    const data = await firecrawlScrape("https://example.com", { formats: ["markdown"] });

    expect(data).toEqual({ markdown: "# Hi" });

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe("https://api.firecrawl.dev/v2/scrape");
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers["User-Agent"]).toBe(EVE_PACKAGE_NAME);
    expect(headers.Authorization).toBeUndefined();
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({
      url: "https://example.com",
      formats: ["markdown"],
    });
  });

  it("attaches the Authorization header when an API key is set", async () => {
    process.env[FIRECRAWL_API_KEY_ENV] = "fc-secret";
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ success: true, data: { html: "<p>ok</p>" } }));

    await firecrawlScrape("https://example.com", { formats: ["html"] });

    const headers = (fetchSpy.mock.calls[0]![1] as RequestInit).headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer fc-secret");
  });

  it("throws on a non-ok response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("nope", { status: 429 }));

    await expect(firecrawlScrape("https://example.com", { formats: ["markdown"] })).rejects.toThrow(
      "status code: 429",
    );
  });

  it("throws on an unsuccessful payload", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse({ success: false, error: "blocked" }),
    );

    await expect(firecrawlScrape("https://example.com", { formats: ["markdown"] })).rejects.toThrow(
      "blocked",
    );
  });
});

describe("firecrawlSearch", () => {
  beforeEach(() => {
    delete process.env[FIRECRAWL_API_KEY_ENV];
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts keyless to the search endpoint and returns web results", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse({
        success: true,
        data: {
          web: [{ url: "https://a.com", title: "A", description: "desc", position: 1 }],
        },
      }),
    );

    const results = await firecrawlSearch("query", { limit: 2 });

    expect(results).toEqual([
      { url: "https://a.com", title: "A", description: "desc", position: 1 },
    ]);

    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(url).toBe("https://api.firecrawl.dev/v2/search");
    expect(JSON.parse((init as RequestInit).body as string)).toEqual({ query: "query", limit: 2 });
  });

  it("defaults to a limit of 5 and an empty result set", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ success: true, data: {} }));

    const results = await firecrawlSearch("query");

    expect(results).toEqual([]);
    expect(JSON.parse((fetchSpy.mock.calls[0]![1] as RequestInit).body as string)).toEqual({
      query: "query",
      limit: 5,
    });
  });

  it("throws on a non-ok response", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("nope", { status: 500 }));

    await expect(firecrawlSearch("query")).rejects.toThrow("status code: 500");
  });
});
