import { z } from "zod";
import { optionalUrl, sortOrderField } from "./common";

export const memberFormSchema = z.object({
  full_name: z.string().trim().min(1, "Enter a name").max(80, "Keep it under 80 characters"),
  job_title: z.string().trim().min(1, "Enter a job title").max(80, "Keep it under 80 characters"),
  department: z.string().trim().min(1, "Enter a department").max(60, "Keep it under 60 characters"),
  short_bio: z.string().trim().max(160, "Keep it under 160 characters"),
  bio: z.string().trim().max(1200, "Keep it under 1200 characters"),
  photo_alt: z.string().trim().max(200, "Keep it under 200 characters"),
  links: z.object({
    linkedin: optionalUrl,
    instagram: optionalUrl,
    x: optionalUrl,
    website: optionalUrl,
  }),
  sort_order: sortOrderField,
  is_active: z.boolean(),
  show_on_website: z.boolean(),
});

export type MemberFormValues = z.infer<typeof memberFormSchema>;
