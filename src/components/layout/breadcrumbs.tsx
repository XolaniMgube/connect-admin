"use client";

import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { GuardedLink } from "./navigation-guard";
import { NAV_ITEMS } from "./nav-items";

const NEW_LABELS: Record<string, string> = {
  "/portfolio": "New project",
  "/team": "New member",
  "/services": "New service",
};

export function Breadcrumbs() {
  const pathname = usePathname();
  const section = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  if (!section) return null;

  let current: string | null = null;
  if (pathname === `${section.href}/new`) current = NEW_LABELS[section.href];
  else if (pathname.endsWith("/edit")) current = "Edit";

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm">
        <li className="min-w-0">
          {current ? (
            <GuardedLink
              href={section.href}
              className="truncate rounded text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {section.label}
            </GuardedLink>
          ) : (
            <span aria-current="page" className="truncate font-medium">
              {section.label}
            </span>
          )}
        </li>
        {current && (
          <>
            <ChevronRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground/70" />
            <li aria-current="page" className="truncate font-medium">
              {current}
            </li>
          </>
        )}
      </ol>
    </nav>
  );
}
