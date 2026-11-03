import { PageLoading } from "@/components/shell/page-states";

export default function ChildSummaryLoading() {
  return (
    <div>
      <span className="sr-only">Loading this student</span>
      <PageLoading cards={4} />
    </div>
  );
}
