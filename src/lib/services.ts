import {
  Briefcase,
  Globe,
  LayoutTemplate,
  Megaphone,
  Palette,
  PenTool,
  Printer,
  ShoppingCart,
  type LucideIcon,
} from "lucide-react";
import { serviceRepository } from "@/lib/repositories";
import { imageStore } from "@/lib/storage/image-store";
import { formatZar } from "@/lib/utils/format";
import type { Service, ServiceIcon } from "@/types/service";

export const ICONS: Record<ServiceIcon, { icon: LucideIcon; label: string }> = {
  globe: { icon: Globe, label: "Globe" },
  palette: { icon: Palette, label: "Palette" },
  printer: { icon: Printer, label: "Printer" },
  briefcase: { icon: Briefcase, label: "Briefcase" },
  "shopping-cart": { icon: ShoppingCart, label: "Cart" },
  megaphone: { icon: Megaphone, label: "Megaphone" },
  layout: { icon: LayoutTemplate, label: "Layout" },
  "pen-tool": { icon: PenTool, label: "Pen" },
};

/** Human-readable price, e.g. "From R1 500 per month" or "On quote". */
export function priceSummary(service: Pick<Service, "pricing_model" | "price" | "price_unit">): string {
  if (service.pricing_model === "quote_only" || service.price === null) return "On quote";
  const amount = formatZar(service.price);
  const unit = service.price_unit ? ` ${service.price_unit}` : "";
  return service.pricing_model === "starting_from" ? `From ${amount}${unit}` : `${amount}${unit}`;
}

export async function deleteService(service: Service): Promise<void> {
  await serviceRepository.remove(service.id);
  if (service.image_storage_path) await imageStore.remove(service.image_storage_path).catch(() => undefined);
}

export async function archiveService(service: Service): Promise<void> {
  await serviceRepository.update(service.id, {
    archived_at: new Date().toISOString(),
    show_on_website: false,
  });
}
