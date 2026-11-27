"use client";

import { RecordEditor } from "@/components/shared/record-editor";
import { portfolioRepository } from "@/lib/repositories";
import { ProjectForm } from "./project-form";

export function ProjectEditor({ id }: { id?: string }) {
  return (
    <RecordEditor
      repository={portfolioRepository}
      id={id}
      backHref="/portfolio"
      backLabel="Back to portfolio"
      notFoundTitle="Project not found"
      render={(project, all) => <ProjectForm project={project} all={all} />}
    />
  );
}
