import { portfolioRepository } from "@/lib/repositories";
import { imageStore } from "@/lib/storage/image-store";
import { nextSortOrder } from "@/lib/utils/collection";
import { uniqueSlug } from "@/lib/utils/slug";
import type { PortfolioProject, PortfolioProjectInput } from "@/types/portfolio";

export type SiteKey = "africonnect" | "lumina";

export const SITE_LABELS: Record<SiteKey, string> = {
  africonnect: "AfriConnect",
  lumina: "Lumina Cube",
};

type Visibility = Pick<
  PortfolioProject,
  "is_published" | "archived_at" | "show_on_africonnect" | "show_on_lumina_cube"
>;

export function isOnSite(project: Visibility, site: SiteKey): boolean {
  return site === "africonnect" ? project.show_on_africonnect : project.show_on_lumina_cube;
}

/** Sites where the project actually appears right now. */
export function liveSites(project: Visibility): SiteKey[] {
  if (!project.is_published || project.archived_at) return [];
  return (["africonnect", "lumina"] as const).filter((site) => isOnSite(project, site));
}

function toInput(project: PortfolioProject): PortfolioProjectInput {
  const { id: _id, created_at: _created, updated_at: _updated, ...input } = project;
  void _id;
  void _created;
  void _updated;
  return input;
}

export async function duplicateProject(
  project: PortfolioProject,
  all: PortfolioProject[],
): Promise<PortfolioProject> {
  const imageId = project.image_storage_path ? await imageStore.duplicate(project.image_storage_path).catch(() => null) : null;
  return portfolioRepository.create({
    ...toInput(project),
    name: `${project.name} (copy)`,
    slug: uniqueSlug(`${project.slug}-copy`, all.map((p) => p.slug)),
    is_published: false,
    show_on_africonnect: false,
    show_on_lumina_cube: false,
    featured: false,
    archived_at: null,
    sort_order: nextSortOrder(all),
    image_storage_path: imageId,
    scope: [...project.scope],
    also_delivered: project.also_delivered.map((item) => ({ ...item })),
  });
}

export async function deleteProject(project: PortfolioProject): Promise<void> {
  await portfolioRepository.remove(project.id);
  if (project.image_storage_path) await imageStore.remove(project.image_storage_path).catch(() => undefined);
}
