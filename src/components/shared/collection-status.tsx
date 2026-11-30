"use client";

import { CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { useCollectionState } from "@/hooks/use-collection";
import type { SupabaseCollection } from "@/lib/repositories/supabase-collection";
import type { BaseRecord } from "@/types/common";

/** Shown while a collection has no data: the skeleton, or the load error with a retry. */
export function CollectionStatus<T extends BaseRecord, TInput extends object>({
  repository,
  skeleton,
}: {
  repository: SupabaseCollection<T, TInput>;
  skeleton: React.ReactNode;
}) {
  const { error } = useCollectionState(repository);
  if (!error) return <>{skeleton}</>;
  return (
    <EmptyState
      icon={CloudOff}
      title="Couldn’t load content"
      description={error}
      action={
        <Button variant="outline" onClick={repository.retry}>
          Try again
        </Button>
      }
    />
  );
}
