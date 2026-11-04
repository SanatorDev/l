import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type TextProps = HTMLAttributes<HTMLParagraphElement> & {
  as?: "p" | "span";
  muted?: boolean;
};

export function Text({
  as: Tag = "p",
  muted = false,
  className,
  children,
  ...props
}: TextProps) {
  return (
    <Tag
      className={cn(
        "text-sm leading-relaxed",
        muted && "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}
