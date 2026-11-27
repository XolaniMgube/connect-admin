"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "./confirm-dialog";

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

/** Runs a local mutation and reports the outcome as a toast. */
export async function runAction(action: () => Promise<unknown>, success: string, description?: string) {
  try {
    await action();
    toast.success(success, { description });
  } catch (error) {
    toast.error(errorMessage(error));
  }
}

interface RecordActionsProps {
  name: string;
  /** e.g. "profile", "service" — used in the delete dialog. */
  noun: string;
  editHref: string;
  archived: boolean;
  onArchive: () => Promise<void>;
  onRestore: () => Promise<void>;
  onDelete: () => Promise<void>;
  /** Extra items shown after Edit. */
  children?: React.ReactNode;
}

export function RecordActions({
  name,
  noun,
  editHref,
  archived,
  onArchive,
  onRestore,
  onDelete,
  children,
}: RecordActionsProps) {
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${name}`} className="text-muted-foreground">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onSelect={() => router.push(editHref)}>
            <Pencil />
            Edit
          </DropdownMenuItem>
          {children}
          <DropdownMenuSeparator />
          {archived ? (
            <DropdownMenuItem onSelect={() => void onRestore()}>
              <ArchiveRestore />
              Restore
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => void onArchive()}>
              <Archive />
              Archive
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onSelect={() => setDeleteOpen(true)}>
            <Trash2 />
            Delete permanently
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${noun} permanently?`}
        description={
          <>
            <strong className="font-medium text-foreground">{name}</strong> will be removed. This can’t be undone.
            Archive it instead to keep a copy.
          </>
        }
        confirmLabel="Delete"
        destructive
        onConfirm={onDelete}
      />
    </>
  );
}
