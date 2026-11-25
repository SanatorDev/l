import {
  IMAGE_MEDIA_TYPES,
  type ChatImagePayload,
  type ImageMediaType,
} from "@src/lib/conversation";
import { requireNonEmptyString } from "@src/lib/validate";

/** Anthropic base64 image limit is ~5MB decoded; base64 is ~4/3 of that. */
const MAX_BASE64_LENGTH = Math.floor((5 * 1024 * 1024 * 4) / 3);

export type ValidatedLLMRequest = {
  content: string;
  image?: ChatImagePayload;
  idempotencyKey: string;
  apiKey: string;
};

function isImageMediaType(value: unknown): value is ImageMediaType {
  return (
    typeof value === "string" &&
    (IMAGE_MEDIA_TYPES as readonly string[]).includes(value)
  );
}

function validateImage(image: unknown): ChatImagePayload | Response | undefined {
  if (image === undefined || image === null) {
    return undefined;
  }

  if (typeof image !== "object" || Array.isArray(image)) {
    return new Response("image must be an object", { status: 400 });
  }

  const { mediaType, data } = image as Record<string, unknown>;

  if (!isImageMediaType(mediaType)) {
    return new Response(
      `image.mediaType must be one of: ${IMAGE_MEDIA_TYPES.join(", ")}`,
      { status: 400 },
    );
  }

  if (typeof data !== "string" || data.trim().length === 0) {
    return new Response("image.data is required", { status: 400 });
  }

  const normalized = data.replace(/^data:[^;]+;base64,/, "").trim();
  if (normalized.length === 0) {
    return new Response("image.data is required", { status: 400 });
  }

  if (normalized.length > MAX_BASE64_LENGTH) {
    return new Response("image is too large (max 5MB)", { status: 400 });
  }

  if (!/^[A-Za-z0-9+/]+=*$/.test(normalized)) {
    return new Response("image.data must be valid base64", { status: 400 });
  }

  return { mediaType, data: normalized };
}

export function validateLLMRequest(body: {
  content: unknown;
  idempotencyKey: unknown;
  image?: unknown;
}): ValidatedLLMRequest | Response {
  const content = requireNonEmptyString(body.content, "content");
  if (content instanceof Response) {
    return content;
  }

  const idempotencyKey = requireNonEmptyString(
    body.idempotencyKey,
    "idempotencyKey",
  );
  if (idempotencyKey instanceof Response) {
    return idempotencyKey;
  }

  const image = validateImage(body.image);
  if (image instanceof Response) {
    return image;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response("ANTHROPIC_API_KEY is not set", { status: 500 });
  }

  return { content, image, idempotencyKey, apiKey };
}
