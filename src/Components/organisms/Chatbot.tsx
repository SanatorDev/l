"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { ROLES } from "@src/constants/roles";
import { ChatForm } from "@src/Components/molecules/ChatForm";
import {
  MessageList,
  type ChatMessage,
} from "@src/Components/organisms/MessageList";
import { Text } from "@src/Components/atoms/Text";
import {
  Card,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { streamMessage } from "@src/lib/stream-message";

export function Chatbot() {
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");

  const sendMessage = useMutation({
    mutationFn: async ({
      content,
      assistantId,
    }: {
      content: string;
      assistantId: string;
    }) => {
      await streamMessage({
        content,
        idempotencyKey,
        onDelta: (chunk) => {
          setMessages((current) =>
            current.map((message) =>
              message.id === assistantId
                ? { ...message, content: message.content + chunk }
                : message,
            ),
          );
        },
      });
    },
    onError: (_error, { assistantId }) => {
      setMessages((current) =>
        current.filter(
          (message) =>
            message.id !== assistantId || message.content.length > 0,
        ),
      );
    },
  });

  const handleSubmit = (content: string) => {
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: ROLES.USER,
      content,
    };
    const assistantId = crypto.randomUUID();
    const assistantMessage: ChatMessage = {
      id: assistantId,
      role: ROLES.ASSISTANT,
      content: "",
    };

    setMessages((current) => [...current, userMessage, assistantMessage]);
    setDraft("");
    sendMessage.reset();
    sendMessage.mutate({ content, assistantId });
  };

  const errorMessage =
    sendMessage.error instanceof Error
      ? sendMessage.error.message
      : sendMessage.error
        ? "Unexpected error"
        : null;

  return (
    <Card
      aria-label="Chatbot"
      className="min-h-[420px] border-0 bg-[color-mix(in_oklch,black_72%,white_10%)] shadow-2xl shadow-black/40 ring-1 ring-[color-mix(in_oklch,white_14%,transparent)] backdrop-blur-md"
    >
      <CardContent className="flex flex-1 flex-col gap-3">
        <MessageList messages={messages} />
        {errorMessage && (
          <Text className="text-destructive" role="alert">
            {errorMessage}
          </Text>
        )}
      </CardContent>
      <CardFooter className="border-t border-[color-mix(in_oklch,white_10%,transparent)] bg-[color-mix(in_oklch,black_55%,transparent)]">
        <div className="w-full">
          <ChatForm
            value={draft}
            onChange={setDraft}
            onSubmit={handleSubmit}
            loading={sendMessage.isPending}
          />
        </div>
      </CardFooter>
    </Card>
  );
}
