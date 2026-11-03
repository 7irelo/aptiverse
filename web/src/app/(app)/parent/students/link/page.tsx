import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageShell } from "@/components/shell/page-shell";
import { PageLoading } from "@/components/shell/page-states";
import { ParentOnly } from "@/features/family/components/family-forbidden";
import { LinkCodeForm } from "@/features/family/components/link-code-form";
import { checkAreaAccess, ROLE_HOME } from "@/lib/auth";

export const metadata: Metadata = { title: "Enter a link code" };

const PATH = "/parent/students/link";

const header = {
  title: "Enter a link code",
  description:
    "Your child makes a code in their family settings and gives it to you. Each code works once, for 15 minutes.",
  width: "narrow" as const,
  eyebrow: (
    <Link
      href="/parent/students"
      className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline"
    >
      <ChevronLeft aria-hidden="true" className="size-4" />
      My students
    </Link>
  ),
};

export default function LinkCodePage() {
  return (
    <Suspense
      fallback={
        <div>
          <span className="sr-only">Loading</span>
          <PageLoading cards={1} />
        </div>
      }
    >
      <Guarded />
    </Suspense>
  );
}

async function Guarded() {
  const access = await checkAreaAccess(PATH);
  return (
    <PageShell {...header}>
      {access.allowed ? (
        <div className="rounded-lg border bg-card p-4">
          <LinkCodeForm />
        </div>
      ) : (
        <ParentOnly home={ROLE_HOME[access.user.role]} />
      )}
    </PageShell>
  );
}
