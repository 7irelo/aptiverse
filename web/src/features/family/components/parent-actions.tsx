"use client";

import { Unlink, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { familyErrorMessage } from "@/features/family/lib/problems";
import {
  cancelFamilyInvite,
  unlinkFamilyChild,
} from "@/lib/api/generated/endpoints/family/family";

/** Cancels a pending invite after a confirm. */
export function CancelInviteButton({
  inviteId,
  email,
}: {
  inviteId: string;
  email: string;
}) {
  const router = useRouter();
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" className="min-h-11 px-3">
          <X aria-hidden="true" />
          Cancel<span className="sr-only"> the invite to {email}</span>
        </Button>
      }
      title="Cancel this invite?"
      description={`The link sent to ${email} will stop working. You can send a new invite later.`}
      confirmLabel="Cancel invite"
      cancelLabel="Keep it"
      onConfirm={async () => {
        try {
          await cancelFamilyInvite(inviteId);
          toast.success("Invite cancelled");
        } catch (error) {
          toast.error(familyErrorMessage(error, "parent"));
        }
        router.refresh();
      }}
    />
  );
}

/**
 * Removes the link to a child after an in-page confirm. Consent the parent
 * gave stays on record (the API keeps it after unlinking), so the dialog
 * says so plainly.
 */
export function UnlinkChildButton({
  studentId,
  name,
  consentGivenByYou,
}: {
  studentId: string;
  name: string;
  consentGivenByYou: boolean;
}) {
  const router = useRouter();
  const consentNote = consentGivenByYou
    ? " The parental consent you gave stays on record, so withdraw it first if you want it removed."
    : "";
  return (
    <ConfirmDialog
      destructive
      trigger={
        <Button variant="outline" className="min-h-11 px-4">
          <Unlink aria-hidden="true" />
          Unlink {name}
        </Button>
      }
      title={`Unlink ${name}?`}
      description={`You will stop seeing anything ${name} shares. To link again, ${name} has to accept a new invite or give you a new code.${consentNote}`}
      confirmLabel="Unlink"
      cancelLabel="Stay linked"
      onConfirm={async () => {
        try {
          await unlinkFamilyChild(studentId);
          toast.success(`${name} is no longer linked`);
          router.push("/parent/students");
          router.refresh();
        } catch (error) {
          toast.error(familyErrorMessage(error, "parent"));
          router.refresh();
        }
      }}
    />
  );
}
