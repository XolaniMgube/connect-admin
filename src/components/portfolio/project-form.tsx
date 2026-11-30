"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, Info, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { EditorColumns, EditorHeader } from "@/components/shared/editor-shell";
import { cleanList, Field, FormSection, ListInput, SwitchRow } from "@/components/shared/form-parts";
import { ImageField, releaseReplacedImage, useImageDraft } from "@/components/shared/image-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { useNavigationGuard, useUnsavedChanges } from "@/components/layout/navigation-guard";
import { portfolioRepository } from "@/lib/repositories";
import { nextSortOrder } from "@/lib/utils/collection";
import { slugify } from "@/lib/utils/slug";
import { projectFormSchema, type ProjectFormValues } from "@/lib/validation/portfolio";
import {
  PORTFOLIO_SERVICES,
  SERVICE_LABELS,
  type PortfolioProject,
  type PortfolioProjectInput,
} from "@/types/portfolio";
import { GradientFallback } from "./project-cover";
import { ProjectPreviewDialog } from "./project-preview";

function defaults(project: PortfolioProject | null, all: PortfolioProject[]): ProjectFormValues {
  if (project) {
    return {
      name: project.name,
      slug: project.slug,
      service: project.service,
      category: project.category,
      label: project.label,
      project_year: project.project_year,
      blurb: project.blurb,
      summary: project.summary,
      project_url: project.project_url ?? "",
      scope: project.scope,
      also_delivered: project.also_delivered,
      gradient_from: project.gradient_from,
      gradient_to: project.gradient_to,
      image_path: project.image_path ?? "",
      image_alt: project.image_alt,
      sort_order: project.sort_order,
      is_published: project.is_published,
      show_on_africonnect: project.show_on_africonnect,
      show_on_lumina_cube: project.show_on_lumina_cube,
      featured: project.featured,
    };
  }
  return {
    name: "",
    slug: "",
    service: "websites",
    category: "",
    label: "",
    project_year: new Date().getFullYear(),
    blurb: "",
    summary: "",
    project_url: "",
    scope: [],
    also_delivered: [],
    gradient_from: "#1F4A35",
    gradient_to: "#0F2D20",
    image_path: "",
    image_alt: "",
    sort_order: nextSortOrder(all),
    is_published: false,
    show_on_africonnect: false,
    show_on_lumina_cube: false,
    featured: false,
  };
}

interface ProjectFormProps {
  project: PortfolioProject | null;
  all: PortfolioProject[];
}

