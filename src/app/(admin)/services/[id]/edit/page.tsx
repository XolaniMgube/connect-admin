import { Suspense } from "react";
import type { Metadata } from "next";
import { ServiceEditor } from "@/components/services/service-editor";
import { FormSkeleton } from "@/components/shared/list-skeleton";

export const metadata: Metadata = { title: "Edit service" };

export default function EditServicePage({ params }: PageProps<"/services/[id]/edit">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      {params.then(({ id }) => (
        <ServiceEditor id={id} />
      ))}
    </Suspense>
  );
}
