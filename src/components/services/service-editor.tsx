"use client";

import { RecordEditor } from "@/components/shared/record-editor";
import { serviceRepository } from "@/lib/repositories";
import { ServiceForm } from "./service-form";

export function ServiceEditor({ id }: { id?: string }) {
  return (
    <RecordEditor
      repository={serviceRepository}
      id={id}
      backHref="/services"
      backLabel="Back to services"
      notFoundTitle="Service not found"
      render={(service, all) => <ServiceForm service={service} all={all} />}
    />
  );
}
