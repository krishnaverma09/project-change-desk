import { NextResponse } from "next/server";
import { endSession } from "@/server/auth/session";
import { handleRequest, requireSameOrigin } from "@/server/http";

export function POST(request: Request) {
  return handleRequest(async () => {
    requireSameOrigin(request);
    await endSession();
    return NextResponse.redirect(new URL("/login", request.url), 303);
  });
}
