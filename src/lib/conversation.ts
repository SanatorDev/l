import type { Role } from "@src/constants/roles";
import { getRedisClient } from "@/lib/redis";

export const IMAGE_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] as const;

export type ImageMediaType = (typeof IMAGE_MEDIA_TYPES)[number];

export type TextContentBlock = {
  type: "text";
  text: string;
};

export type ImageContentBlock = {
  type: "image";
  source: {
    type: "base64";
    media_type: ImageMediaType;
    data: string;
  };
};

export type MessageContent = string | Array<TextContentBlock | ImageContentBlock>;

export type ConversationMessage = {
  role: Role;
  content: MessageContent;
};

export type ChatImagePayload = {
  mediaType: ImageMediaType;
  data: string;
};

const KEY_PREFIX = "conversation:";

function conversationKey(idempotencyKey: string): string {
  return `${KEY_PREFIX}${idempotencyKey}`;
}

export function buildUserContent(
  text: string,
  image?: ChatImagePayload,
): MessageContent {
  if (!image) {
    return text;
  }

  return [
    {
      type: "image",
      source: {
        type: "base64",
        media_type: image.mediaType,
        data: image.data,
      },
    },
    {
      type: "text",
      text,
    },
  ];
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
