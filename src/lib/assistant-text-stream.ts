import { ROLES } from "@src/constants/roles";
import {
  saveConversation,
  type ConversationMessage,
} from "@src/lib/conversation";

type TextDeltaStream = {
  on(event: "text", listener: (textDelta: string) => void): unknown;
  finalText(): Promise<string>;
  abort(): void;
};

type CreateAssistantTextStreamOptions = {
  stream: TextDeltaStream;
  idempotencyKey: string;
  messages: ConversationMessage[];
};

export function createAssistantTextStream({
  stream,
  idempotencyKey,
  messages,
}: CreateAssistantTextStreamOptions): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let totalMessage = "";

  return new ReadableStream<Uint8Array>({
    start(controller) {
      stream.on("text", (textDelta) => {
        totalMessage += textDelta;
        controller.enqueue(encoder.encode(textDelta));
      });

      stream
        .finalText()
        .then(async () => {
          const assistantMessage: ConversationMessage = {
            role: ROLES.ASSISTANT,
            content: totalMessage,
          };
          await saveConversation(idempotencyKey, [
            ...messages,
            assistantMessage,
          ]);
          controller.close();
        })
        .catch((reason) => {
          const message =
            reason instanceof Error ? reason.message : "Unexpected error";
          controller.error(new Error(message));
        });
    },
    cancel() {
      stream.abort();
    },
  });
}
