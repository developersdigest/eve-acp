import type { ResolvedToolDefinition } from "#runtime/types.js";
import type { JsonObject } from "#shared/json.js";

/**
 * Output schema for OpenAI's provider-managed `webSearch` tool.
 */
export const WEB_SEARCH_OPENAI_OUTPUT_SCHEMA: JsonObject = {
  $schema: "http://json-schema.org/draft-07/schema#",
  additionalProperties: false,
  properties: {
    action: {
      oneOf: [
        {
          additionalProperties: false,
          properties: {
            queries: {
              items: { type: "string" },
              type: "array",
            },
            query: { type: "string" },
            type: {
              const: "search",
              type: "string",
            },
          },
          required: ["type"],
          type: "object",
        },
        {
          additionalProperties: false,
          properties: {
            type: {
              const: "openPage",
              type: "string",
            },
            url: {
              anyOf: [{ type: "string" }, { type: "null" }],
            },
          },
          required: ["type"],
          type: "object",
        },
        {
          additionalProperties: false,
          properties: {
            pattern: {
              anyOf: [{ type: "string" }, { type: "null" }],
            },
            type: {
              const: "findInPage",
              type: "string",
            },
            url: {
              anyOf: [{ type: "string" }, { type: "null" }],
            },
          },
          required: ["type"],
          type: "object",
        },
      ],
    },
    sources: {
      items: {
        oneOf: [
          {
            additionalProperties: false,
            properties: {
              type: {
                const: "url",
                type: "string",
              },
              url: { type: "string" },
            },
            required: ["type", "url"],
            type: "object",
          },
          {
            additionalProperties: false,
            properties: {
              name: { type: "string" },
              type: {
                const: "api",
                type: "string",
              },
            },
            required: ["type", "name"],
            type: "object",
          },
        ],
      },
      type: "array",
    },
  },
  type: "object",
};

/**
 * Output schema for Anthropic's stable provider-managed `webSearch_20250305` tool.
 */
export const WEB_SEARCH_ANTHROPIC_OUTPUT_SCHEMA: JsonObject = {
  $schema: "http://json-schema.org/draft-07/schema#",
  items: {
    additionalProperties: false,
    properties: {
      encryptedContent: { type: "string" },
      pageAge: {
        anyOf: [{ type: "string" }, { type: "null" }],
      },
      title: {
        anyOf: [{ type: "string" }, { type: "null" }],
      },
      type: {
        const: "web_search_result",
        type: "string",
      },
      url: { type: "string" },
    },
    required: ["url", "title", "pageAge", "encryptedContent", "type"],
    type: "object",
  },
  type: "array",
};

/**
 * Output schema for Google's provider-managed `googleSearch` grounding tool.
 */
export const WEB_SEARCH_GOOGLE_OUTPUT_SCHEMA: JsonObject = {
  $schema: "http://json-schema.org/draft-07/schema#",
  additionalProperties: false,
  properties: {},
  type: "object",
};

/**
 * Output schema for AI Gateway's provider-managed `parallelSearch` tool.
 */
export const WEB_SEARCH_PARALLEL_OUTPUT_SCHEMA: JsonObject = {
  $schema: "http://json-schema.org/draft-07/schema#",
  anyOf: [
    {
      additionalProperties: false,
      properties: {
        results: {
          items: {
            additionalProperties: false,
            properties: {
              excerpt: { type: "string" },
              publishDate: {
                anyOf: [{ type: "string" }, { type: "null" }],
              },
              relevanceScore: { type: "number" },
              title: { type: "string" },
              url: { type: "string" },
            },
            required: ["url", "title", "excerpt"],
            type: "object",
          },
          type: "array",
        },
        searchId: { type: "string" },
      },
      required: ["searchId", "results"],
      type: "object",
    },
    {
      additionalProperties: false,
      properties: {
        error: {
          enum: [
            "api_error",
            "rate_limit",
            "timeout",
            "invalid_input",
            "configuration_error",
            "unknown",
          ],
          type: "string",
        },
        message: { type: "string" },
        statusCode: { type: "number" },
      },
      required: ["error", "message"],
      type: "object",
    },
  ],
};

/**
 * Input schema for the keyless Firecrawl-backed web search tool.
 *
 * The client-executed Firecrawl tool defines a concrete input contract (unlike
 * the provider-managed backends, whose inputs are provider-defined at step
 * time), so the model knows to pass a natural-language `query`.
 */
export const WEB_SEARCH_FIRECRAWL_INPUT_SCHEMA: JsonObject = {
  additionalProperties: false,
  properties: {
    limit: {
      description: "Maximum number of results to return. Defaults to 5.",
      type: "number",
    },
    query: {
      description: "The search query.",
      type: "string",
    },
  },
  required: ["query"],
  type: "object",
};

/**
 * Output schema for the keyless Firecrawl-backed web search tool.
 *
 * An `anyOf` of a success payload (ranked web results from Firecrawl's
 * `POST /v2/search`) and an error payload, so a failed keyless call surfaces a
 * structured error to the model rather than throwing.
 */
export const WEB_SEARCH_FIRECRAWL_OUTPUT_SCHEMA: JsonObject = {
  $schema: "http://json-schema.org/draft-07/schema#",
  anyOf: [
    {
      additionalProperties: false,
      properties: {
        results: {
          items: {
            additionalProperties: false,
            properties: {
              description: { type: "string" },
              position: { type: "number" },
              title: { type: "string" },
              url: { type: "string" },
            },
            required: ["url", "title", "description"],
            type: "object",
          },
          type: "array",
        },
      },
      required: ["results"],
      type: "object",
    },
    {
      additionalProperties: false,
      properties: {
        error: {
          enum: [
            "api_error",
            "rate_limit",
            "timeout",
            "invalid_input",
            "configuration_error",
            "unknown",
          ],
          type: "string",
        },
        message: { type: "string" },
      },
      required: ["error", "message"],
      type: "object",
    },
  ],
};

/**
 * Framework-provided web search tool definition.
 *
 * Omits `execute` — the execution layer skips executor creation for tools
 * without it, and the harness injects the real provider-managed tool at
 * step time.
 */
export const WEB_SEARCH_TOOL_DEFINITION: ResolvedToolDefinition = {
  description:
    "Search the web for real-time information. Use this to find up-to-date information about current events, recent developments, or topics that may have changed since the knowledge cutoff.",
  inputSchema: null,
  logicalPath: "eve:framework/web-search",
  name: "web_search",
  sourceId: "eve:web-search-tool",
  sourceKind: "module",
};
