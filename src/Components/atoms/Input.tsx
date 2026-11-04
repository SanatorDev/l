import type { ComponentProps } from "react";
import { Input as ShadcnInput } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type InputProps = ComponentProps<typeof ShadcnInput>;

export function Input({ className, ...props }: InputProps) {
  return <ShadcnInput className={cn("h-10", className)} {...props} />;
}
