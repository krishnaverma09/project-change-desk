import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { compareBriefs } from "@/server/comparison/provider";
import { parseComparison } from "@/server/comparison/schema";

const request = vi.fn<typeof fetch>();

const oldBrief = readFileSync(new URL("../fixtures/alpha-project-a-v1.txt", import.meta.url), "utf8").trim();
const newBrief = readFileSync(new URL("../fixtures/alpha-project-a-v2.txt", import.meta.url), "utf8").trim();
const details = {
  affectedDepartments: ["MARKETING", "SALES"],
  suggestedAction: "Update the sales collateral after approval.",
  certainty: "inferred",
  confidence: "high",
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

const context = { organisationId: "test-org", changeSetId: "test-comparison" };

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "mock-key");
  vi.stubEnv("GROQ_MODEL", "mock-model");
  vi.stubGlobal("fetch", request);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  request.mockReset();
});

describe("Groq comparison", () => {
  it("requests strict JSON and returns the three evidenced changes for Alpha", async () => {
    request.mockResolvedValueOnce(Response.json({
      choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ changes: [...expected, unchanged] }) } }],
    }));
    await expect(compareBriefs(oldBrief, newBrief, context)).resolves.toEqual(expected);
    const [url, options] = request.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(options?.headers).toMatchObject({ authorization: "Bearer mock-key" });
    expect(JSON.parse(String(options?.body))).toMatchObject({
      model: "mock-model",
      response_format: { type: "json_schema", json_schema: { strict: true } },
      messages: [{ role: "system" }, { role: "user", content: JSON.stringify({ oldBrief, newBrief }) }],
    });
  });

  it("handles missing credentials without calling Groq", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    await expect(compareBriefs(oldBrief, newBrief, context)).rejects.toThrow(/not configured/);
    expect(request).not.toHaveBeenCalled();
  });

  it("skips a byte-for-byte identical comparison", async () => {
    await expect(compareBriefs(oldBrief, oldBrief, context)).resolves.toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  it("returns a clear rate-limit error without an automatic retry", async () => {
    request.mockResolvedValueOnce(new Response(null, { status: 429, headers: { "retry-after": "15" } }));
    await expect(compareBriefs(oldBrief, newBrief, context)).rejects.toThrow(/usage limit.*15 seconds/);
    expect(request).toHaveBeenCalledTimes(1);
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
    request.mockResolvedValueOnce(Response.json({
      choices: [{ finish_reason: "length", message: { content: null } }],
    }));
    await expect(compareBriefs(oldBrief, newBrief, context)).rejects.toThrow(/complete comparison/);
  });

  it("handles a malformed API response", async () => {
    request.mockResolvedValueOnce(new Response("broken"));
    await expect(compareBriefs(oldBrief, newBrief, context)).rejects.toThrow(/unreadable response/);
  });

  it("gives timeouts a user-facing retry message", async () => {
    request.mockRejectedValueOnce(new DOMException("Elapsed", "TimeoutError"));
    await expect(compareBriefs(oldBrief, newBrief, context)).rejects.toThrow(/timed out/);
  });
});
