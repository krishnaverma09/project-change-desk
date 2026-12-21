import { AsyncLocalStorage } from "node:async_hooks";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Department, Role } from "@/generated/prisma/enums";

const cookiesByRequest = new AsyncLocalStorage<Map<string, string>>();
const createResponse = vi.hoisted(() => vi.fn());
vi.mock("next/headers", () => ({
  cookies: async () => {
    const store = cookiesByRequest.getStore();
    if (!store) throw new Error("Test request did not initialise its cookie jar");
    return {
      get: (key: string) => store.has(key) ? { value: store.get(key) } : undefined,
      set: (key: string, value: string) => store.set(key, value),
      delete: (key: string) => store.delete(key),
    };
  },
}));
const origin = "http://change-desk.test";
const password = "synthetic-test-account-password";
const v1 = readFileSync(new URL("../fixtures/alpha-project-a-v1.txt", import.meta.url), "utf8");
const v2 = readFileSync(new URL("../fixtures/alpha-project-a-v2.txt", import.meta.url), "utf8");
const affectedDepartments = ["MARKETING", "SALES"];
const mockChanges = [
  { field: "Entrance facade", oldValue: "limestone", newValue: "terracotta", oldEvidence: "Entrance facade: limestone.", newEvidence: "Entrance facade: terracotta." },
  { field: "Clubhouse area", oldValue: "1,200 sqm", newValue: "1,350 sqm", oldEvidence: "Clubhouse area: 1,200 sqm.", newEvidence: "Clubhouse area: 1,350 sqm." },
  { field: "Sales gallery opening", oldValue: "15 March 2027", newValue: "22 March 2027", oldEvidence: "Sales gallery opening: 15 March 2027.", newEvidence: "Sales gallery opening: 22 March 2027." },
];
const mockOutput = {
  choices: [{ finish_reason: "stop", message: { content: JSON.stringify({
    changes: mockChanges.map(change => ({
      ...change, certainty: "inferred", confidence: "high", affectedDepartments, suggestedAction: "Update marketing and sales material.",
    })),
  }) } }],
};

type Cookies = Map<string, string>;
let db: typeof import("@/server/db").db;
let login: typeof import("@/app/api/auth/login/route").POST;
let readProject: typeof import("@/app/api/projects/[projectId]/route").GET;
let downloadVersion: typeof import("@/app/api/projects/[projectId]/versions/[versionId]/route").GET;
let logout: typeof import("@/app/api/auth/logout/route").POST;
let uploadVersion: typeof import("@/app/api/projects/[projectId]/versions/route").POST;
let postDecision: typeof import("@/app/api/projects/[projectId]/changes/[changeSetId]/decision/route").POST;
let retryComparison: typeof import("@/app/api/projects/[projectId]/changes/[changeSetId]/retry/route").POST;
let approvedFeed: typeof import("@/app/api/changes/route").GET;
let markRead: typeof import("@/app/api/alerts/[alertId]/read/route").POST;
let passwordHash: string;

function post(path: string, body?: BodyInit) {
  const headers: Record<string, string> = { origin };
  if (typeof body === "string") headers["content-type"] = "application/json";
  return new Request(origin + path, { method: "POST", headers, body });
}

async function createTenant(label: string, commentRequired = true) {
  const organisation = await db.organisation.create({
    data: { name: label, slug: `${label}-${randomUUID()}`, brandColor: "#113355", commentRequired },
  });
  const project = await db.project.create({ data: { name: label, organisationId: organisation.id } });
  return { organisation, project };
}

async function signIn(organisationId: string, role: Role, department: Department | null = null) {
  const email = `${randomUUID()}@example.test`;
  const user = await db.user.create({ data: { name: role, email, role, department, organisationId, passwordHash } });
  const jar: Cookies = new Map();
  const result = await cookiesByRequest.run(jar, () => login(post("/api/auth/login", new URLSearchParams({ email, password }))));
  expect(result.status).toBe(303);
  expect(new URL(result.headers.get("location") ?? origin).pathname).toBe("/projects");
  expect(jar.has("change_desk_session")).toBe(true);
  return { user, jar };
}

