export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

// Reject cross-origin form submissions, including attempts to swap a login session.
export function requireSameOrigin(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    throw new HttpError(403, "Invalid request origin.");
  }
}

export async function handleRequest(run: () => Promise<Response>) {
  try {
    return await run();
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Request failed", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ error: "Something went wrong." }, { status: 500 });
  }
}
