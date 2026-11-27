import type { Metadata } from "next";
import { MemberEditor } from "@/components/team/member-editor";

export const metadata: Metadata = { title: "New team member" };

export default function NewMemberPage() {
  return <MemberEditor />;
}
