export const ROLES = {
  USER: "user",
  ASSISTANT: "assistant",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
