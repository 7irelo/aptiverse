import { PageLoading } from "@/components/shell/page-states";

export default function LinkCodeLoading() {
  return (
    <div>
      <span className="sr-only">Loading</span>
      <PageLoading cards={1} />
    </div>
  );
}
