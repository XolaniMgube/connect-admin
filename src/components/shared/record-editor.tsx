"use client";

import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { CollectionStatus } from "@/components/shared/collection-status";
import { FormSkeleton } from "@/components/shared/list-skeleton";
import { useCollection } from "@/hooks/use-collection";
import type { SupabaseCollection } from "@/lib/repositories/supabase-collection";
import type { BaseRecord } from "@/types/common";

interface RecordEditorProps<T extends BaseRecord, TInput extends object> {
  repository: SupabaseCollection<T, TInput>;
  /** Omit to create a new record. */
  id?: string;
  backHref: string;
  backLabel: string;
  notFoundTitle: string;
  render: (record: T | null, all: T[]) => React.ReactNode;
}

/** Loads the collection, then renders the form for a new or existing record. */
export function RecordEditor<T extends BaseRecord, TInput extends object>({
  repository,
  id,
  backHref,
  backLabel,
  notFoundTitle,
  render,
}: RecordEditorProps<T, TInput>) {
  const all = useCollection(repository);
  if (all === null) return <CollectionStatus repository={repository} skeleton={<FormSkeleton />} />;

  if (!id) return <>{render(null, all)}</>;

  const record = all.find((item) => item.id === id);
  if (!record) {
    return (
      <EmptyState
        icon={FileQuestion}
        title={notFoundTitle}
        description="It may have been deleted."
        action={
          <Button asChild variant="outline">
            <Link href={backHref}>{backLabel}</Link>
          </Button>
        }
      />
    );
  }
  // Keyed so the form re-initialises if a different record is opened.
  return <div key={record.id}>{render(record, all)}</div>;
}
