"use client";

import { useState } from "react";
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

async function sendMessage(
  content: string,
  idempotencyKey: string,
): Promise<string> {
  const response = await fetch("/api/chatbot", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, idempotencyKey }),
  });

  const text = await response.text();

  if (!response.ok) {
    throw new Error(text || "Failed to get a reply");
  }

  return text;
}

export function Chatbot() {
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (content: string) => {
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: ROLES.USER,
      content,
    };

    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setError(null);
    setLoading(true);

    try {
      const reply = await sendMessage(content, idempotencyKey);
      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: ROLES.ASSISTANT,
        content: reply,
      };
      setMessages((current) => [...current, assistantMessage]);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unexpected error",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card
      aria-label="Chatbot"
      className="min-h-[420px] border-0 bg-[color-mix(in_oklch,black_72%,white_10%)] shadow-2xl shadow-black/40 ring-1 ring-[color-mix(in_oklch,white_14%,transparent)] backdrop-blur-md"
    >
      <CardContent className="flex flex-1 flex-col gap-3">
        <MessageList messages={messages} />
        {error && (
          <Text className="text-destructive" role="alert">
            {error}
          </Text>
        )}
      </CardContent>
      <CardFooter className="border-t border-[color-mix(in_oklch,white_10%,transparent)] bg-[color-mix(in_oklch,black_55%,transparent)]">
        <div className="w-full">
          <ChatForm
            value={draft}
            onChange={setDraft}
            onSubmit={handleSubmit}
            loading={loading}
          />
        </div>
      </CardFooter>
    </Card>
  );
}
