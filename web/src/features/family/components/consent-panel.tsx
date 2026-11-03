"use client";

import { LoaderCircle, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormAlert } from "@/components/common/form-alert";
import { Button } from "@/components/ui/button";
import type { ParentalConsentView as FamilyConsent } from "@/lib/api/generated/model";
import { PARENTAL_CONSENT_VERSION } from "@/features/family/lib/family";
import { familyErrorMessage } from "@/features/family/lib/problems";
import { errorCode, problemString } from "@/lib/api/fetcher";
import {
  grantFamilyParentalConsent,
  withdrawFamilyParentalConsent,
} from "@/lib/api/generated/endpoints/family/family";
import { formatDate } from "@/lib/format/date";

/**
 * Parental consent for a child under 18 (POPIA). Explains in plain words
 * what consent does, asks the parent to confirm they are the parent or
 * legal guardian, and lets the parent who gave it withdraw it.
 */
export function ConsentPanel({
  studentId,
  name,
  consent,
}: {
  studentId: string;
  name: string;
  consent: FamilyConsent;
}) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-3 rounded-lg border bg-card p-4"
    >
      <h2 id={headingId} className="text-lg font-semibold">
        Parental consent
      </h2>
      {consent.status === "not_required" ? (
        <p className="text-base text-muted-foreground">
          Not needed. {name} is 18 or older and manages their own account.
        </p>
      ) : consent.status === "granted" ? (
        <GrantedConsent studentId={studentId} name={name} consent={consent} />
      ) : (
        <GrantConsentForm
          studentId={studentId}
          name={name}
          withdrawn={consent.status === "withdrawn"}
        />
      )}
    </section>
  );
}

function GrantedConsent({
  studentId,
  name,
  consent,
}: {
  studentId: string;
  name: string;
  consent: FamilyConsent;
}) {
  const router = useRouter();
  const when = consent.grantedAt ? ` on ${formatDate(consent.grantedAt)}` : "";

  if (!consent.grantedByYou) {
    return (
      <p className="text-base">
        Another linked parent or guardian gave consent{when}. Only they can
        withdraw it.
      </p>
    );
  }

  return (
    <>
      <p className="flex items-start gap-2 text-base">
        <ShieldCheck
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 text-success"
        />
        <span>
          You gave consent{when}. It lets {name} subscribe to a paid plan, and
          stays in place until you withdraw it.
        </span>
      </p>
      <ConfirmDialog
        destructive
        trigger={
          <Button variant="outline" className="min-h-11 self-start px-4">
            Withdraw consent
          </Button>
        }
        title="Withdraw parental consent?"
        description={`${name} will need a parent's consent again before they can start or keep a paid plan. Your link and what ${name} shares with you stay the same.`}
        confirmLabel="Withdraw consent"
        cancelLabel="Keep consent"
        onConfirm={async () => {
          try {
            await withdrawFamilyParentalConsent(studentId);
            toast.success("Consent withdrawn");
          } catch (error) {
            toast.error(familyErrorMessage(error, "parent"));
          }
          router.refresh();
        }}
      />
    </>
  );
}

function GrantConsentForm({
  studentId,
  name,
  withdrawn,
}: {
  studentId: string;
  name: string;
  withdrawn: boolean;
}) {
  const router = useRouter();
  const checkboxId = useId();
  const [confirmed, setConfirmed] = useState(false);
  const [version, setVersion] = useState(PARENTAL_CONSENT_VERSION);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (!confirmed) {
      setError(`Tick the box to confirm you are ${name}'s parent or guardian.`);
      return;
    }
    setError(null);
    setPending(true);
    try {
      await grantFamilyParentalConsent(studentId, {
        documentVersion: version,
        confirmIsParentOrGuardian: true,
      });
      toast.success("Consent recorded");
      router.refresh();
    } catch (failure) {
      if (errorCode(failure) === "family.consent_version_outdated") {
        const current = problemString(failure, "currentVersion");
        if (current) setVersion(current);
        setConfirmed(false);
      }
      setError(familyErrorMessage(failure, "parent"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
      <p className="text-base">
        {withdrawn
          ? `Consent for ${name} was withdrawn. `
          : `${name} is under 18, so the law asks a parent or guardian to agree before they can use some features. `}
        Your consent lets {name} subscribe to a paid plan.
      </p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>Only one parent or guardian needs to give consent.</li>
        <li>
          {name} still chooses what you can see. Consent does not change that.
        </li>
        <li>You can withdraw consent here at any time.</li>
      </ul>
      <div className="flex items-start gap-3">
        <input
          id={checkboxId}
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
          className="mt-1 size-5 shrink-0 accent-primary"
          aria-invalid={error && !confirmed ? true : undefined}
        />
        <label htmlFor={checkboxId} className="text-base">
          I confirm I am {name}&apos;s parent or legal guardian, and I give
          consent on their behalf.
        </label>
      </div>
      {error ? (
        <FormAlert>
          <p>{error}</p>
        </FormAlert>
      ) : null}
      <Button
        type="submit"
        className="min-h-11 w-full px-4 sm:w-auto sm:self-start"
        disabled={pending}
      >
        {pending ? (
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : null}
        Give consent
      </Button>
      <p className="text-xs text-muted-foreground">
        Consent wording version {version}
      </p>
    </form>
  );
}
