import { z } from "zod";
import { SLUG_PATTERN } from "@/lib/utils/slug";

export const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour, e.g. #123C2A");

export const slugField = z
  .string()
  .trim()
  .min(1, "Enter a slug")
  .max(80, "Keep it under 80 characters")
  .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens");

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** Empty string, or a full http(s) URL. */
export const optionalUrl = z
  .string()
  .trim()
  .refine((value) => value === "" || isHttpUrl(value), "Enter a full URL, including https://");

export const sortOrderField = z
  .number({ error: "Enter a number" })
  .int("Use a whole number")
  .min(0, "Use 0 or higher")
  .max(9999, "Use 9999 or lower");
