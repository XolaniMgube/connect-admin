import { FolderKanban, Tags, Users, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: "/portfolio" | "/team" | "/services";
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/portfolio", label: "Portfolio", icon: FolderKanban },
  { href: "/team", label: "Team", icon: Users },
  { href: "/services", label: "Services & Pricing", icon: Tags },
];

export const APP_VERSION = "1.0.0";
