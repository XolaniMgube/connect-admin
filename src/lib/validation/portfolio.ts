import { z } from "zod";
import { PORTFOLIO_SERVICES } from "@/types/portfolio";
import { hexColor, optionalUrl, slugField, sortOrderField } from "./common";

export const alsoDeliveredSchema = z.object({
  service: z.enum(PORTFOLIO_SERVICES),
  cat: z.string().trim().min(1, "Enter a category").max(60),
  image: z.string().trim().max(200),
  imageAlt: z.string().trim().max(200),
});

export const projectFormSchema = z.object({
  name: z.string().trim().min(1, "Enter a project name").max(120, "Keep it under 120 characters"),
  slug: slugField,
  service: z.enum(PORTFOLIO_SERVICES),
  category: z.string().trim().min(1, "Enter a category").max(60, "Keep it under 60 characters"),
  label: z.string().trim().max(24, "Keep it under 24 characters"),
  project_year: z
    .number({ error: "Enter a year" })
    .int("Enter a year")
    .min(1990, "Enter a year from 1990")
    .max(2100, "Enter a valid year"),
  blurb: z.string().trim().min(1, "Add a short blurb").max(160, "Keep it under 160 characters"),
  summary: z.string().trim().max(600, "Keep it under 600 characters"),
  project_url: optionalUrl,
  scope: z.array(z.string()),
  also_delivered: z.array(alsoDeliveredSchema),
  gradient_from: hexColor,
  gradient_to: hexColor,
  image_path: z.string().trim().max(200),
  image_alt: z.string().trim().max(200, "Keep it under 200 characters"),
  sort_order: sortOrderField,
  is_published: z.boolean(),
  show_on_africonnect: z.boolean(),
  show_on_lumina_cube: z.boolean(),
  featured: z.boolean(),
});

export type ProjectFormValues = z.infer<typeof projectFormSchema>;
