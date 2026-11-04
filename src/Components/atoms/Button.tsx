import type { ComponentProps } from "react";
import { Button as ShadcnButton } from "@/components/ui/button";

type ButtonProps = ComponentProps<typeof ShadcnButton> & {
  loading?: boolean;
};

export function Button({
  children,
  loading = false,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <ShadcnButton disabled={disabled || loading} {...props}>
      {loading ? "Sending…" : children}
    </ShadcnButton>
  );
}
