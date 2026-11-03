import { PageLoading } from "@/components/shell/page-states";

export default function FamilySettingsLoading() {
  return (
    <div>
      <span className="sr-only">Loading your family settings</span>
      <PageLoading cards={2} />
    </div>
  );
}
