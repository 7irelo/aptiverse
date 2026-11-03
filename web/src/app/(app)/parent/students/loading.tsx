import { PageLoading } from "@/components/shell/page-states";

export default function ParentStudentsLoading() {
  return (
    <div>
      <span className="sr-only">Loading your students</span>
      <PageLoading cards={2} />
    </div>
  );
}
