import { PageLoading } from "@/components/shell/page-states";

export default function FamilyInviteLoading() {
  return (
    <div>
      <span className="sr-only">Loading your invite</span>
      <PageLoading cards={1} />
    </div>
  );
}