export function ProjectForm({ project, all }: ProjectFormProps) {
  const router = useRouter();
  const { confirmLeave, setDirty } = useNavigationGuard();
  const image = useImageDraft(project?.image_storage_path ?? null, "portfolio");
  const [slugEdited, setSlugEdited] = useState(Boolean(project));
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: defaults(project, all),
  });
  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    getValues,
    formState: { errors, isDirty, isSubmitting },
  } = form;
  const alsoDelivered = useFieldArray({ control, name: "also_delivered" });
  const watched = useWatch({ control });

  useUnsavedChanges((isDirty || image.dirty) && !isSubmitting && !saved);

  const leave = () => confirmLeave(() => router.push("/portfolio"));

  const onSubmit = async (values: ProjectFormValues) => {
    const others = all.filter((p) => p.id !== project?.id);
    const clash = others.find((p) => p.slug === values.slug);
    if (clash) {
      setError("slug", { message: `Already used by “${clash.name}”` }, { shouldFocus: true });
      return;
    }
    if (image.draft.kind !== "none" && !values.image_alt) {
      setError("image_alt", { message: "Describe the image for screen readers" }, { shouldFocus: true });
      return;
    }

    try {
      const imageId = await image.persist();
      const input: PortfolioProjectInput = {
        ...values,
        label: values.label || values.name.toUpperCase().slice(0, 24),
        project_url: values.project_url || null,
        image_path: values.image_path || null,
        scope: cleanList(values.scope),
        image_storage_path: imageId,
        archived_at: project?.archived_at ?? null,
      };
      if (project) await portfolioRepository.update(project.id, input);
      else await portfolioRepository.create(input);
      await releaseReplacedImage(project?.image_storage_path ?? null, imageId);

      toast.success(project ? "Changes saved" : "Project created");
      setSaved(true);
      setDirty(false);
      router.push("/portfolio");
    } catch (error) {
      await image.rollback();
      toast.error(error instanceof Error ? error.message : "Could not save the project.");
    }
  };

  const onInvalid = () => toast.error("Check the highlighted fields");

  const published = watched.is_published ?? false;
  const noSite = published && !watched.show_on_africonnect && !watched.show_on_lumina_cube;
  const archived = Boolean(project?.archived_at);

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate>
      <EditorHeader
        title={project ? project.name : "New project"}
        badge={
          archived ? (
            <StatusBadge tone="archived">Archived</StatusBadge>
          ) : project ? (
            published ? (
              <StatusBadge tone="live">Published</StatusBadge>
            ) : (
              <StatusBadge tone="draft">Draft</StatusBadge>
            )
          ) : undefined
        }
        onCancel={leave}
        saving={isSubmitting}
        submitLabel={project ? "Save changes" : "Create project"}
        extra={
          <Button type="button" variant="outline" onClick={() => setPreviewOpen(true)}>
            <Eye />
            Preview
          </Button>
        }
      />

      <EditorColumns
        main={
          <>
            <FormSection title="Details">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Project name" htmlFor="name" error={errors.name?.message} required className="sm:col-span-2">
                  <Input
                    id="name"
                    autoFocus={!project}
                    aria-invalid={Boolean(errors.name)}
                    {...register("name", {
                      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                        if (!slugEdited) setValue("slug", slugify(event.target.value), { shouldDirty: true });
                      },
                    })}
                  />
                </Field>
                <Field label="Slug" htmlFor="slug" error={errors.slug?.message} hint="Used in the project URL." required>
                  <Input
                    id="slug"
                    aria-invalid={Boolean(errors.slug)}
                    className="font-mono text-[13px]"
                    {...register("slug", { onChange: () => setSlugEdited(true) })}
                  />
                </Field>
                <Field label="Year" htmlFor="project_year" error={errors.project_year?.message} required>
                  <Input
                    id="project_year"
                    type="number"
                    inputMode="numeric"
                    aria-invalid={Boolean(errors.project_year)}
                    {...register("project_year", { valueAsNumber: true })}
                  />
                </Field>
                <Field label="Service" htmlFor="service" required>
                  <Controller
                    control={control}
                    name="service"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="service" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PORTFOLIO_SERVICES.map((service) => (
                            <SelectItem key={service} value={service}>
                              {SERVICE_LABELS[service]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
                <Field label="Category" htmlFor="category" error={errors.category?.message} hint="e.g. Business Website" required>
                  <Input id="category" aria-invalid={Boolean(errors.category)} {...register("category")} />
                </Field>
              </div>
            </FormSection>

            <FormSection title="Content">
              <Field
                label="Blurb"
                htmlFor="blurb"
                error={errors.blurb?.message}
                hint={`${watched.blurb?.length ?? 0}/160 · Shown on project cards.`}
                required
              >
                <Textarea id="blurb" rows={2} aria-invalid={Boolean(errors.blurb)} {...register("blurb")} />
              </Field>
              <Field label="Summary" htmlFor="summary" error={errors.summary?.message} hint="Shown on the project detail view.">
                <Textarea id="summary" rows={4} aria-invalid={Boolean(errors.summary)} {...register("summary")} />
              </Field>
              <Field label="Project URL" htmlFor="project_url" error={errors.project_url?.message}>
                <Input
                  id="project_url"
                  type="url"
                  placeholder="https://"
                  aria-invalid={Boolean(errors.project_url)}
                  {...register("project_url")}
                />
              </Field>
              <Field label="Scope">
                <Controller
                  control={control}
                  name="scope"
                  render={({ field }) => (
                    <ListInput
                      label="Scope item"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="e.g. Logo design"
                      addLabel="Add scope item"
                    />
                  )}
                />
              </Field>
            </FormSection>

            <FormSection
              title="Also delivered"
              description="Related work delivered for the same client."
              actions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => alsoDelivered.append({ service: "brand", cat: "", image: "", imageAlt: "" })}
                >
                  <Plus />
                  Add
                </Button>
              }
            >
              {alsoDelivered.fields.length === 0 ? (
                <p className="text-sm text-muted-foreground">None added.</p>
              ) : (
                <ul className="space-y-3">
                  {alsoDelivered.fields.map((item, index) => {
                    const itemErrors = errors.also_delivered?.[index];
                    return (
                      <li key={item.id} className="relative rounded-xl border bg-muted/30 p-4 pr-12">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="absolute top-3 right-3 text-muted-foreground"
                          onClick={() => alsoDelivered.remove(index)}
                          aria-label={`Remove item ${index + 1}`}
                        >
                          <X />
                        </Button>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <Field label="Service" htmlFor={`ad-service-${index}`}>
                            <Controller
                              control={control}
                              name={`also_delivered.${index}.service`}
                              render={({ field }) => (
                                <Select value={field.value} onValueChange={field.onChange}>
                                  <SelectTrigger id={`ad-service-${index}`} className="w-full">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {PORTFOLIO_SERVICES.map((service) => (
                                      <SelectItem key={service} value={service}>
                                        {SERVICE_LABELS[service]}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </Field>
                          <Field label="Category" htmlFor={`ad-cat-${index}`} error={itemErrors?.cat?.message}>
                            <Input
                              id={`ad-cat-${index}`}
                              placeholder="e.g. Logo Design"
                              aria-invalid={Boolean(itemErrors?.cat)}
                              {...register(`also_delivered.${index}.cat`)}
                            />
                          </Field>
                          <Field label="Image path" htmlFor={`ad-image-${index}`}>
                            <Input
                              id={`ad-image-${index}`}
                              placeholder="/portfolio/…"
                              className="font-mono text-[13px]"
                              {...register(`also_delivered.${index}.image`)}
                            />
                          </Field>
                          <Field label="Image alt text" htmlFor={`ad-alt-${index}`}>
                            <Input id={`ad-alt-${index}`} {...register(`also_delivered.${index}.imageAlt`)} />
                          </Field>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Publishing">
              <Controller
                control={control}
                name="is_published"
                render={({ field }) => (
                  <SwitchRow
                    label="Published"
                    description={archived ? "Restore from the list to publish." : "Off keeps it as a draft."}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={archived}
                  />
                )}
              />
              <Separator />
              <div className="space-y-4">
                <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Show on</p>
                <Controller
                  control={control}
                  name="show_on_africonnect"
                  render={({ field }) => (
                    <SwitchRow label="AfriConnect website" checked={field.value} onCheckedChange={field.onChange} />
                  )}
                />
                <Controller
                  control={control}
                  name="show_on_lumina_cube"
                  render={({ field }) => (
                    <SwitchRow label="Lumina Cube website" checked={field.value} onCheckedChange={field.onChange} />
                  )}
                />
                {noSite && (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Published, but not assigned to a website.
                  </p>
                )}
                <p className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                  <Info className="mt-px size-3.5 shrink-0" />
                  These switches control where a published project is displayed. They don’t make the record private.
                </p>
              </div>
              <Separator />
              <Controller
                control={control}
                name="featured"
                render={({ field }) => (
                  <SwitchRow
                    label="Featured"
                    description="Local only until the database supports it."
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <Field label="Display order" htmlFor="sort_order" error={errors.sort_order?.message} hint="Lower numbers appear first.">
                <Input
                  id="sort_order"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  className="w-28"
                  aria-invalid={Boolean(errors.sort_order)}
                  {...register("sort_order", { valueAsNumber: true })}
                />
              </Field>
            </FormSection>

            <FormSection title="Cover">
              <ImageField
                label="Cover image"
                draft={image.draft}
                onSelect={image.select}
                onClear={image.clear}
                fallback={
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `linear-gradient(135deg, ${watched.gradient_from}, ${watched.gradient_to})`,
                    }}
                  >
                    <GradientFallback
                      label={watched.label || watched.name || "Label"}
                      size="card"
                      gradientFrom={watched.gradient_from ?? ""}
                      gradientTo={watched.gradient_to ?? ""}
                    />
                  </div>
                }
              />
              {image.draft.kind !== "none" && (
                <Field label="Alt text" htmlFor="image_alt" error={errors.image_alt?.message} required>
                  <Input id="image_alt" aria-invalid={Boolean(errors.image_alt)} {...register("image_alt")} />
                </Field>
              )}
              <Field label="Cover label" htmlFor="label" error={errors.label?.message} hint="Shown on the gradient when there’s no image.">
                <Input id="label" placeholder={(watched.name ?? "").toUpperCase().slice(0, 24)} {...register("label")} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <ColorField label="Gradient start" name="gradient_from" form={form} error={errors.gradient_from?.message} />
                <ColorField label="Gradient end" name="gradient_to" form={form} error={errors.gradient_to?.message} />
              </div>
              <Field
                label="Website image path"
                htmlFor="image_path"
                hint="Existing image on the live site. Not loaded here."
              >
                <Input id="image_path" placeholder="/portfolio/…" className="font-mono text-[13px]" {...register("image_path")} />
              </Field>
            </FormSection>
          </>
        }
      />

      <ProjectPreviewDialog
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        imageUrl={image.draft.kind === "new" ? image.draft.url : null}
        project={
          previewOpen
            ? {
                ...getValues(),
                label: getValues("label") || getValues("name").toUpperCase(),
                project_url: getValues("project_url") || null,
                image_storage_path: image.draft.kind === "stored" ? image.draft.id : null,
                archived_at: project?.archived_at ?? null,
              }
            : null
        }
      />
    </form>
  );
}

function ColorField({
  label,
  name,
  form,
  error,
}: {
  label: string;
  name: "gradient_from" | "gradient_to";
  form: UseFormReturn<ProjectFormValues>;
  error?: string;
}) {
  const value = useWatch({ control: form.control, name });
  const valid = /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <Field label={label} htmlFor={name} error={error}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={valid ? value : "#000000"}
          onChange={(event) => form.setValue(name, event.target.value.toUpperCase(), { shouldDirty: true, shouldValidate: true })}
          className="size-9 shrink-0 cursor-pointer rounded-lg border bg-card p-1"
        />
        <Input id={name} className="font-mono text-[13px] uppercase" aria-invalid={Boolean(error)} {...form.register(name)} />
      </div>
    </Field>
  );
}
