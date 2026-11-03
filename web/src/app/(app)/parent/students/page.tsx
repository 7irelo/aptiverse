import { ChevronRight, KeyRound, Mail, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/common/empty-state";
import { PageShell } from "@/components/shell/page-shell";
import { PageLoading } from "@/components/shell/page-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ParentOnly } from "@/features/family/components/family-forbidden";
import { CancelInviteButton } from "@/features/family/components/parent-actions";
import type { ChildView as Child } from "@/lib/api/generated/model";
import { relationshipLabel } from "@/features/family/lib/family";
import { getChildrenAndInvites } from "@/features/family/server/loaders";
import { checkAreaAccess, ROLE_HOME } from "@/lib/auth";
import { formatDate } from "@/lib/format/date";

export const metadata: Metadata = { title: "My students" };

const PATH = "/parent/students";

const header = {
  title: "My students",
  description:
    "See how your children are doing, with what they choose to share.",
};

export default function ParentStudentsPage() {
  return (
    <Suspense
      fallback={
        <div>
          <span className="sr-only">Loading your students</span>
          <PageLoading cards={2} />
        </div>
      }
    >
      <ParentStudents />
    </Suspense>
  );
}

function LinkActions() {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button asChild className="min-h-11 px-4">
        <Link href={`${PATH}/link`}>
          <KeyRound aria-hidden="true" />
          Enter a code
        </Link>
      </Button>
      <Button asChild variant="outline" className="min-h-11 px-4">
        <Link href={`${PATH}/invite`}>
          <Mail aria-hidden="true" />
          Invite by email
        </Link>
      </Button>
    </div>
  );
}

async function ParentStudents() {
  const access = await checkAreaAccess(PATH);
  const result = access.allowed ? await getChildrenAndInvites(PATH) : null;

  if (!result || !result.ok) {
    return (
      <PageShell {...header}>
        <ParentOnly home={ROLE_HOME[access.user.role]} />
      </PageShell>
    );
  }

  const { children, childLimit, invites } = result.data;
  const full = children.length >= childLimit;

  return (
    <PageShell
      {...header}
      actions={children.length > 0 && !full ? <LinkActions /> : null}
    >
      {children.length === 0 ? (
        <EmptyState
          icon={UsersRound}
          headingLevel={2}
          className="bg-card py-12"
          title="No students linked yet"
          description="Ask your child for the link code in their Aptiverse family settings, or send them an invite by email. They always choose what you can see."
          action={<LinkActions />}
        />
      ) : (
        <section
          aria-labelledby="children-heading"
          className="flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="children-heading" className="text-lg font-semibold">
              Linked students
            </h2>
            <p className="text-sm text-muted-foreground">
              {children.length} of {childLimit} on your plan
            </p>
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {children.map((child) => (
              <ChildCard key={child.studentId} child={child} />
            ))}
          </ul>
          {full ? (
            <p className="rounded-lg border bg-card p-4 text-sm">
              Your plan covers {childLimit}{" "}
              {childLimit === 1 ? "student" : "students"}.{" "}
              <Link
                href="/parent/billing"
                className="font-medium underline underline-offset-4"
              >
                Change your plan
              </Link>{" "}
              to link more.
            </p>
          ) : null}
        </section>
      )}

      {invites.length > 0 ? (
        <section
          aria-labelledby="invites-heading"
          className="flex flex-col gap-3"
        >
          <h2 id="invites-heading" className="text-lg font-semibold">
            Waiting for a reply
          </h2>
          <ul className="flex flex-col divide-y rounded-lg border bg-card">
            {invites.map((invite) => (
              <li
                key={invite.id}
                className="flex flex-wrap items-center justify-between gap-2 p-4"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="break-all">{invite.inviteeEmailMasked}</span>
                  <span className="text-sm text-muted-foreground">
                    {relationshipLabel(invite.relationship)}. Expires{" "}
                    {formatDate(invite.expiresAt)}
                  </span>
                </span>
                <CancelInviteButton
                  inviteId={invite.id}
                  email={invite.inviteeEmailMasked}
                />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </PageShell>
  );
}

function consentBadge(child: Child): string | null {
  switch (child.consent.status) {
    case "required":
      return "Consent needed";
    case "withdrawn":
      return "Consent withdrawn";
    default:
      return null;
  }
}

function ChildCard({ child }: { child: Child }) {
  const badge = consentBadge(child);
  const shared = [
    child.sharing.academics,
    child.sharing.practice,
    child.sharing.goals,
    child.sharing.tutorActivity,
  ].filter(Boolean).length;
  return (
    <li>
      <Link
        href={`${PATH}/${child.studentId}`}
        className="flex h-full min-h-11 items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
      >
        <span className="flex min-w-0 flex-col gap-1">
          <span className="font-semibold">{child.displayName}</span>
          <span className="text-sm text-muted-foreground">
            You are their {relationshipLabel(child.relationship).toLowerCase()}.
            Shares {shared} of 4 areas.
          </span>
          {badge ? (
            <Badge variant="outline" className="self-start">
              {badge}
            </Badge>
          ) : null}
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0" />
      </Link>
    </li>
  );
}
