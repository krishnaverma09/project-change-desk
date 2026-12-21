import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { verifyPassword } from "@/server/auth/password";
import { endSession, startSession } from "@/server/auth/session";
import { handleRequest, requireSameOrigin } from "@/server/http";

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(256),
});
const dummyHash = `${"0".repeat(32)}:${"0".repeat(128)}`;

export function POST(request: Request) {
  return handleRequest(async () => {
    requireSameOrigin(request);
    const form = await request.formData().catch(() => null);
    const input = credentials.safeParse({ email: form?.get("email"), password: form?.get("password") });
    if (input.success) {
      const user = await db.user.findUnique({ where: { email: input.data.email } });
      const valid = await verifyPassword(input.data.password, user?.passwordHash ?? dummyHash);
      if (user && valid) {
        await endSession();
        await startSession(user);
        return NextResponse.redirect(new URL("/projects", request.url), 303);
      }
    }
    return NextResponse.redirect(new URL("/login?error=credentials", request.url), 303);
  });
}
