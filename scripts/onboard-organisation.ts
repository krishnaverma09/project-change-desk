import "dotenv/config";
import { z } from "zod";
import { db } from "../src/server/db";
import { hashPassword } from "../src/server/auth/password";

const inputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(50),
  name: z.string().trim().min(1).max(100),
  brandColor: z.string().regex(/^#[0-9a-f]{6}$/i),
  reviewerEmail: z.string().trim().toLowerCase().email().max(254),
  commentRule: z.enum(["required", "optional"]),
  projectName: z.string().trim().min(1).max(120),
  password: z.string().min(12).max(256),
});
const [slug, name, brandColor, reviewerEmail, commentRule, projectName] = process.argv.slice(2);
const input = inputSchema.safeParse({
  slug, name, brandColor, reviewerEmail, commentRule, projectName,
  password: process.env.ONBOARD_REVIEWER_PASSWORD,
});

try {
  if (!input.success) {
    console.error('Set ONBOARD_REVIEWER_PASSWORD and run npm run org:onboard -- <slug> "<name>" "#rrggbb" <reviewer-email> <required|optional> "<project-name>"');
    process.exitCode = 1;
  } else {
    const config = input.data;
    const passwordHash = await hashPassword(config.password);
    await db.$transaction(async tx => {
      const organisation = await tx.organisation.create({
        data: {
          slug: config.slug,
          name: config.name,
          brandColor: config.brandColor,
          commentRequired: config.commentRule === "required",
        },
      });
      await tx.user.create({
        data: {
          organisationId: organisation.id,
          name: `${config.name} Reviewer`,
          email: config.reviewerEmail,
          passwordHash,
          role: "REVIEWER",
        },
      });
      await tx.project.create({
        data: { organisationId: organisation.id, name: config.projectName },
      });
    });
    console.log(`Created ${config.name} with its reviewer and starter project.`);
  }
} catch (error) {
  const duplicate = error instanceof Error && "code" in error && error.code === "P2002";
  console.error(duplicate ? "Organisation slug or reviewer email already exists." : "Onboarding failed. Check the database connection.");
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
