"use client";

import { ArrowUpRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { liveSites, SITE_LABELS } from "@/lib/portfolio";
import { SERVICE_LABELS, type PortfolioProject } from "@/types/portfolio";
import { ProjectCover } from "./project-cover";

export type ProjectPreviewData = Pick<
  PortfolioProject,
  | "name"
  | "service"
  | "category"
  | "label"
  | "gradient_from"
  | "gradient_to"
  | "image_storage_path"
  | "image_alt"
  | "project_year"
  | "blurb"
  | "summary"
  | "project_url"
  | "scope"
  | "also_delivered"
  | "is_published"
  | "show_on_africonnect"
  | "show_on_lumina_cube"
  | "archived_at"
>;

interface ProjectPreviewDialogProps {
  project: ProjectPreviewData | null;
  /** Object URL for an unsaved image, if any. */
  imageUrl?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProjectPreviewDialog({ project, imageUrl, open, onOpenChange }: ProjectPreviewDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        {project && <PreviewBody project={project} imageUrl={imageUrl} />}
      </DialogContent>
    </Dialog>
  );
}

function PreviewBody({ project, imageUrl }: { project: ProjectPreviewData; imageUrl?: string | null }) {
  const sites = liveSites(project);
  const status = project.archived_at
    ? "Archived · not shown on any website"
    : !project.is_published
      ? "Draft · not shown on any website"
      : sites.length === 0
        ? "Published · no website selected"
        : `Shown on ${sites.map((site) => SITE_LABELS[site]).join(" and ")}`;

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3 pr-12">
        <DialogTitle className="text-sm font-medium">Preview</DialogTitle>
        <DialogDescription className="truncate text-xs">{status}</DialogDescription>
      </div>
      <div className="p-5 sm:p-6">
        <div className="relative overflow-hidden rounded-xl">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt={project.image_alt} className="aspect-[16/10] w-full object-cover" />
          ) : (
            <ProjectCover
              imageId={project.image_storage_path}
              imageAlt={project.image_alt}
              label={project.label}
              name={project.name}
              gradientFrom={project.gradient_from}
              gradientTo={project.gradient_to}
              size="hero"
              className="aspect-[16/10] w-full"
            />
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="rounded-full bg-accent px-2 py-0.5 font-medium text-forest">
            {SERVICE_LABELS[project.service]}
          </span>
          <span>{project.category}</span>
          <span aria-hidden>·</span>
          <span>{project.project_year}</span>
        </div>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-forest">{project.name || "Untitled project"}</h2>
        {project.blurb && <p className="mt-2 text-[15px] text-foreground/85">{project.blurb}</p>}
        {project.summary && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{project.summary}</p>}

        {project.scope.filter(Boolean).length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">Scope</p>
            <ul className="flex flex-wrap gap-1.5">
              {project.scope.filter(Boolean).map((item, index) => (
                <li key={index} className="rounded-md border bg-muted/50 px-2 py-1 text-xs">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {project.also_delivered.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium tracking-wider text-muted-foreground uppercase">Also delivered</p>
            <ul className="space-y-1 text-sm">
              {project.also_delivered.map((item, index) => (
                <li key={index}>
                  {item.cat} <span className="text-muted-foreground">· {SERVICE_LABELS[item.service]}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {project.project_url && (
          <a
            href={project.project_url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-forest underline-offset-4 hover:underline"
          >
            Visit site
            <ArrowUpRight className="size-4" />
          </a>
        )}
      </div>
    </>
  );
}
