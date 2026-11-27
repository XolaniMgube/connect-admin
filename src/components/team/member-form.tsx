"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EditorColumns, EditorHeader } from "@/components/shared/editor-shell";
import { Field, FormSection, SwitchRow } from "@/components/shared/form-parts";
import { ImageField, releaseReplacedImage, useImageDraft } from "@/components/shared/image-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { useNavigationGuard, useUnsavedChanges } from "@/components/layout/navigation-guard";
import { teamRepository } from "@/lib/repositories";
import { nextSortOrder } from "@/lib/utils/collection";
import { memberFormSchema, type MemberFormValues } from "@/lib/validation/team";
import { DEPARTMENTS, SOCIAL_LABELS, SOCIAL_PLATFORMS, type TeamMember } from "@/types/team";

function defaults(member: TeamMember | null, all: TeamMember[]): MemberFormValues {
  if (member) {
    return {
      full_name: member.full_name,
      job_title: member.job_title,
      department: member.department,
      short_bio: member.short_bio,
      bio: member.bio,
      photo_alt: member.photo_alt,
      links: { ...member.links },
      sort_order: member.sort_order,
      is_active: member.is_active,
      show_on_website: member.show_on_website,
    };
  }
  return {
    full_name: "",
    job_title: "",
    department: "",
    short_bio: "",
    bio: "",
    photo_alt: "",
    links: { linkedin: "", instagram: "", x: "", website: "" },
    sort_order: nextSortOrder(all),
    is_active: true,
    show_on_website: false,
  };
}

export function MemberForm({ member, all }: { member: TeamMember | null; all: TeamMember[] }) {
  const router = useRouter();
  const departmentListId = useId();
  const { confirmLeave, setDirty } = useNavigationGuard();
  const photo = useImageDraft(member?.photo_id ?? null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<MemberFormValues>({
    resolver: zodResolver(memberFormSchema),
    defaultValues: defaults(member, all),
  });
  const watched = useWatch({ control });

  useUnsavedChanges((isDirty || photo.dirty) && !isSubmitting && !saved);

  const departments = [...new Set([...DEPARTMENTS, ...all.map((m) => m.department)])].filter(Boolean);
  const archived = Boolean(member?.archived_at);

  const onSubmit = async (values: MemberFormValues) => {
    if (photo.draft.kind !== "none" && !values.photo_alt) {
      setError("photo_alt", { message: "Describe the photo for screen readers" }, { shouldFocus: true });
      return;
    }
    try {
      const photoId = await photo.persist();
      const input = {
        ...values,
        photo_id: photoId,
        // Once edited, a seeded sample profile is treated as real content.
        is_sample: false,
        archived_at: member?.archived_at ?? null,
      };
      if (member) await teamRepository.update(member.id, input);
      else await teamRepository.create(input);
      await releaseReplacedImage(member?.photo_id ?? null, photoId);
      toast.success(member ? "Changes saved" : "Team member added");
      setSaved(true);
      setDirty(false);
      router.push("/team");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the profile.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, () => toast.error("Check the highlighted fields"))} noValidate>
      <EditorHeader
        title={member ? member.full_name : "New team member"}
        badge={
          archived ? (
            <StatusBadge tone="archived">Archived</StatusBadge>
          ) : member?.is_sample ? (
            <StatusBadge tone="sample">Sample</StatusBadge>
          ) : undefined
        }
        onCancel={() => confirmLeave(() => router.push("/team"))}
        saving={isSubmitting}
        submitLabel={member ? "Save changes" : "Add member"}
      />

      <EditorColumns
        main={
          <>
            <FormSection title="Profile">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Full name" htmlFor="full_name" error={errors.full_name?.message} required className="sm:col-span-2">
                  <Input id="full_name" autoFocus={!member} aria-invalid={Boolean(errors.full_name)} {...register("full_name")} />
                </Field>
                <Field label="Job title" htmlFor="job_title" error={errors.job_title?.message} required>
                  <Input id="job_title" aria-invalid={Boolean(errors.job_title)} {...register("job_title")} />
                </Field>
                <Field label="Department" htmlFor="department" error={errors.department?.message} required>
                  <Input
                    id="department"
                    list={departmentListId}
                    autoComplete="off"
                    aria-invalid={Boolean(errors.department)}
                    {...register("department")}
                  />
                  <datalist id={departmentListId}>
                    {departments.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                </Field>
              </div>
              <Field
                label="Short bio"
                htmlFor="short_bio"
                error={errors.short_bio?.message}
                hint={`${watched.short_bio?.length ?? 0}/160 · Shown on team cards.`}
              >
                <Textarea id="short_bio" rows={2} aria-invalid={Boolean(errors.short_bio)} {...register("short_bio")} />
              </Field>
              <Field label="Full bio" htmlFor="bio" error={errors.bio?.message}>
                <Textarea id="bio" rows={5} aria-invalid={Boolean(errors.bio)} {...register("bio")} />
              </Field>
            </FormSection>

            <FormSection title="Links">
              <div className="grid gap-5 sm:grid-cols-2">
                {SOCIAL_PLATFORMS.map((platform) => (
                  <Field
                    key={platform}
                    label={SOCIAL_LABELS[platform]}
                    htmlFor={`link-${platform}`}
                    error={errors.links?.[platform]?.message}
                  >
                    <Input
                      id={`link-${platform}`}
                      type="url"
                      placeholder="https://"
                      aria-invalid={Boolean(errors.links?.[platform])}
                      {...register(`links.${platform}`)}
                    />
                  </Field>
                ))}
              </div>
            </FormSection>
          </>
        }
        aside={
          <>
            <FormSection title="Visibility">
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <SwitchRow
                    label="Active"
                    description="Inactive profiles are never shown."
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                )}
              />
              <Controller
                control={control}
                name="show_on_website"
                render={({ field }) => (
                  <SwitchRow
                    label="Show on website"
                    description={archived ? "Restore from the list first." : undefined}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={archived || !watched.is_active}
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

            <FormSection title="Photo">
              <div className="mx-auto max-w-[220px]">
                <ImageField label="Photo" aspect="square" draft={photo.draft} onSelect={photo.select} onClear={photo.clear} />
              </div>
              {photo.draft.kind !== "none" && (
                <Field label="Alt text" htmlFor="photo_alt" error={errors.photo_alt?.message} required>
                  <Input id="photo_alt" aria-invalid={Boolean(errors.photo_alt)} {...register("photo_alt")} />
                </Field>
              )}
            </FormSection>

            <p className="flex gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
              <ShieldAlert className="mt-px size-3.5 shrink-0" />
              Public profile only. Don’t add personal contact details, ID numbers or HR information.
            </p>
          </>
        }
      />
    </form>
  );
}
