import { LocalCollection } from "@/lib/storage/local-collection";
import { imageStore } from "@/lib/storage/image-store";
import { portfolioSeed, serviceSeed, teamSeed } from "@/data/seed";
import type { PortfolioProject, PortfolioProjectInput } from "@/types/portfolio";
import type { TeamMember, TeamMemberInput } from "@/types/team";
import type { Service, ServiceInput } from "@/types/service";

/**
 * Browser-local repositories (V1). Swap these for Supabase-backed
 * implementations of `Repository` in Phase 2.
 */
export const portfolioRepository = new LocalCollection<PortfolioProject, PortfolioProjectInput>({
  key: "connect-admin:portfolio",
  version: 1,
  seed: portfolioSeed,
  idPrefix: "prj",
});

export const teamRepository = new LocalCollection<TeamMember, TeamMemberInput>({
  key: "connect-admin:team",
  version: 1,
  seed: teamSeed,
  idPrefix: "tm",
});

export const serviceRepository = new LocalCollection<Service, ServiceInput>({
  key: "connect-admin:services",
  version: 1,
  seed: serviceSeed,
  idPrefix: "svc",
});

/** Restore every module to its seed data and clear local images. */
export async function resetLocalData(): Promise<void> {
  portfolioRepository.reset();
  teamRepository.reset();
  serviceRepository.reset();
  await imageStore.clear();
}
