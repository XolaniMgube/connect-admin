/**
 * Public website profile for a team member.
 * This is not a user account: no credentials, HR or private data belongs here.
 */

export const SOCIAL_PLATFORMS = ["linkedin", "instagram", "x", "website"] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

export const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  linkedin: "LinkedIn",
  instagram: "Instagram",
  x: "X",
  website: "Website",
};

export type SocialLinks = Record<SocialPlatform, string>;

export interface TeamMember {
  id: string;
  full_name: string;
  job_title: string;
  department: string;
  short_bio: string;
  bio: string;
  photo_id: string | null;
  photo_alt: string;
  links: SocialLinks;
  sort_order: number;
  is_active: boolean;
  show_on_website: boolean;
  /** Seeded placeholder profile, not a real person. */
  is_sample: boolean;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export type TeamMemberInput = Omit<TeamMember, "id" | "created_at" | "updated_at">;

export const DEPARTMENTS = [
  "Leadership",
  "Design",
  "Development",
  "Marketing",
  "Operations",
  "Client Services",
] as const;
