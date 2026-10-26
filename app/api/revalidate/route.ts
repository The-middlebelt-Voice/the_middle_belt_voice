import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

const uuidPattern =
  "[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";

const tagSchema = new RegExp(
  `^(?:articles|categories|magazines|article:${uuidPattern}|category:${uuidPattern}|magazine:${uuidPattern})$`,
  "i",
);

function secretsMatch(provided: string, expected: string): boolean {
  const providedBuffer = Buffer.from(provided, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(providedBuffer, expectedBuffer);
}

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json(
    { error: { code, message } },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    },
  );
}

export async function POST(request: Request) {
  const expectedSecret = process.env.REVALIDATION_SECRET?.trim();

  if (!expectedSecret) {
    return errorResponse(
      503,
      "REVALIDATION_NOT_CONFIGURED",
      "Content revalidation is not configured.",
    );
  }

  const providedSecret = request.headers.get("x-revalidation-secret");

  if (!providedSecret || !secretsMatch(providedSecret, expectedSecret)) {
    return errorResponse(
      401,
      "INVALID_REVALIDATION_SECRET",
      "The revalidation request could not be authenticated.",
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return errorResponse(
      400,
      "INVALID_JSON",
      "The request body could not be parsed as JSON.",
    );
  }

  if (
    typeof payload !== "object" ||
    payload === null ||
    !("tags" in payload) ||
    !Array.isArray(payload.tags) ||
    payload.tags.length === 0 ||
    payload.tags.length > 20
  ) {
    return errorResponse(
      400,
      "INVALID_TAGS",
      "Provide between 1 and 20 content cache tags.",
    );
  }

  const tags = [...new Set(payload.tags)];

  if (
    tags.some((tag) => typeof tag !== "string" || !tagSchema.test(tag))
  ) {
    return errorResponse(
      400,
      "INVALID_TAGS",
      "One or more content cache tags are not supported.",
    );
  }

  for (const tag of tags) {
    revalidateTag(tag, "max");
  }

  return NextResponse.json(
    { revalidated: tags.length },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
