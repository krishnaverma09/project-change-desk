import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "../db";

export const sessionCookie = "change_desk_session";
const sessionSeconds = 8 * 60 * 60;

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// The browser holds a random token. The database holds its digest and current user.
export async function startSession(user: { id: string; organisationId: string }) {
  const token = randomBytes(32).toString("base64url");
  await db.session.create({
    data: {
      tokenHash: tokenHash(token),
      organisationId: user.organisationId,
      userId: user.id,
      expiresAt: new Date(Date.now() + sessionSeconds * 1000),
    },
  });
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionSeconds,
  });
}

export async function getSession() {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: tokenHash(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true, name: true, organisationId: true, role: true, department: true,
          organisation: { select: { name: true, brandColor: true, commentRequired: true } },
        },
      },
    },
  });
  return session && session.expiresAt > new Date() ? session.user : null;
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: tokenHash(token) } });
  jar.delete(sessionCookie);
}
