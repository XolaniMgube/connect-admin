import { Suspense } from "react";
import type { Metadata } from "next";
import { ProjectEditor } from "@/components/portfolio/project-editor";
import { FormSkeleton } from "@/components/shared/list-skeleton";

export const metadata: Metadata = { title: "Edit project" };

export default function EditProjectPage({ params }: PageProps<"/portfolio/[id]/edit">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      {params.then(({ id }) => (
        <ProjectEditor id={id} />
      ))}
    </Suspense>
  );
}
