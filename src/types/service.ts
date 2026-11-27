import type { PortfolioService } from "./portfolio";

export const PRICING_MODELS = ["quote_only", "starting_from", "fixed"] as const;
export type PricingModel = (typeof PRICING_MODELS)[number];

export const PRICING_LABELS: Record<PricingModel, string> = {
  quote_only: "Quote only",
  starting_from: "Starting from",
  fixed: "Fixed price",
};

export const SERVICE_ICONS = [
  "globe",
  "palette",
  "printer",
  "briefcase",
  "shopping-cart",
  "megaphone",
  "layout",
  "pen-tool",
] as const;
export type ServiceIcon = (typeof SERVICE_ICONS)[number];

export interface ServicePackage {
  id: string;
  title: string;
  description: string;
  inclusions: string[];
  /** ZAR amount; null means priced on quote. */
  price: number | null;
}

export interface Service {
  id: string;
  name: string;
  slug: string;
  category: PortfolioService;
  icon: ServiceIcon;
  short_description: string;
  description: string;
  features: string[];
  image_id: string | null;
  image_alt: string;
  pricing_model: PricingModel;
  /** ZAR amount; required for fixed and starting_from. */
  price: number | null;
  /** e.g. "per month", "per page". */
  price_unit: string;
  currency: "ZAR";
  packages: ServicePackage[];
  sort_order: number;
  is_active: boolean;
  show_on_website: boolean;
  /** Seeded placeholder entry. Prices are not real AfriConnect prices. */
  is_sample: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export type ServiceInput = Omit<Service, "id" | "created_at" | "updated_at">;
