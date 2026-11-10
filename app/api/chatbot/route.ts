import Anthropic from "@anthropic-ai/sdk";
import { ROLES } from "@src/constants/roles";
import {
  getConversation,
  saveConversation,
  type ConversationMessage,
} from "@src/lib/conversation";

export async function POST(request: Request) {
  try {
    const { content, idempotencyKey } = await request.json();

    if (typeof content !== "string" || content.trim().length === 0) {
      return new Response("content is required", { status: 400 });
    }

    if (
      typeof idempotencyKey !== "string" ||
      idempotencyKey.trim().length === 0
    ) {
      return new Response("idempotencyKey is required", { status: 400 });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return new Response("ANTHROPIC_API_KEY is not set", { status: 500 });
    }

    const conversation = await getConversation(idempotencyKey);
    const userMessage: ConversationMessage = {
      role: ROLES.USER,
      content,
    };
    const messages = [...conversation, userMessage];

    const client = new Anthropic({ apiKey });

    const message = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 1000,
      messages,
    });

    const totalMessage = message.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("");

    const assistantMessage: ConversationMessage = {
      role: ROLES.ASSISTANT,
      content: totalMessage,
    };

    await saveConversation(idempotencyKey, [...messages, assistantMessage]);

    return new Response(totalMessage, { status: 200 });
  } catch (reason) {
    const message =
      reason instanceof Error ? reason.message : "Unexpected error";

    return new Response(message, { status: 500 });
  }
}
