import { useRef, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@src/Components/atoms/Button";
import { Input } from "@src/Components/atoms/Input";
import {
  IMAGE_MEDIA_TYPES,
  type ChatImagePayload,
  type ImageMediaType,
} from "@src/lib/conversation";

export type ChatFormSubmitValue = {
  content: string;
  image?: ChatImagePayload;
};

type ChatFormProps = {
  value: string;
  image: ChatImagePayload | null;
  imagePreviewUrl: string | null;
  onChange: (value: string) => void;
  onImageChange: (image: ChatImagePayload | null, previewUrl: string | null) => void;
  onSubmit: (value: ChatFormSubmitValue) => void;
  loading?: boolean;
  placeholder?: string;
};

const ACCEPT = IMAGE_MEDIA_TYPES.join(",");

function isImageMediaType(value: string): value is ImageMediaType {
  return (IMAGE_MEDIA_TYPES as readonly string[]).includes(value);
}

async function fileToImagePayload(file: File): Promise<ChatImagePayload> {
  if (!isImageMediaType(file.type)) {
    throw new Error("Use a JPEG, PNG, GIF, or WebP image");
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }

  return {
    mediaType: file.type,
    data: btoa(binary),
  };
}

export function ChatForm({
  value,
  image,
  imagePreviewUrl,
  onChange,
  onImageChange,
  onSubmit,
  loading = false,
  placeholder = "Ask something…",
}: ChatFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const clearImage = () => {
    onImageChange(null, null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const payload = await fileToImagePayload(file);
      const previewUrl = URL.createObjectURL(file);
      if (imagePreviewUrl) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
      onImageChange(payload, previewUrl);
    } catch (reason) {
      clearImage();
      const message =
        reason instanceof Error ? reason.message : "Could not read image";
      window.alert(message);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if ((!trimmed && !image) || loading) return;
    onSubmit({
      content: trimmed || "What can you tell me about this image?",
      image: image ?? undefined,
    });
  };

  return (
    <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
      {imagePreviewUrl && (
        <div className="relative w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imagePreviewUrl}
            alt="Selected upload"
            className="max-h-28 rounded-lg object-cover ring-1 ring-[color-mix(in_oklch,white_14%,transparent)]"
          />
          <button
            type="button"
            onClick={clearImage}
            disabled={loading}
            aria-label="Remove image"
            className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-background text-foreground ring-1 ring-border"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT}
          className="sr-only"
          disabled={loading}
          onChange={handleFileChange}
        />
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={loading}
          aria-label="Attach image"
          className="sm:px-4"
          onClick={() => fileInputRef.current?.click()}
        >
          <ImagePlus className="size-4" />
        </Button>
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
      </div>
    </form>
  );
}
