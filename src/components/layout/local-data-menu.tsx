"use client";

import { useState } from "react";
import { HardDrive, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { resetLocalData } from "@/lib/repositories";

export function LocalDataMenu() {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-1.5 rounded-full bg-card pr-3 pl-2.5 text-xs font-medium">
            <span aria-hidden className="size-1.5 rounded-full bg-amber-500" />
            Demo · Local data
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <div className="flex gap-2.5 px-2 py-2 text-xs leading-relaxed text-muted-foreground">
            <HardDrive className="mt-0.5 size-4 shrink-0" />
            <p>Changes are saved in this browser only. Nothing is synced to the live websites.</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
            <RotateCcw />
            Reset to sample data
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Reset local data?"
        description="All projects, team profiles, services and uploaded images in this browser will be replaced with the original sample data."
        confirmLabel="Reset"
        destructive
        onConfirm={async () => {
          await resetLocalData();
          toast.success("Local data reset");
        }}
      />
    </>
  );
}
