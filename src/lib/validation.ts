import { z } from "zod";

export interface PasswordRule {
  id: "length" | "upper" | "lower";
  label: string;
  test: (value: string) => boolean;
}

/** Shared client/server password policy: 6+ chars, one uppercase, one lowercase. */
export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: "length",
    label: "At least 6 characters",
    test: (value) => value.length >= 6,
  },
  {
    id: "upper",
    label: "One uppercase letter (A–Z)",
    test: (value) => /[A-Z]/.test(value),
  },
  {
    id: "lower",
    label: "One lowercase letter (a–z)",
    test: (value) => /[a-z]/.test(value),
  },
];

export function isStrongPassword(value: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(value));
}

export const passwordSchema = z
  .string()
  .min(1, "Password is required.")
  .min(6, "Password must be at least 6 characters.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.");

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .email("Enter a valid email address.");

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters.")
  .max(80, "Name must be 80 characters or fewer.");

export const BANGLADESH_PHONE_PATTERN = /^(?:\+?880|0)1[3-9]\d{8}$/;

export function normaliseOptionalUrl(value?: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export const optionalImageUrlSchema = z
  .string()
  .trim()
  .max(500, "Image URL is too long.")
  .refine(
    (value) => value === "" || /^https?:\/\/\S+$/i.test(value),
    "Enter a full image URL starting with http:// or https://"
  );
