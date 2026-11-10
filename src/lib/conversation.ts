import type { Role } from "@src/constants/roles";
import { getRedisClient } from "@/lib/redis";

export type ConversationMessage = {
  role: Role;
  content: string;
};

const KEY_PREFIX = "conversation:";

function conversationKey(idempotencyKey: string): string {
  return `${KEY_PREFIX}${idempotencyKey}`;
}

export async function getConversation(
  idempotencyKey: string,
): Promise<ConversationMessage[]> {
  const redis = await getRedisClient();
  const raw = await redis.get(conversationKey(idempotencyKey));

  if (typeof raw !== "string") {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as ConversationMessage[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveConversation(
  idempotencyKey: string,
  messages: ConversationMessage[],
): Promise<void> {
  const redis = await getRedisClient();
  await redis.set(conversationKey(idempotencyKey), JSON.stringify(messages));
}
