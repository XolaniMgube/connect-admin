import { Suspense } from "react";
import type { Metadata } from "next";
import { MemberEditor } from "@/components/team/member-editor";
import { FormSkeleton } from "@/components/shared/list-skeleton";

export const metadata: Metadata = { title: "Edit team member" };

export default function EditMemberPage({ params }: PageProps<"/team/[id]/edit">) {
  return (
    <Suspense fallback={<FormSkeleton />}>
      {params.then(({ id }) => (
        <MemberEditor id={id} />
      ))}
    </Suspense>
  );
}
