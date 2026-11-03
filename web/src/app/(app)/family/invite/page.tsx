import type { Metadata } from "next";
import { Suspense } from "react";

import { PageShell } from "@/components/shell/page-shell";
import { PageLoading } from "@/components/shell/page-states";
import { AcceptInvite } from "@/features/family/components/accept-invite";
import { can, getSessionUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Family invite",
  // The emailed link carries a token until the page strips it.
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

const header = {
  title: "Family invite",
  description: "Link your account with a parent or guardian.",
  width: "narrow" as const,
};

/**
 * Where the emailed invite link lands (the API builds
 * /family/invite?token=...). The page never reads the token on the server:
 * the client component takes it from the URL, strips it and POSTs it.
 * Signing in is needed to accept; the client keeps the token through it.
 */
export default function FamilyInvitePage() {
  return (
    <Suspense
      fallback={
        <div>
          <span className="sr-only">Loading your invite</span>
          <PageLoading cards={1} />
        </div>
      }
    >
      <Invite />
    </Suspense>
  );
}

async function Invite() {
  const user = await getSessionUser();
  return (
    <PageShell {...header}>
      <AcceptInvite
        signedIn={user !== null}
        canAccept={can(user, "family.student")}
      />
    </PageShell>
  );
}
