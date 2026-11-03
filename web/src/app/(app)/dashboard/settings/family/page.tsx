import { UsersRound } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { EmptyState } from "@/components/common/empty-state";
import { PageShell } from "@/components/shell/page-shell";
import { PageLoading } from "@/components/shell/page-states";
import { StudentOnly } from "@/features/family/components/family-forbidden";
import { LinkCodeGenerator } from "@/features/family/components/link-code-generator";
import { ParentSharingCard } from "@/features/family/components/parent-sharing";
import { getParents } from "@/features/family/server/loaders";
import { checkAreaAccess, ROLE_HOME } from "@/lib/auth";

export const metadata: Metadata = { title: "Family" };

const PATH = "/dashboard/settings/family";

const header = {
  title: "Family",
  description:
    "Link a parent or guardian and choose what each one can see. You stay in control.",
  width: "narrow" as const,
};

export default function FamilySettingsPage() {
  return (
    <Suspense
      fallback={
        <div>
          <span className="sr-only">Loading your family settings</span>
          <PageLoading cards={2} />
        </div>
      }
    >
      <FamilySettings />
    </Suspense>
  );
}

async function FamilySettings() {
  const access = await checkAreaAccess(PATH);
  const result = access.allowed ? await getParents(PATH) : null;
  if (!result || !result.ok) {
    return (
      <PageShell {...header}>
        <StudentOnly home={ROLE_HOME[access.user.role]} />
      </PageShell>
    );
  }
  const parents = result.data;

  return (
    <PageShell {...header}>
      <section
        aria-labelledby="code-heading"
        className="flex flex-col gap-3 rounded-lg border bg-card p-4"
      >
        <h2 id="code-heading" className="text-lg font-semibold">
          Link a parent with a code
        </h2>
        <p className="text-base text-muted-foreground">
          Make a code and give it to your parent or guardian. They type it in
          their Aptiverse account to link with you. Only give it to someone you
          trust.
        </p>
        <LinkCodeGenerator />
      </section>

      <section
        aria-labelledby="parents-heading"
        className="flex flex-col gap-3"
      >
        <h2 id="parents-heading" className="text-lg font-semibold">
          Linked parents
        </h2>
        {parents.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            className="bg-card"
            title="No parents linked"
            description="When a parent links with you, they show here and you choose what they can see."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {parents.map((parent) => (
              <ParentSharingCard key={parent.linkId} parent={parent} />
            ))}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
