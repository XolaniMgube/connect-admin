"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EditorHeaderProps {
  title: string;
  badge?: React.ReactNode;
  onCancel: () => void;
  saving: boolean;
  submitLabel: string;
  /** Extra buttons placed before Cancel (e.g. Preview). */
  extra?: React.ReactNode;
}

/**
 * Title row with form actions. On small screens the actions move to a
 * sticky bottom bar so Save is always reachable.
 */
export function EditorHeader({ title, badge, onCancel, saving, submitLabel, extra }: EditorHeaderProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="truncate text-2xl font-semibold tracking-tight text-forest">{title}</h1>
        {badge}
      </div>
      <div className="flex items-center gap-2">
        {extra}
        <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur-md sm:static sm:z-auto sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <Button type="button" variant="ghost" onClick={onCancel} className="flex-1 sm:flex-none">
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="flex-1 sm:flex-none">
            {saving && <Loader2 className="animate-spin" />}
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function EditorColumns({ main, aside }: { main: React.ReactNode; aside: React.ReactNode }) {
  return (
    <div className="grid items-start gap-6 pb-20 sm:pb-0 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-6">{main}</div>
      <div className="space-y-6 lg:sticky lg:top-20">{aside}</div>
    </div>
  );
}
