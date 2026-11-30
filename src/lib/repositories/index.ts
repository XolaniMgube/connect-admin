import { SupabaseCollection } from "@/lib/repositories/supabase-collection";
import type { PortfolioProject, PortfolioProjectInput } from "@/types/portfolio";
import { SOCIAL_PLATFORMS, type SocialLinks, type TeamMember, type TeamMemberInput } from "@/types/team";
import type { Service, ServiceInput } from "@/types/service";

export const portfolioRepository = new SupabaseCollection<PortfolioProject, PortfolioProjectInput>({
  table: "portfolio_projects",
  fromRow: (row) => {
    const project = row as unknown as PortfolioProject;
    return {
      ...project,
      image_alt: project.image_alt ?? "",
      scope: project.scope ?? [],
      also_delivered: project.also_delivered ?? [],
    };
  },
});

export const teamRepository = new SupabaseCollection<TeamMember, TeamMemberInput>({
  table: "team_members",
  fromRow: (row) => {
    const member = row as unknown as TeamMember;
    const stored = (member.links ?? {}) as Partial<SocialLinks>;
    const links = Object.fromEntries(
      SOCIAL_PLATFORMS.map((platform) => [platform, stored[platform] ?? ""]),
    ) as SocialLinks;
    return { ...member, links };
  },
});

export const serviceRepository = new SupabaseCollection<Service, ServiceInput>({
  table: "services",
  fromRow: (row) => {
    const service = row as unknown as Service;
    return {
      ...service,
      // numeric columns can arrive as strings.
      price: service.price === null ? null : Number(service.price),
      features: service.features ?? [],
      packages: service.packages ?? [],
    };
  },
});

/** Forget cached content, e.g. after signing out. */
export function clearCachedContent(): void {
  portfolioRepository.clear();
  teamRepository.clear();
  serviceRepository.clear();
}
