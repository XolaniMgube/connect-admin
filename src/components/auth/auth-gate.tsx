"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { CloudOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "@/components/layout/brand";
import { useAuth } from "./auth-provider";

/**
 * Shows its children only to a signed-in content manager.
 * This is a UI gate: Row Level Security is what protects the data.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const { state, retry } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (state.status !== "signed-out") return;
    const next = `${window.location.pathname}${window.location.search}`;
    router.replace(next === "/" || next.startsWith("/login") ? "/login" : `/login?next=${encodeURIComponent(next)}`);
  }, [state.status, router]);

  if (state.status === "signed-in") return <>{children}</>;

  return (
    <div className="grid min-h-dvh place-items-center px-6">
      {state.status === "error" ? (
        <div className="flex max-w-sm flex-col items-center text-center">
          <span className="mb-4 grid size-11 place-items-center rounded-xl bg-accent text-forest">
            <CloudOff className="size-5" />
          </span>
          <p className="font-medium">Connect Admin can’t start</p>
          <p className="mt-1 text-sm text-muted-foreground">{state.message}</p>
          <Button variant="outline" className="mt-5" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4" role="status" aria-label="Loading">
          <BrandMark />
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        </div>
      )}
    </div>
  );
}