async function upload(jar: Cookies, projectId: string, text: string) {
  return uploadFile(jar, projectId, new File([text], "brief.txt", { type: "text/plain" }));
}

async function uploadFile(jar: Cookies, projectId: string, file: File) {
  const form = new FormData();
  form.set("file", file);
  return cookiesByRequest.run(jar, () => uploadVersion(post("/versions", form), {
    params: Promise.resolve({ projectId }),
  }));
}

function decision(jar: Cookies, projectId: string, changeSetId: string, action = "APPROVE", comment = "Checked the evidence.") {
  return cookiesByRequest.run(jar, () => postDecision(post("/decision", JSON.stringify({ action, comment })), {
    params: Promise.resolve({ projectId, changeSetId }),
  }));
}

function makePdf(contents: string) {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 100] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${contents.length} >>\nstream\n${contents}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return String(offset).padStart(10, "0") + " 00000 n \n";
  });
  const xref = pdf.length;
  return pdf + `xref\n0 6\n0000000000 65535 f \n${offsets.join("")}trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n${xref}\n%%EOF\n`;
}

describe.skipIf(!process.env.TEST_DATABASE_URL)("PostgreSQL workflow via route handlers", () => {
  beforeAll(async () => {
    vi.stubEnv("DATABASE_URL", process.env.TEST_DATABASE_URL);
    vi.stubEnv("GROQ_API_KEY", "mock-key");
    vi.stubEnv("GROQ_MODEL", "mock-model");
    vi.stubGlobal("fetch", createResponse);
    ({ db } = await import("@/server/db"));
    ({ GET: downloadVersion } = await import("@/app/api/projects/[projectId]/versions/[versionId]/route"));
    ({ POST: logout } = await import("@/app/api/auth/logout/route"));
    ({ POST: login } = await import("@/app/api/auth/login/route"));
    ({ GET: readProject } = await import("@/app/api/projects/[projectId]/route"));
    ({ POST: uploadVersion } = await import("@/app/api/projects/[projectId]/versions/route"));
    ({ POST: postDecision } = await import("@/app/api/projects/[projectId]/changes/[changeSetId]/decision/route"));
    ({ POST: retryComparison } = await import("@/app/api/projects/[projectId]/changes/[changeSetId]/retry/route"));
    ({ GET: approvedFeed } = await import("@/app/api/changes/route"));
    ({ POST: markRead } = await import("@/app/api/alerts/[alertId]/read/route"));
    const { hashPassword } = await import("@/server/auth/password");
    passwordHash = await hashPassword(password);
    createResponse.mockImplementation(async () => Response.json(mockOutput));
  });

  afterAll(async () => {
    await db?.$disconnect();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("validates uploads, preserves originals, and revokes a session on logout", async () => {
    const alpha = await createTenant("uploads");
    const beta = await createTenant("uploads-beta");
    const designer = await signIn(alpha.organisation.id, "DESIGNER");
    const marketer = await signIn(alpha.organisation.id, "MARKETING", "MARKETING");
    const outsider = await signIn(beta.organisation.id, "REVIEWER");
    const projectId = alpha.project.id;
    const text = await upload(designer.jar, projectId, v1);
    expect(text.status).toBe(201);
    const original = await text.json();
    const pdf = await uploadFile(designer.jar, projectId, new File([makePdf("BT /F1 12 Tf 10 40 Td (Cedar Heights) Tj ET")], "brief.pdf", { type: "application/pdf" }));
    expect(pdf.status).toBe(201);
    const revised = await pdf.json();
    expect((await db.documentVersion.findUniqueOrThrow({ where: { id: revised.id } })).extractedText).toContain("Cedar Heights");

    expect((await uploadFile(designer.jar, projectId, new File([], "empty.txt"))).status).toBe(400);
    expect((await uploadFile(designer.jar, projectId, new File(["image"], "image.png", { type: "image/png" }))).status).toBe(415);
    expect((await uploadFile(designer.jar, projectId, new File([makePdf("")], "scan.pdf", { type: "application/pdf" }))).status).toBe(400);
    expect((await uploadFile(designer.jar, projectId, new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.txt"))).status).toBe(413);
    const history = await db.documentVersion.findMany({ where: { organisationId: alpha.organisation.id, projectId }, orderBy: { versionNumber: "asc" } });
    expect(history.map(version => version.versionNumber)).toEqual([1, 2]);

    const getOriginal = (jar: Cookies) => cookiesByRequest.run(jar, () => downloadVersion(new Request(origin + "/download"), {
      params: Promise.resolve({ projectId, versionId: original.id }),
    }));
    expect(await (await getOriginal(designer.jar)).text()).toBe(v1);
    expect((await getOriginal(marketer.jar)).status).toBe(403);
    expect((await getOriginal(outsider.jar)).status).toBe(404);
    const copiedCookie = new Map(designer.jar);
    expect((await cookiesByRequest.run(designer.jar, () => logout(post("/logout")))).status).toBe(303);
    expect((await getOriginal(copiedCookie)).status).toBe(401);
  });

  it("returns 404 across tenants, 403 for same-tenant non-reviewers, and 401 without a session", async () => {
    const alpha = await createTenant("alpha");
    const beta = await createTenant("beta");
    const designer = await signIn(alpha.organisation.id, "DESIGNER", "DESIGN");
    const betaReviewer = await signIn(beta.organisation.id, "REVIEWER");
    const params = { params: Promise.resolve({ projectId: alpha.project.id }) };
    const request = new Request(origin + "/project");
    expect((await cookiesByRequest.run(new Map(), () => readProject(request, params))).status).toBe(401);
    expect((await cookiesByRequest.run(betaReviewer.jar, () => readProject(request, params))).status).toBe(404);
    expect((await upload(betaReviewer.jar, alpha.project.id, v1)).status).toBe(404);
    expect((await upload(designer.jar, alpha.project.id, v1)).status).toBe(201);
    const revision = await (await upload(designer.jar, alpha.project.id, v2)).json();
    expect(revision.comparison.status).toBe("PENDING_REVIEW");
    expect((await decision(betaReviewer.jar, alpha.project.id, revision.changeSetId)).status).toBe(404);
    expect((await decision(betaReviewer.jar, beta.project.id, revision.changeSetId)).status).toBe(404);
    expect((await decision(designer.jar, alpha.project.id, revision.changeSetId)).status).toBe(403);
    const marketing = await signIn(alpha.organisation.id, "MARKETING", "MARKETING");
    expect((await decision(marketing.jar, alpha.project.id, revision.changeSetId)).status).toBe(403);
    expect(await db.decision.count({ where: { organisationId: alpha.organisation.id } })).toBe(0);
  });

  it("approves exactly once under concurrent requests and publishes only approved department data", async () => {
    const { organisation, project } = await createTenant("approval");
    const designer = await signIn(organisation.id, "DESIGNER", "DESIGN");
    const reviewer = await signIn(organisation.id, "REVIEWER");
    const marketing = await signIn(organisation.id, "MARKETING", "MARKETING");
    const sales = await signIn(organisation.id, "SALES", "SALES");
    const beta = await createTenant("outside-approval");
    const betaReviewer = await signIn(beta.organisation.id, "REVIEWER");
    const marketingTwo = await signIn(organisation.id, "MARKETING", "MARKETING");
    const baseline = await (await upload(designer.jar, project.id, v1)).json();
    const revision = await (await upload(designer.jar, project.id, v2)).json();
    expect(revision.comparison.status).toBe("PENDING_REVIEW");
    expect(await (await cookiesByRequest.run(marketing.jar, approvedFeed)).json()).toEqual([]);
    expect(await db.alert.count({ where: { organisationId: organisation.id } })).toBe(0);
    expect((await decision(reviewer.jar, project.id, revision.changeSetId, "APPROVE", "   ")).status).toBe(400);
    expect((await db.project.findUniqueOrThrow({ where: { id: project.id } })).currentVersionId).toBe(baseline.id);

    const results = await Promise.all([
      decision(reviewer.jar, project.id, revision.changeSetId),
      decision(reviewer.jar, project.id, revision.changeSetId),
    ]);
    expect(results.map(result => result.status).sort()).toEqual([201, 409]);
    expect((await decision(reviewer.jar, project.id, revision.changeSetId)).status).toBe(409);
    expect((await db.project.findUniqueOrThrow({ where: { id: project.id } })).currentVersionId).toBe(revision.id);
    const recorded = await db.decision.findMany({ where: { organisationId: organisation.id, changeSetId: revision.changeSetId } });
    expect(recorded).toHaveLength(1);
    expect(recorded[0]).toMatchObject({ reviewerId: reviewer.user.id, action: "APPROVE", comment: "Checked the evidence." });
    await expect(db.decision.update({ where: { id: recorded[0].id }, data: { comment: "changed" } })).rejects.toThrow(/append-only/);

    const alerts = await db.alert.findMany({ where: { organisationId: organisation.id }, orderBy: { department: "asc" } });
    expect(alerts.map(alert => alert.department)).toEqual(["MARKETING", "SALES"]);
    const [marketingAlert, salesAlert] = alerts;
    const read = (jar: Cookies, alertId: string) => cookiesByRequest.run(jar, () => markRead(post("/read"), { params: Promise.resolve({ alertId }) }));
    expect((await read(marketing.jar, salesAlert.id)).status).toBe(403);
    expect((await read(betaReviewer.jar, salesAlert.id)).status).toBe(404);
    expect(await (await cookiesByRequest.run(sales.jar, approvedFeed)).json()).toHaveLength(1);
    expect(await (await cookiesByRequest.run(betaReviewer.jar, approvedFeed)).json()).toEqual([]);
    expect((await read(marketing.jar, marketingAlert.id)).status).toBe(303);
    expect((await read(marketing.jar, marketingAlert.id)).status).toBe(303);
    expect(await db.alertRead.findMany({ where: { organisationId: organisation.id }, select: { userId: true } }))
      .toEqual([{ userId: marketing.user.id }]);
    const { listAlerts } = await import("@/server/alerts/queries");
    const secondInbox = await listAlerts(marketingTwo.user);
    expect(secondInbox[0].reads).toEqual([]);
    expect((await listAlerts(sales.user)).map(alert => alert.department)).toEqual(["SALES"]);

    const feed = await (await cookiesByRequest.run(marketing.jar, approvedFeed)).json();
    expect(feed).toHaveLength(1);
    expect(feed[0].changeSet.items.map((item: { field: string }) => item.field).sort())
      .toEqual(["Clubhouse area", "Entrance facade", "Sales gallery opening"]);
  });

  it("supersedes older pending reviews and keeps the baseline when the newest revision is rejected", async () => {
    const { organisation, project } = await createTenant("supersession", false);
    const designer = await signIn(organisation.id, "DESIGNER");
    const reviewer = await signIn(organisation.id, "REVIEWER");
    const baseline = await (await upload(designer.jar, project.id, v1)).json();
    const older = await (await upload(designer.jar, project.id, v2)).json();
    const newer = await (await upload(designer.jar, project.id, v2)).json();

    expect((await db.changeSet.findUniqueOrThrow({ where: { id: older.changeSetId } })).status).toBe("SUPERSEDED");
    expect((await db.changeSet.findUniqueOrThrow({ where: { id: newer.changeSetId } })).baseVersionId).toBe(baseline.id);
    expect((await decision(reviewer.jar, project.id, older.changeSetId)).status).toBe(409);
    expect((await decision(reviewer.jar, project.id, newer.changeSetId, "REJECT", "")).status).toBe(201);
    expect((await db.project.findUniqueOrThrow({ where: { id: project.id } })).currentVersionId).toBe(baseline.id);
    expect(await db.alert.count({ where: { organisationId: organisation.id } })).toBe(0);
    expect(await db.decision.findFirst({ where: { organisationId: organisation.id } })).toMatchObject({ action: "REJECT", comment: null });
    expect(await (await cookiesByRequest.run(reviewer.jar, approvedFeed)).json()).toEqual([]);
  });

  it("preserves a failed upload and retries it without creating another version", async () => {
    const { organisation, project } = await createTenant("retry");
    const designer = await signIn(organisation.id, "DESIGNER");
    await upload(designer.jar, project.id, v1);
    createResponse.mockRejectedValueOnce(new DOMException("Elapsed", "TimeoutError"));
    const failed = await (await upload(designer.jar, project.id, v2)).json();
    expect(failed.comparison).toMatchObject({ status: "FAILED", failureReason: expect.stringContaining("timed out") });
    const tryAgain = () => cookiesByRequest.run(designer.jar, () => retryComparison(post("/retry"), {
      params: Promise.resolve({ projectId: project.id, changeSetId: failed.changeSetId }),
    }));
    createResponse.mockResolvedValueOnce(new Response(null, { status: 429 }));
    expect(await (await tryAgain()).json()).toMatchObject({ status: "FAILED", failureReason: expect.stringContaining("usage limit") });
    const retry = await tryAgain();
    expect(await retry.json()).toEqual({ status: "PENDING_REVIEW", failureReason: null });
    expect(await db.documentVersion.count({ where: { organisationId: organisation.id, projectId: project.id } })).toBe(2);
  });

  it("discards a late AI response after a newer upload supersedes its comparison", async () => {
    const { organisation, project } = await createTenant("late-response");
    const designer = await signIn(organisation.id, "DESIGNER");
    await upload(designer.jar, project.id, v1);

    const started = Promise.withResolvers<void>();
    const release = Promise.withResolvers<Response>();
    createResponse.mockImplementationOnce(() => {
      started.resolve();
      return release.promise;
    });
    const waiting = upload(designer.jar, project.id, v2);
    await started.promise;
    try {
      const newer = await (await upload(designer.jar, project.id, v2)).json();
      expect(newer.comparison.status).toBe("PENDING_REVIEW");
    } finally {
      release.resolve(Response.json(mockOutput));
      await waiting;
    }

    const older = await (await waiting).json();
    expect(older.comparison.status).toBe("SUPERSEDED");
    expect(await db.changeItem.count({ where: { organisationId: organisation.id, changeSetId: older.changeSetId } })).toBe(0);
  });

  it("blocks provider calls after the shared hourly budget is exhausted", async () => {
    const { organisation, project } = await createTenant("quota");
    const designer = await signIn(organisation.id, "DESIGNER");
    await upload(designer.jar, project.id, v1);
    const windowStart = new Date();
    windowStart.setUTCMinutes(0, 0, 0);
    await db.comparisonQuota.create({ data: { organisationId: organisation.id, windowStart, attempts: 10 } });

    const priorCalls = createResponse.mock.calls.length;
    const revision = await (await upload(designer.jar, project.id, v2)).json();
    expect(revision.comparison).toMatchObject({ status: "FAILED", failureReason: expect.stringContaining("hourly comparison limit") });
    expect(createResponse.mock.calls.length).toBe(priorCalls);
    expect(await db.documentVersion.count({ where: { organisationId: organisation.id, projectId: project.id } })).toBe(2);
  });
});
