/** Turns Supabase errors into messages staff can act on. */

export const OFFLINE_MESSAGE = "Can’t reach the database. Check your connection and try again.";

interface ErrorLike {
  code?: string;
  message?: string;
  status?: number;
}

export function databaseMessage(error: ErrorLike): string {
  switch (error.code) {
    case "23505":
      return error.message?.includes("slug")
        ? "That slug is already used. Choose another."
        : "A record with these details already exists.";
    case "23514":
    case "22P02":
      return "Some values aren’t valid. Check the form and try again.";
    case "42501":
      return "You don’t have permission to make this change.";
    case "PGRST116":
      return "Record not found. It may have been deleted.";
    case "PGRST301":
    case "PGRST303":
      return "Your session has expired. Sign in again.";
  }
  if (error.message?.toLowerCase().includes("fetch")) return OFFLINE_MESSAGE;
  return error.message || "Something went wrong. Try again.";
}

export function storageMessage(error: ErrorLike): string {
  const message = error.message?.toLowerCase() ?? "";
  if (message.includes("fetch")) return OFFLINE_MESSAGE;
  if (message.includes("exceeded") || message.includes("too large")) return "Image must be 5 MB or smaller.";
  if (message.includes("mime") || message.includes("type")) return "Use a JPEG, PNG or WebP image.";
  if (message.includes("row-level security") || error.status === 403) {
    return "You don’t have permission to upload images.";
  }
  return "The image couldn’t be uploaded. Try again.";
}

export function signInMessage(error: ErrorLike): string {
  const message = error.message?.toLowerCase() ?? "";
  if (error.code === "invalid_credentials" || message.includes("invalid login")) {
    return "Incorrect email or password.";
  }
  if (error.code === "email_not_confirmed") return "Confirm your email address before signing in.";
  if (error.status === 429 || message.includes("rate limit")) {
    return "Too many attempts. Wait a minute and try again.";
  }
  if (message.includes("fetch")) return OFFLINE_MESSAGE;
  return error.message || "Sign-in failed. Try again.";
}
