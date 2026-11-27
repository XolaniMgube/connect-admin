"use client";

import { Suspense, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { BrandWordmark } from "./brand";
import { Breadcrumbs } from "./breadcrumbs";
import { LocalDataMenu } from "./local-data-menu";
import { GuardedLink, NavigationGuardProvider } from "./navigation-guard";
import { APP_VERSION, NAV_ITEMS } from "./nav-items";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <NavigationGuardProvider>
      <div className="flex min-h-dvh">
        {/* Desktop sidebar */}
        <aside
          className={cn(
            "sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-card transition-[width] duration-200 lg:flex",
            collapsed ? "w-[68px]" : "w-60",
          )}
        >
          <SidebarContent collapsed={collapsed} />
        </aside>

        {/* Mobile drawer */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-72 max-w-[85vw] gap-0 p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SheetDescription className="sr-only">Connect Admin sections</SheetDescription>
            <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md sm:px-5">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu />
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="hidden text-muted-foreground lg:inline-flex"
                  onClick={() => setCollapsed((value) => !value)}
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{collapsed ? "Expand sidebar" : "Collapse sidebar"}</TooltipContent>
            </Tooltip>
            <Suspense fallback={null}>
              <Breadcrumbs />
            </Suspense>
            <div className="ml-auto">
              <LocalDataMenu />
            </div>
          </header>
          <main className="flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-8 lg:pt-8">
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>
        </div>
      </div>
    </NavigationGuardProvider>
  );
}

function SidebarContent({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-14 items-center border-b", collapsed ? "justify-center px-2" : "px-4")}>
        <GuardedLink href="/portfolio" onClick={onNavigate} className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <BrandWordmark collapsed={collapsed} />
        </GuardedLink>
      </div>

      <Suspense fallback={<SidebarNav collapsed={collapsed} pathname={null} />}>
        <CurrentSidebarNav collapsed={collapsed} onNavigate={onNavigate} />
      </Suspense>

      <div className={cn("border-t px-4 py-3 text-xs text-muted-foreground", collapsed && "px-0 text-center")}>
        {collapsed ? `v${APP_VERSION}` : `Connect Admin v${APP_VERSION}`}
      </div>
    </div>
  );
}

function CurrentSidebarNav(props: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return <SidebarNav {...props} pathname={pathname} />;
}

function SidebarNav({
  collapsed,
  onNavigate,
  pathname,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  pathname: string | null;
}) {
  return (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-5">
      {!collapsed && (
        <p className="mb-2 px-2.5 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
          Content
        </p>
      )}
      <ul className="space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = pathname !== null && (pathname === item.href || pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;
          const link = (
            <GuardedLink
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                collapsed && "justify-center px-0",
                active
                  ? "bg-accent text-forest"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {active && (
                <span aria-hidden className="absolute top-2 bottom-2 left-0 w-[3px] rounded-full bg-forest" />
              )}
              <Icon className={cn("size-[18px] shrink-0", active ? "text-forest" : "text-muted-foreground group-hover:text-foreground")} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </GuardedLink>
          );
          return (
            <li key={item.href}>
              {collapsed ? (
                <Tooltip>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              ) : (
                link
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
