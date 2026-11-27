"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { EditorColumns, EditorHeader } from "@/components/shared/editor-shell";
import { cleanList, Field, FormSection, ListInput, SwitchRow } from "@/components/shared/form-parts";
import { ImageField, releaseReplacedImage, useImageDraft } from "@/components/shared/image-field";
import { StatusBadge } from "@/components/shared/status-badge";
import { useNavigationGuard, useUnsavedChanges } from "@/components/layout/navigation-guard";
import { serviceRepository } from "@/lib/repositories";
import { ICONS, priceSummary } from "@/lib/services";
import { nextSortOrder } from "@/lib/utils/collection";
import { createId } from "@/lib/utils/id";
import { slugify } from "@/lib/utils/slug";
import { parseAmount, serviceFormSchema, type ServiceFormValues } from "@/lib/validation/service";
import { PORTFOLIO_SERVICES, SERVICE_LABELS } from "@/types/portfolio";
import {
  PRICING_LABELS,
  PRICING_MODELS,
  SERVICE_ICONS,
  type PricingModel,
  type Service,
  type ServiceInput,
} from "@/types/service";

const amountToString = (value: number | null) => (value === null ? "" : String(value));

function defaults(service: Service | null, all: Service[]): ServiceFormValues {
  if (service) {
    return {
      name: service.name,
      slug: service.slug,
      category: service.category,
      icon: service.icon,
      short_description: service.short_description,
      description: service.description,
      features: service.features,
      image_alt: service.image_alt,
      pricing_model: service.pricing_model,
      price: amountToString(service.price),
      price_unit: service.price_unit,
      packages: service.packages.map((pkg) => ({ ...pkg, price: amountToString(pkg.price) })),
      sort_order: service.sort_order,
      is_active: service.is_active,
      show_on_website: service.show_on_website,
    };
  }
  return {
    name: "",
    slug: "",
    category: "websites",
    icon: "globe",
    short_description: "",
    description: "",
    features: [],
    image_alt: "",
    pricing_model: "quote_only",
    price: "",
    price_unit: "",
    packages: [],
    sort_order: nextSortOrder(all),
    is_active: true,
    show_on_website: false,
  };
}

