"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArchiveRestore,
  Copy,
  Eye,
  EyeOff,
  MoreHorizontal,
  Pencil,
  Send,
  Star,
  StarOff,
  Trash2,
} from "lucide-react";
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
import { portfolioRepository } from "@/lib/repositories";
import { deleteProject, duplicateProject } from "@/lib/portfolio";
import type { PortfolioProject } from "@/types/portfolio";
import { ProjectPreviewDialog } from "./project-preview";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export async function setProjectPublished(project: PortfolioProject, published: boolean) {
  try {
    await portfolioRepository.update(project.id, { is_published: published });
    if (!published) {
      toast.success(`Unpublished “${project.name}”`);
    } else if (!project.show_on_africonnect && !project.show_on_lumina_cube) {
      toast.success(`Published “${project.name}”`, {
        description: "Not assigned to a website yet. Choose one in the project settings.",
      });
    } else {
      toast.success(`Published “${project.name}”`);
    }
  } catch (error) {
    toast.error(errorMessage(error));
  }
}

export function ProjectActions({ project, all }: { project: PortfolioProject; all: PortfolioProject[] }) {
  const router = useRouter();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const archived = Boolean(project.archived_at);

  const archive = async () => {
    try {
      const wasPublished = project.is_published;
      await portfolioRepository.update(project.id, {
        archived_at: new Date().toISOString(),
        is_published: false,
      });
      toast.success(`Archived “${project.name}”`, {
        description: wasPublished ? "It has also been unpublished." : undefined,
        action: {
          label: "Undo",
          onClick: () =>
            void portfolioRepository.update(project.id, { archived_at: null, is_published: wasPublished }),
        },
      });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const restore = async () => {
    try {
      await portfolioRepository.restore(project.id);
      toast.success(`Restored “${project.name}” as a draft`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const duplicate = async () => {
    try {
      const copy = await duplicateProject(project, all);
      toast.success("Duplicated as a draft", {
        action: { label: "Edit", onClick: () => router.push(`/portfolio/${copy.id}/edit`) },
      });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const toggleFeatured = async () => {
    try {
      await portfolioRepository.update(project.id, { featured: !project.featured });
      toast.success(project.featured ? "Removed from featured" : "Marked as featured");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${project.name}`} className="text-muted-foreground">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onSelect={() => router.push(`/portfolio/${project.id}/edit`)}>
            <Pencil />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setPreviewOpen(true)}>
            <Eye />
            Preview
          </DropdownMenuItem>
          {!archived && (
            <DropdownMenuItem onSelect={() => void setProjectPublished(project, !project.is_published)}>
              {project.is_published ? <EyeOff /> : <Send />}
              {project.is_published ? "Unpublish" : "Publish"}
            </DropdownMenuItem>
          )}
          {!archived && (
            <DropdownMenuItem onSelect={() => void toggleFeatured()}>
              {project.featured ? <StarOff /> : <Star />}
              {project.featured ? "Remove featured" : "Mark as featured"}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => void duplicate()}>
            <Copy />
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {archived ? (
            <DropdownMenuItem onSelect={() => void restore()}>
              <ArchiveRestore />
              Restore
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => void archive()}>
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

      <ProjectPreviewDialog project={project} open={previewOpen} onOpenChange={setPreviewOpen} />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete project permanently?"
        description={
          <>
            <strong className="font-medium text-foreground">{project.name}</strong> and its uploaded image will
            be removed. This can’t be undone. Archive it instead to keep a copy.
          </>
        }
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          try {
            await deleteProject(project);
            toast.success(`Deleted “${project.name}”`);
          } catch (error) {
            toast.error(errorMessage(error));
          }
        }}
      />
    </>
  );
}
