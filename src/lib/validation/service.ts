import { z } from "zod";
import { PORTFOLIO_SERVICES } from "@/types/portfolio";
import { PRICING_MODELS, SERVICE_ICONS } from "@/types/service";
import { slugField, sortOrderField } from "./common";

/** Accepts "1500", "1 500", "1500.50", "R1,500". Empty means "no amount". */
export function parseAmount(value: string): number | null {
  const cleaned = value.replace(/[R\s,]/gi, "");
  if (cleaned === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return Number.NaN;
  return Number(cleaned);
}

const amountField = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(parseAmount(value)), "Enter an amount, e.g. 1500")
  .refine((value) => (parseAmount(value) ?? 0) <= 10_000_000, "Amount is too large");

export const packageSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1, "Enter a package name").max(60),
  description: z.string().trim().max(200, "Keep it under 200 characters"),
  inclusions: z.array(z.string()),
  price: amountField,
});

export const serviceFormSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a service name").max(80, "Keep it under 80 characters"),
    slug: slugField,
    category: z.enum(PORTFOLIO_SERVICES),
    icon: z.enum(SERVICE_ICONS),
    short_description: z
      .string()
      .trim()
      .min(1, "Add a short description")
      .max(160, "Keep it under 160 characters"),
    description: z.string().trim().max(1500, "Keep it under 1500 characters"),
    features: z.array(z.string()),
    image_alt: z.string().trim().max(200),
    pricing_model: z.enum(PRICING_MODELS),
    price: amountField,
    price_unit: z.string().trim().max(30, "Keep it under 30 characters"),
    packages: z.array(packageSchema),
    sort_order: sortOrderField,
    is_active: z.boolean(),
    show_on_website: z.boolean(),
  })
  .superRefine((values, ctx) => {
    if (values.pricing_model !== "quote_only" && !parseAmount(values.price)) {
      ctx.addIssue({ code: "custom", path: ["price"], message: "Enter a price, or choose Quote only" });
    }
  });

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;
