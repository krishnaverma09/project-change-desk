import "dotenv/config";
import { db } from "../src/server/db";
import { hashPassword } from "../src/server/auth/password";

const organisations = [
  { slug: "alpha", name: "Alpha", brandColor: "#1d4ed8", commentRequired: true, projectId: "project-a", projectName: "Project A — Cedar Heights" },
  { slug: "beta", name: "Beta", brandColor: "#047857", commentRequired: false, projectId: "project-b", projectName: "Project B — Maple Court" },
] as const;

const accounts = [
  { slug: "alpha", name: "Alpha Designer", email: "designer@alpha.example", role: "DESIGNER", department: "DESIGN", variable: "ALPHA_DESIGNER_PASSWORD" },
  { slug: "alpha", name: "Alpha Reviewer", email: "reviewer@alpha.example", role: "REVIEWER", department: null, variable: "ALPHA_REVIEWER_PASSWORD" },
  { slug: "alpha", name: "Alpha Marketing", email: "marketing@alpha.example", role: "MARKETING", department: "MARKETING", variable: "ALPHA_MARKETING_PASSWORD" },
  { slug: "beta", name: "Beta Reviewer", email: "reviewer@beta.example", role: "REVIEWER", department: null, variable: "BETA_REVIEWER_PASSWORD" },
] as const;

async function seed() {
  const users = await Promise.all(accounts.map(async ({ variable, ...account }) => {
    const password = process.env[variable];
    if (!password || password.length < 12 || password.length > 256) {
      throw new Error(`Set ${variable} to a password of 12–256 characters.`);
    }
    return { ...account, passwordHash: await hashPassword(password) };
  }));
  await db.$transaction(async (tx) => {
    for (const { projectId, projectName, ...config } of organisations) {
      const organisation = await tx.organisation.upsert({
        where: { slug: config.slug }, create: config, update: config,
      });
      await tx.project.upsert({
        where: { organisationId_id: { organisationId: organisation.id, id: projectId } },
        create: { id: projectId, name: projectName, organisationId: organisation.id },
        update: { name: projectName },
      });
      for (const user of users) {
        if (user.slug !== config.slug) continue;
        const account = { name: user.name, email: user.email, role: user.role, department: user.department, passwordHash: user.passwordHash };
        const existing = await tx.user.findUnique({ where: { email: account.email } });
        if (existing && existing.organisationId !== organisation.id) {
          throw new Error(`Seed email already belongs to another organisation: ${account.email}`);
        }
        await tx.user.upsert({
          where: { email: account.email },
          create: { ...account, organisationId: organisation.id },
          update: account,
        });
      }
    }
  });
  console.log("Seeded Alpha, Beta, two projects, and four demo users.");
}

try {
  await seed();
} finally {
  await db.$disconnect();
}
