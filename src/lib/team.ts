import { teamRepository } from "@/lib/repositories";
import { imageStore } from "@/lib/storage/image-store";
import type { TeamMember } from "@/types/team";

export async function deleteMember(member: TeamMember): Promise<void> {
  await teamRepository.remove(member.id);
  if (member.photo_storage_path) await imageStore.remove(member.photo_storage_path).catch(() => undefined);
}

export async function archiveMember(member: TeamMember): Promise<void> {
  await teamRepository.update(member.id, {
    archived_at: new Date().toISOString(),
    show_on_website: false,
  });
}
