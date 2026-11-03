import Link from "next/link";

import { PageState } from "@/components/shell/page-state";
import { Button } from "@/components/ui/button";

export default function ChildNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:py-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
        Student
      </h1>
      <PageState
        icon="not-found"
        title="This student is not linked to your account. They may have removed the link."
      >
        <Button asChild variant="outline" className="min-h-11 px-4">
          <Link href="/parent/students">See my students</Link>
        </Button>
      </PageState>
    </div>
  );
}
