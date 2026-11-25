import type { Role } from "@src/constants/roles";
import { MessageBubble } from "@src/Components/molecules/MessageBubble";
import { Text } from "@src/Components/atoms/Text";
import type { ChatImagePayload } from "@src/lib/conversation";
import { ScrollArea } from "@/components/ui/scroll-area";

export type ChatMessage = {
  id: string;
  role: Role;
  content: string;
  image?: ChatImagePayload;
};

type MessageListProps = {
  messages: ChatMessage[];
};

export function MessageList({ messages }: MessageListProps) {
  if (messages.length === 0) {
    return (
      <div className="flex min-h-[280px] flex-1 items-center justify-center">
        <Text muted>Start the conversation below.</Text>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[min(52vh,420px)] flex-1 pr-2">
      <div className="flex flex-col gap-3" role="log" aria-live="polite">
        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            role={message.role}
            content={message.content}
            image={message.image}
          />
        ))}
      </div>
    </ScrollArea>
  );
}
