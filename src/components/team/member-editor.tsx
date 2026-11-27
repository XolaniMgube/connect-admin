"use client";

import { RecordEditor } from "@/components/shared/record-editor";
import { teamRepository } from "@/lib/repositories";
import { MemberForm } from "./member-form";

export function MemberEditor({ id }: { id?: string }) {
  return (
    <RecordEditor
      repository={teamRepository}
      id={id}
      backHref="/team"
      backLabel="Back to team"
      notFoundTitle="Profile not found"
      render={(member, all) => <MemberForm member={member} all={all} />}
    />
  );
}
