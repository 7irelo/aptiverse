import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageShell } from "@/components/shell/page-shell";
import { PageLoading } from "@/components/shell/page-states";
import { humanize } from "@/features/academics/lib/stage";
import { ChildSummaryBlocks } from "@/features/family/components/child-summary";
import { ConsentPanel } from "@/features/family/components/consent-panel";
import { ParentOnly } from "@/features/family/components/family-forbidden";
import { UnlinkChildButton } from "@/features/family/components/parent-actions";
import { firstName, relationshipLabel } from "@/features/family/lib/family";
import { getChildDetail } from "@/features/family/server/loaders";
import { checkAreaAccess, ROLE_HOME } from "@/lib/auth";
import { formatDate } from "@/lib/format/date";

export const metadata: Metadata = { title: "Student" };

const back = (
  <Link
    href="/parent/students"
    className="inline-flex min-h-11 items-center gap-1 underline-offset-4 hover:underline"
  >
    <ChevronLeft aria-hidden="true" className="size-4" />
    My students
  </Link>
);

export default function ChildPage({
  params,
}: PageProps<"/parent/students/[studentId]">) {
  return (
    <Suspense
      fallback={
        <div>
          <span className="sr-only">Loading this student</span>
          <PageLoading cards={4} />
        </div>
      }
    >
      <ChildDetail params={params} />
    </Suspense>
  );
}

async function ChildDetail({
  params,
}: {
  params: PageProps<"/parent/students/[studentId]">["params"];
}) {
  const { studentId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(studentId)) notFound();
  const path = `/parent/students/${studentId}`;
  const access = await checkAreaAccess(path);
  if (!access.allowed) {
    return (
      <PageShell title="Student" eyebrow={back}>
        <ParentOnly home={ROLE_HOME[access.user.role]} />
      </PageShell>
    );
  }

  const result = await getChildDetail(studentId);
  // family.child_not_found is a 404 for unlinked and unknown ids alike.
  if (!result.ok && result.reason === "not-found") notFound();
  if (!result.ok) {
    return (
      <PageShell title="Student" eyebrow={back}>
        <ParentOnly home={ROLE_HOME[access.user.role]} />
      </PageShell>
    );
  }

  const { child, summary } = result.data;
  const name = firstName(summary.displayName);
  const details = [
    summary.stage ? humanize(summary.stage) : null,
    summary.level ? humanize(summary.level) : null,
    child
      ? `You are their ${relationshipLabel(child.relationship).toLowerCase()}, linked ${formatDate(child.linkedAt)}`
      : null,
  ].filter(Boolean);

  return (
    <PageShell
      title={summary.displayName}
      description={details.join(". ")}
      eyebrow={back}
    >
      <p className="text-base text-muted-foreground">
        {name} chooses what you can see, and can change it at any time.
      </p>

      <ChildSummaryBlocks summary={summary} name={name} />

      {child ? (
        <ConsentPanel
          studentId={studentId}
          name={name}
          consent={child.consent}
        />
      ) : null}

      <section
        aria-labelledby="link-heading"
        className="flex flex-col gap-3 rounded-lg border bg-card p-4"
      >
        <h2 id="link-heading" className="text-lg font-semibold">
          Your link
        </h2>
        <p className="text-base">
          Unlinking stops you seeing anything {name} shares. {name} can also
          remove the link from their side.
        </p>
        <div>
          <UnlinkChildButton
            studentId={studentId}
            name={name}
            consentGivenByYou={
              child?.consent.status === "granted" && child.consent.grantedByYou
            }
          />
        </div>
      </section>
    </PageShell>
  );
}
