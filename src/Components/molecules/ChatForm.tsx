import type { FormEvent } from "react";
import { Button } from "@src/Components/atoms/Button";
import { Input } from "@src/Components/atoms/Input";

type ChatFormProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  loading?: boolean;
  placeholder?: string;
};

export function ChatForm({
  value,
  onChange,
  onSubmit,
  loading = false,
  placeholder = "Ask something…",
}: ChatFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || loading) return;
    onSubmit(trimmed);
  };

  return (
    <form className="flex flex-col gap-2 sm:flex-row" onSubmit={handleSubmit}>
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={loading}
        aria-label="Chat message"
        className="flex-1"
      />
      <Button type="submit" loading={loading} size="lg" className="sm:px-5">
        Send
      </Button>
    </form>
  );
}
