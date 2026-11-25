import type { ChatImagePayload } from "@src/lib/conversation";

export type StreamMessageOptions = {
  content: string;
  image?: ChatImagePayload;
  idempotencyKey: string;
  onDelta: (chunk: string) => void;
  signal?: AbortSignal;
};

export async function streamMessage({
  content,
  image,
  idempotencyKey,
  onDelta,
  signal,
}: StreamMessageOptions): Promise<void> {
  const response = await fetch("/api/chatbot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, image, idempotencyKey }),
    signal,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || "Failed to get a reply");
  }

  if (!response.body) {
    throw new Error("No response body");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    if (chunk.length > 0) {
      onDelta(chunk);
    }
  }

  const trailing = decoder.decode();
  if (trailing.length > 0) {
    onDelta(trailing);
  }
}