export function ServiceForm({ service, all }: { service: Service | null; all: Service[] }) {
  const router = useRouter();
  const { confirmLeave, setDirty } = useNavigationGuard();
  const image = useImageDraft(service?.image_id ?? null);
  const [slugEdited, setSlugEdited] = useState(Boolean(service));
  const [saved, setSaved] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: defaults(service, all),
  });
  const packages = useFieldArray({ control, name: "packages", keyName: "fieldKey" });
  const watched = useWatch({ control });

  useUnsavedChanges((isDirty || image.dirty) && !isSubmitting && !saved);

  const archived = Boolean(service?.archived_at);
  const model = (watched.pricing_model ?? "quote_only") as PricingModel;

  const onSubmit = async (values: ServiceFormValues) => {
    const clash = all.find((s) => s.id !== service?.id && s.slug === values.slug);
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
      const input: ServiceInput = {
        ...values,
        features: cleanList(values.features),
        price: values.pricing_model === "quote_only" ? null : parseAmount(values.price),
        price_unit: values.pricing_model === "quote_only" ? "" : values.price_unit,
        packages: values.packages.map((pkg) => ({
          ...pkg,
          inclusions: cleanList(pkg.inclusions),
          price: parseAmount(pkg.price),
        })),
        currency: "ZAR",
        image_id: imageId,
        is_sample: false,
        archived_at: service?.archived_at ?? null,
      };
      if (service) await serviceRepository.update(service.id, input);
      else await serviceRepository.create(input);
      await releaseReplacedImage(service?.image_id ?? null, imageId);
      toast.success(service ? "Changes saved" : "Service created");
      setSaved(true);
      setDirty(false);
      router.push("/services");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the service.");
    }
  };

  const previewPrice = priceSummary({
    pricing_model: model,
    price: (() => {
      const amount = parseAmount(watched.price ?? "");
      return amount === null || Number.isNaN(amount) ? null : amount;
    })(),
    price_unit: watched.price_unit ?? "",
  });

  return (
    <form onSubmit={handleSubmit(onSubmit, () => toast.error("Check the highlighted fields"))} noValidate>
      <EditorHeader
        title={service ? service.name : "New service"}
        badge={
          archived ? (
            <StatusBadge tone="archived">Archived</StatusBadge>
          ) : service?.is_sample ? (
            <StatusBadge tone="sample">Sample</StatusBadge>
          ) : undefined
        }
        onCancel={() => confirmLeave(() => router.push("/services"))}
        saving={isSubmitting}
        submitLabel={service ? "Save changes" : "Create service"}
      />

      <EditorColumns
        main={
          <>
            <FormSection title="Details">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Service name" htmlFor="name" error={errors.name?.message} required className="sm:col-span-2">
                  <Input
                    id="name"
                    autoFocus={!service}
                    aria-invalid={Boolean(errors.name)}
                    {...register("name", {
                      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                        if (!slugEdited) setValue("slug", slugify(event.target.value), { shouldDirty: true });
                      },
                    })}
                  />
                </Field>
                <Field label="Slug" htmlFor="slug" error={errors.slug?.message} required>
                  <Input
                    id="slug"
                    className="font-mono text-[13px]"
                    aria-invalid={Boolean(errors.slug)}
                    {...register("slug", { onChange: () => setSlugEdited(true) })}
                  />
                </Field>
                <Field label="Category" htmlFor="category" required>
                  <Controller
                    control={control}
                    name="category"
                    render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger id="category" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PORTFOLIO_SERVICES.map((c) => (
                            <SelectItem key={c} value={c}>
                              {SERVICE_LABELS[c]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </Field>
              </div>
              <Field label="Icon">
                <Controller
                  control={control}
                  name="icon"
                  render={({ field }) => (
                    <ToggleGroup
                      type="single"
                      variant="outline"
                      spacing={1}
                      value={field.value}
                      onValueChange={(value) => value && field.onChange(value)}
                      aria-label="Icon"
                      className="flex-wrap"
                    >
                      {SERVICE_ICONS.map((key) => {
                        const Icon = ICONS[key].icon;
                        return (
                          <ToggleGroupItem
                            key={key}
                            value={key}
                            aria-label={ICONS[key].label}
                            className="size-10 bg-card data-[state=on]:border-forest data-[state=on]:bg-accent data-[state=on]:text-forest"
                          >
                            <Icon />
                          </ToggleGroupItem>
                        );
                      })}
                    </ToggleGroup>
                  )}
                />
              </Field>
              <Field
                label="Short description"
                htmlFor="short_description"
                error={errors.short_description?.message}
                hint={`${watched.short_description?.length ?? 0}/160`}
                required
              >
                <Textarea
                  id="short_description"
                  rows={2}
                  aria-invalid={Boolean(errors.short_description)}
                  {...register("short_description")}
                />
              </Field>
              <Field label="Full description" htmlFor="description" error={errors.description?.message}>
                <Textarea id="description" rows={5} aria-invalid={Boolean(errors.description)} {...register("description")} />
              </Field>
              <Field label="Features">
                <Controller
                  control={control}
                  name="features"
                  render={({ field }) => (
                    <ListInput
                      label="Feature"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="e.g. Responsive design"
                      addLabel="Add feature"
                    />
                  )}
                />
              </Field>
            </FormSection>

            <FormSection title="Pricing" actions={<span className="text-sm font-medium text-forest">{previewPrice}</span>}>
              <Field label="Pricing type">
                <Controller
                  control={control}
                  name="pricing_model"
                  render={({ field }) => (
                    <ToggleGroup
                      type="single"
                      variant="outline"
                      spacing={0}
                      value={field.value}
                      onValueChange={(value) => value && field.onChange(value)}
                      aria-label="Pricing type"
                      className="w-full bg-card sm:w-fit"
                    >
                      {PRICING_MODELS.map((m) => (
                        <ToggleGroupItem
                          key={m}
                          value={m}
                          className="h-9 flex-1 px-3.5 data-[state=on]:bg-accent data-[state=on]:text-forest sm:flex-none"
                        >
                          {PRICING_LABELS[m]}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                  )}
                />
              </Field>
              {model !== "quote_only" && (
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Price" htmlFor="price" error={errors.price?.message} required>
                    <div className="relative">
                      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                        R
                      </span>
                      <Input
                        id="price"
                        inputMode="decimal"
                        className="tabular pl-7"
                        aria-invalid={Boolean(errors.price)}
                        {...register("price")}
                      />
                    </div>
                  </Field>
                  <Field label="Unit" htmlFor="price_unit" error={errors.price_unit?.message} hint="Optional, e.g. per month">
                    <Input id="price_unit" {...register("price_unit")} />
                  </Field>
                </div>
              )}
              <p className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-px size-3.5 shrink-0" />
                Prices are in ZAR and shown publicly when the service is on the website.
              </p>
            </FormSection>

            <FormSection
              title="Packages"
              description="Optional tiers, e.g. Starter and Business."
              actions={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    packages.append({ id: createId("pkg"), title: "", description: "", inclusions: [], price: "" })
                  }
                >
                  <Plus />
                  Add
                </Button>
              }
            >
              {packages.fields.length === 0 ? (
                <p className="text-sm text-muted-foreground">No packages.</p>
              ) : (
                <ul className="space-y-3">
                  {packages.fields.map((pkg, index) => {
                    const pkgErrors = errors.packages?.[index];
                    return (
                      <li key={pkg.fieldKey} className="relative rounded-xl border bg-muted/30 p-4 pr-12">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="absolute top-3 right-3 text-muted-foreground"
                          onClick={() => packages.remove(index)}
                          aria-label={`Remove package ${index + 1}`}
                        >
                          <X />
                        </Button>
                        <div className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
                            <Field label="Name" htmlFor={`pkg-title-${index}`} error={pkgErrors?.title?.message} required>
                              <Input
                                id={`pkg-title-${index}`}
                                aria-invalid={Boolean(pkgErrors?.title)}
                                {...register(`packages.${index}.title`)}
                              />
                            </Field>
                            <Field
                              label="Price"
                              htmlFor={`pkg-price-${index}`}
                              error={pkgErrors?.price?.message}
                              hint="Empty = on quote"
                            >
                              <div className="relative">
                                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                                  R
                                </span>
                                <Input
                                  id={`pkg-price-${index}`}
                                  inputMode="decimal"
                                  className="tabular pl-7"
                                  aria-invalid={Boolean(pkgErrors?.price)}
                                  {...register(`packages.${index}.price`)}
                                />
                              </div>
                            </Field>
                          </div>
                          <Field label="Description" htmlFor={`pkg-desc-${index}`} error={pkgErrors?.description?.message}>
                            <Input id={`pkg-desc-${index}`} {...register(`packages.${index}.description`)} />
                          </Field>
                          <Field label="Includes">
                            <Controller
                              control={control}
                              name={`packages.${index}.inclusions`}
                              render={({ field }) => (
                                <ListInput
                                  label="Inclusion"
                                  value={field.value}
                                  onChange={field.onChange}
                                  placeholder="e.g. Up to five pages"
                                  addLabel="Add inclusion"
                                />
                              )}
                            />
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
            <FormSection title="Visibility">
              <Controller
                control={control}
                name="is_active"
                render={({ field }) => (
                  <SwitchRow
                    label="Active"
                    description="Inactive services are never shown."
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

            <FormSection title="Image">
              <ImageField label="Image" draft={image.draft} onSelect={image.select} onClear={image.clear} />
              {image.draft.kind !== "none" && (
                <Field label="Alt text" htmlFor="image_alt" error={errors.image_alt?.message} required>
                  <Input id="image_alt" aria-invalid={Boolean(errors.image_alt)} {...register("image_alt")} />
                </Field>
              )}
            </FormSection>
          </>
        }
      />
    </form>
  );
}
