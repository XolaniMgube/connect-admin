import portfolioSeedJson from "./connect-admin-portfolio-seed.json";
import type { PortfolioProject, PortfolioService } from "@/types/portfolio";
import type { TeamMember } from "@/types/team";
import type { Service } from "@/types/service";

const SEED_DATE = "2026-01-01T00:00:00.000Z";

type PortfolioSeedEntry = (typeof portfolioSeedJson)[number];

/**
 * 19 entries from the website's PORTFOLIO_ARCHIVE. Names, slugs, copy and
 * ordering are preserved. Every entry starts as an unpublished draft.
 */
export function portfolioSeed(): PortfolioProject[] {
  return portfolioSeedJson.map((entry: PortfolioSeedEntry) => ({
    id: entry.id,
    name: entry.name,
    slug: entry.slug,
    service: entry.service as PortfolioService,
    category: entry.category,
    label: entry.label,
    gradient_from: entry.gradient_from,
    gradient_to: entry.gradient_to,
    image_path: entry.image_path ?? null,
    image_alt: entry.image_alt ?? "",
    project_year: entry.project_year,
    blurb: entry.blurb,
    project_url: entry.project_url ?? null,
    summary: entry.summary,
    scope: [...entry.scope],
    also_delivered: entry.also_delivered.map((item) => ({
      service: item.service as PortfolioService,
      cat: item.cat,
      image: item.image,
      imageAlt: item.imageAlt,
    })),
    sort_order: entry.sort_order,
    is_published: false,
    show_on_africonnect: false,
    show_on_lumina_cube: false,
    created_at: SEED_DATE,
    featured: entry.featured ?? false,
    archived_at: null,
    updated_at: SEED_DATE,
    image_id: null,
  }));
}

const emptyLinks = { linkedin: "", instagram: "", x: "", website: "" };

/** Placeholder profiles. Not real employees. */
export function teamSeed(): TeamMember[] {
  const base = {
    photo_id: null,
    photo_alt: "",
    links: emptyLinks,
    is_active: true,
    show_on_website: false,
    is_sample: true,
    archived_at: null,
    created_at: SEED_DATE,
    updated_at: SEED_DATE,
  };
  return [
    {
      ...base,
      id: "team_sample_1",
      full_name: "Sample Profile A",
      job_title: "Creative Director",
      department: "Design",
      short_bio: "Placeholder bio. Replace with an approved profile.",
      bio: "",
      sort_order: 1,
    },
    {
      ...base,
      id: "team_sample_2",
      full_name: "Sample Profile B",
      job_title: "Web Developer",
      department: "Development",
      short_bio: "Placeholder bio. Replace with an approved profile.",
      bio: "",
      sort_order: 2,
    },
    {
      ...base,
      id: "team_sample_3",
      full_name: "Sample Profile C",
      job_title: "Client Services Lead",
      department: "Client Services",
      short_bio: "Placeholder bio. Replace with an approved profile.",
      bio: "",
      sort_order: 3,
      is_active: false,
    },
  ];
}

/** Sample services. All quote-only: no real AfriConnect prices. */
export function serviceSeed(): Service[] {
  const base = {
    description: "",
    image_id: null,
    image_alt: "",
    pricing_model: "quote_only" as const,
    price: null,
    price_unit: "",
    currency: "ZAR" as const,
    is_active: true,
    show_on_website: false,
    is_sample: true,
    archived_at: null,
    created_at: SEED_DATE,
    updated_at: SEED_DATE,
  };
  return [
    {
      ...base,
      id: "svc_sample_websites",
      name: "Business Websites",
      slug: "business-websites",
      category: "websites",
      icon: "globe",
      short_description: "Design and build of business websites.",
      features: ["Responsive design", "Contact form", "Basic SEO setup"],
      packages: [
        {
          id: "pkg_sample_1",
          title: "Starter",
          description: "Single-page site.",
          inclusions: ["One page", "Contact form"],
          price: null,
        },
        {
          id: "pkg_sample_2",
          title: "Business",
          description: "Multi-page site.",
          inclusions: ["Up to five pages", "Contact form", "Analytics setup"],
          price: null,
        },
      ],
      sort_order: 1,
    },
    {
      ...base,
      id: "svc_sample_brand",
      name: "Logo & Brand Identity",
      slug: "logo-and-brand-identity",
      category: "brand",
      icon: "palette",
      short_description: "Logos, colour palettes and brand guidelines.",
      features: ["Logo concepts", "Colour palette", "Brand mock-ups"],
      packages: [],
      sort_order: 2,
    },
    {
      ...base,
      id: "svc_sample_print",
      name: "Print Design",
      slug: "print-design",
      category: "print",
      icon: "printer",
      short_description: "Banners, flyers, signage and vehicle branding.",
      features: ["Print-ready files", "Supplier liaison"],
      packages: [],
      sort_order: 3,
    },
    {
      ...base,
      id: "svc_sample_business",
      name: "Business Registration",
      slug: "business-registration",
      category: "business",
      icon: "briefcase",
      short_description: "Company registration and business profiles.",
      features: ["CIPC registration", "Company profile"],
      packages: [],
      sort_order: 4,
      is_active: false,
    },
  ];
}
