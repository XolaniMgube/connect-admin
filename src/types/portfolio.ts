/** Portfolio project: a row of the Supabase table `public.portfolio_projects`. */

export const PORTFOLIO_SERVICES = ["websites", "brand", "print", "business"] as const;
export type PortfolioService = (typeof PORTFOLIO_SERVICES)[number];

export const SERVICE_LABELS: Record<PortfolioService, string> = {
  websites: "Websites",
  brand: "Branding",
  print: "Print",
  business: "Business",
};

/** Matches the `also_delivered` jsonb items in the existing website data. */
export interface AlsoDeliveredItem {
  service: PortfolioService;
  cat: string;
  image: string;
  imageAlt: string;
}

export interface PortfolioProject {
  id: string;
  name: string;
  slug: string;
  service: PortfolioService;
  category: string;
  label: string;
  gradient_from: string;
  gradient_to: string;
  /** Path on the public website, e.g. `/portfolio/example.png`. Not served by this app. */
  image_path: string | null;
  image_alt: string;
  project_year: number;
  blurb: string;
  project_url: string | null;
  summary: string;
  scope: string[];
  also_delivered: AlsoDeliveredItem[];
  sort_order: number;
  is_published: boolean;
  show_on_africonnect: boolean;
  show_on_lumina_cube: boolean;
  created_at: string;

  // Added by the Connect Admin migration (supabase/migrations).
  featured: boolean;
  archived_at: string | null;
  updated_at: string;
  /** Cover uploaded in Connect Admin: object path in the `content-images` bucket. */
  image_storage_path: string | null;
}

export type PortfolioProjectInput = Omit<PortfolioProject, "id" | "created_at" | "updated_at">;
