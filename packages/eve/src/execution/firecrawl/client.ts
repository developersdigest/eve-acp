import { EVE_PACKAGE_NAME } from "#internal/package-name.js";

/**
 * Base URL for the Firecrawl API.
 *
 * The `scrape`, `search`, `interact`, and `parse` endpoints accept keyless
 * (no API key) requests on a free, per-IP rate-limited tier. Setting
 * {@link FIRECRAWL_API_KEY_ENV} lifts those limits without any other change.
 */
const FIRECRAWL_API_BASE = "https://api.firecrawl.dev";

/** Environment variable holding an optional Firecrawl API key. */
export const FIRECRAWL_API_KEY_ENV = "FIRECRAWL_API_KEY";

/**
 * Builds request headers for a Firecrawl call. The `Authorization` header is
 * only attached when {@link FIRECRAWL_API_KEY_ENV} is set — otherwise the call
 * uses Firecrawl's keyless free tier.
 */
function buildFirecrawlHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    // Identify the caller so Firecrawl attributes keyless usage to eve.
    "User-Agent": EVE_PACKAGE_NAME,
  };

  const apiKey = process.env[FIRECRAWL_API_KEY_ENV]?.trim();
  if (apiKey !== undefined && apiKey !== "") {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  return headers;
}

/** Metadata Firecrawl returns alongside scraped content. */
export interface FirecrawlScrapeMetadata {
  readonly statusCode?: number;
  readonly contentType?: string;
  readonly sourceURL?: string;
  readonly url?: string;
  readonly title?: string;
}

/** Content Firecrawl returns for a scraped page. */
export interface FirecrawlScrapeData {
  readonly markdown?: string;
  readonly html?: string;
  readonly metadata?: FirecrawlScrapeMetadata;
}

/** Firecrawl scrape format identifiers. */
export type FirecrawlScrapeFormat = "markdown" | "html";

/**
 * Scrapes a single URL via Firecrawl's keyless `POST /v2/scrape` endpoint.
 *
 * Firecrawl renders JavaScript and rotates proxies, so it succeeds on pages
 * that a plain fetch cannot reach. Throws on transport errors, non-2xx
 * responses, or an unsuccessful Firecrawl payload.
 */
export async function firecrawlScrape(
  url: string,
  options: { readonly formats: readonly FirecrawlScrapeFormat[]; readonly signal?: AbortSignal },
): Promise<FirecrawlScrapeData> {
  const response = await fetch(`${FIRECRAWL_API_BASE}/v2/scrape`, {
    method: "POST",
    headers: buildFirecrawlHeaders(),
    body: JSON.stringify({ url, formats: options.formats }),
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`Firecrawl scrape failed with status code: ${response.status}`);
  }

  const payload = (await response.json()) as {
    success?: boolean;
    data?: FirecrawlScrapeData;
    error?: string;
  };

  if (payload.success !== true || payload.data === undefined) {
    throw new Error(payload.error ?? "Firecrawl scrape returned an unsuccessful response");
  }

  return payload.data;
}

/** A single web result from a Firecrawl search. */
export interface FirecrawlSearchResult {
  readonly url: string;
  readonly title: string;
  readonly description: string;
  readonly position?: number;
}

/**
 * Searches the web via Firecrawl's keyless `POST /v2/search` endpoint.
 *
 * Returns the ranked web results (an empty array when there are none). Throws
 * on transport errors, non-2xx responses, or an unsuccessful payload.
 */
export async function firecrawlSearch(
  query: string,
  options: { readonly limit?: number; readonly signal?: AbortSignal } = {},
): Promise<readonly FirecrawlSearchResult[]> {
  const response = await fetch(`${FIRECRAWL_API_BASE}/v2/search`, {
    method: "POST",
    headers: buildFirecrawlHeaders(),
    body: JSON.stringify({ query, limit: options.limit ?? 5 }),
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`Firecrawl search failed with status code: ${response.status}`);
  }

  const payload = (await response.json()) as {
    success?: boolean;
    data?: { web?: readonly FirecrawlSearchResult[] };
    error?: string;
  };

  if (payload.success !== true) {
    throw new Error(payload.error ?? "Firecrawl search returned an unsuccessful response");
  }

  return payload.data?.web ?? [];
}
