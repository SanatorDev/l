import Anthropic from "@anthropic-ai/sdk";
import {
  CHATBOT_MODEL,
  CHATBOT_SYSTEM_MESSAGE,
  CHATBOT_WEB_SEARCH_TOOL,
} from "@src/constants/chatbot-system";
import { ROLES } from "@src/constants/roles";
import { createAssistantTextStream } from "@src/lib/assistant-text-stream";
import {
  buildUserContent,
  getConversation,
  type ConversationMessage,
} from "@src/lib/conversation";
import { validateLLMRequest } from "@src/lib/validate-llm-request";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validated = validateLLMRequest(body);

    if (validated instanceof Response) {
      return validated;
    }

    const { content, image, idempotencyKey, apiKey } = validated;

    const conversation = await getConversation(idempotencyKey);
    const userMessage: ConversationMessage = {
      role: ROLES.USER,
      content: buildUserContent(content, image),
    };
    const messages = [...conversation, userMessage];

    const client = new Anthropic({ apiKey });
    const stream = client.messages.stream({
      model: CHATBOT_MODEL,
      max_tokens: 1000,
      messages,
      system: CHATBOT_SYSTEM_MESSAGE,
      tools: [CHATBOT_WEB_SEARCH_TOOL],
    });

    const readable = createAssistantTextStream({
      stream,
      idempotencyKey,
      messages,
    });

    return new Response(readable, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (reason) {
    const message =
      reason instanceof Error ? reason.message : "Unexpected error";

    return new Response(message, { status: 500 });
  }
}
