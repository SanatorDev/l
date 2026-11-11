import { requireNonEmptyString } from "@src/lib/validate";

export type ValidatedLLMRequest = {
  content: string;
  idempotencyKey: string;
  apiKey: string;
};

export function validateLLMRequest(body: {
  content: unknown;
  idempotencyKey: unknown;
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

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return new Response("ANTHROPIC_API_KEY is not set", { status: 500 });
  }

  return { content, idempotencyKey, apiKey };
}
