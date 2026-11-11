import type { Role } from "@src/constants/roles";
import { ROLES } from "@src/constants/roles";
import { Text } from "@src/Components/atoms/Text";
import { cn } from "@/lib/utils";

type MessageBubbleProps = {
  role: Role;
  content: string;
};

export function MessageBubble({ role, content }: MessageBubbleProps) {
  const isUser = role === ROLES.USER;

  return (
    <div
      className={cn(
        "flex max-w-[85%] flex-col gap-1 rounded-xl px-3.5 py-2.5 animate-in fade-in slide-in-from-bottom-1 duration-300",
        isUser
          ? "ml-auto rounded-br-sm bg-[color-mix(in_oklch,var(--primary),transparent_82%)] text-foreground"
          : "mr-auto rounded-bl-sm bg-[color-mix(in_oklch,black_55%,white_12%)] ring-1 ring-border",
      )}
    >
      <Text
        as="span"
        className="text-[0.7rem] font-semibold tracking-[0.06em] text-muted-foreground uppercase"
      >
        {isUser ? "You" : "Assistant"}
      </Text>
      <Text className="whitespace-pre-wrap text-sm leading-relaxed">
        {content.length > 0 ? content : !isUser ? "…" : content}
      </Text>
    </div>
  );
}
