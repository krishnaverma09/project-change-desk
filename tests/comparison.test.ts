import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compareBriefs } from "@/server/comparison/provider";
import { parseComparison } from "@/server/comparison/schema";

const { create, createChat, configureClient } = vi.hoisted(() => ({
  create: vi.fn(), createChat: vi.fn(), configureClient: vi.fn(),
}));
vi.mock("openai", () => ({
  default: class {
    static APIConnectionTimeoutError = class extends Error {};
    constructor(options: unknown) { configureClient(options); }
    responses = { create };
    chat = { completions: { create: createChat } };
  },
}));

const oldBrief = readFileSync(new URL("../fixtures/alpha-project-a-v1.txt", import.meta.url), "utf8").trim();
const newBrief = readFileSync(new URL("../fixtures/alpha-project-a-v2.txt", import.meta.url), "utf8").trim();
const details = {
  affectedDepartments: ["MARKETING", "SALES"],
  suggestedAction: "Update the sales collateral after approval.",
  certainty: "inferred",
};
const expected = [
  { ...details, field: "Entrance facade", oldValue: "limestone", newValue: "terracotta", oldEvidence: "Entrance facade: limestone.", newEvidence: "Entrance facade: terracotta." },
  { ...details, field: "Clubhouse area", oldValue: "1,200 sqm", newValue: "1,350 sqm", oldEvidence: "Clubhouse area: 1,200 sqm.", newEvidence: "Clubhouse area: 1,350 sqm." },
  { ...details, field: "Sales gallery opening", oldValue: "15 March 2027", newValue: "22 March 2027", oldEvidence: "Sales gallery opening: 15 March 2027.", newEvidence: "Sales gallery opening: 22 March 2027." },
];
const unchanged = {
  ...details, field: "Apartment mix",
  oldValue: "2 and 3 BHK", newValue: "2 and 3 BHK",
  oldEvidence: "Apartment mix: 2 and 3 BHK.", newEvidence: "Apartment mix: 2 and 3 BHK.",
};

beforeEach(() => vi.stubEnv("AI_PROVIDER", "openai"));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("AI comparison", () => {
  it("uses Groq's strict Chat Completions schema and applies the shared validation", async () => {
    vi.stubEnv("AI_PROVIDER", "groq");
    vi.stubEnv("GROQ_API_KEY", "mock-groq-key");
    vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-20b");
    createChat.mockResolvedValueOnce({
      choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ changes: [...expected, unchanged] }) } }],
      usage: { prompt_tokens: 123, completion_tokens: 100 },
    });
    const ctx = { organisationId: "test-org", changeSetId: "test-comparison" };
    await expect(compareBriefs(oldBrief, newBrief, ctx)).resolves.toEqual(expected);
    expect(configureClient).toHaveBeenCalledWith(expect.objectContaining({
      apiKey: "mock-groq-key", baseURL: "https://api.groq.com/openai/v1", timeout: 30_000, maxRetries: 0,
    }));
    expect(createChat).toHaveBeenCalledWith(expect.objectContaining({
      model: "openai/gpt-oss-20b",
      response_format: expect.objectContaining({ type: "json_schema", json_schema: expect.objectContaining({ strict: true }) }),
    }));
    expect(create).not.toHaveBeenCalled();
  });

  it("makes a structured request and returns the three verified changes for Alpha", async () => {
    vi.stubEnv("OPENAI_API_KEY", "mock-key");
    vi.stubEnv("OPENAI_MODEL", "mock-model");
    create.mockResolvedValueOnce({
      status: "completed",
      output_text: JSON.stringify({ changes: [...expected, unchanged] }),
      usage: { input_tokens: 123, output_tokens: 100 },
    });
    const context = { organisationId: "test-org", changeSetId: "test-comparison" };
    await expect(compareBriefs(oldBrief, newBrief, context)).resolves.toEqual(expected);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      model: "mock-model",
      store: false,
      text: { format: expect.objectContaining({ type: "json_schema", strict: true }) },
      input: [{ role: "user", content: JSON.stringify({ oldBrief, newBrief }) }],
    }));
  });

  it("rejects fabricated quotes and values unsupported by the evidence", () => {
    const fabricatedQuote = { ...expected[0], newEvidence: "Facade is terracotta." };
    const fabricatedValue = { ...expected[0], newValue: "brick" };
    for (const item of [fabricatedQuote, fabricatedValue]) {
      expect(() => parseComparison(JSON.stringify({ changes: [item] }), oldBrief, newBrief)).toThrow(/evidence did not match/);
    }
  });

  it("rejects invalid JSON, schema and enums", () => {
    expect(() => parseComparison("broken", oldBrief, newBrief)).toThrow(/unreadable JSON/);
    expect(() => parseComparison("{}", oldBrief, newBrief)).toThrow(/expected format/);
    expect(() => parseComparison(JSON.stringify({
      changes: [{ ...expected[0], certainty: "guaranteed" }],
    }), oldBrief, newBrief)).toThrow(/expected format/);
  });

  it("handles incomplete or refused output", async () => {
    vi.stubEnv("OPENAI_API_KEY", "mock-key");
    vi.stubEnv("OPENAI_MODEL", "mock-model");
    create.mockResolvedValueOnce({ status: "incomplete", output_text: "" });
    await expect(compareBriefs(oldBrief, newBrief, { organisationId: "test", changeSetId: "test" })).rejects.toThrow(/complete comparison/);
  });

  it("gives timeouts a user-facing retry message", async () => {
    vi.stubEnv("OPENAI_API_KEY", "mock-key");
    vi.stubEnv("OPENAI_MODEL", "mock-model");
    const { default: OpenAI } = await import("openai");
    create.mockRejectedValueOnce(new OpenAI.APIConnectionTimeoutError());
    await expect(compareBriefs(oldBrief, newBrief, { organisationId: "test", changeSetId: "test" })).rejects.toThrow(/timed out/);
  });
});
