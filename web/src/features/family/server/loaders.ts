import "server-only";

import {
  getFamilyChildSummary,
  listFamilyChildren,
  listFamilyInvites,
  listFamilyParents,
} from "@/lib/api/generated/endpoints/family/family";
import {
  GetFamilyChildSummaryResponse,
  ListFamilyChildrenResponse,
  ListFamilyInvitesResponse,
  ListFamilyParentsResponse,
} from "@/lib/api/generated/zod/family/family.zod";
import { load } from "@/lib/api/server";

/**
 * Family reads are user scoped: never shared-cached (see lib/api/server.ts),
 * so they run per request inside the page's Suspense boundary.
 */

/** The parent's linked children with sharing and consent, and pending invites. */
export function getChildrenAndInvites(next: string) {
  return load(
    async (init) => {
      const [children, invites] = await Promise.all([
        listFamilyChildren(init),
        listFamilyInvites(init),
      ]);
      return {
        ...ListFamilyChildrenResponse.parse(children),
        invites: ListFamilyInvitesResponse.parse(invites).filter(
          (invite) => invite.status === "pending",
        ),
      };
    },
    { next },
  );
}

/** One linked child: the list entry (sharing, consent) and the summary. */
export function getChildDetail(studentId: string) {
  return load(
    async (init) => {
      const [children, summary] = await Promise.all([
        listFamilyChildren(init),
        getFamilyChildSummary(studentId, init),
      ]);
      const child = ListFamilyChildrenResponse.parse(children).children.find(
        (c) => c.studentId === studentId,
      );
      return {
        child: child ?? null,
        summary: GetFamilyChildSummaryResponse.parse(summary),
      };
    },
    { next: `/parent/students/${studentId}` },
  );
}

/** The student's linked parents with what each one sees. */
export function getParents(next: string) {
  return load(
    async (init) =>
      ListFamilyParentsResponse.parse(await listFamilyParents(init)),
    { next },
  );
}
