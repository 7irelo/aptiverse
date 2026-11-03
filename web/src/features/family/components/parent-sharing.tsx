"use client";

import { UserRoundX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  firstName,
  relationshipLabel,
  SHARING_OPTIONS,
  type SharingKey,
} from "@/features/family/lib/family";
import { familyErrorMessage } from "@/features/family/lib/problems";
import { ApiError } from "@/lib/api/fetcher";
import {
  revokeFamilyParent,
  updateFamilySharing,
} from "@/lib/api/generated/endpoints/family/family";
import type { ParentView, SharingFlags } from "@/lib/api/generated/model";
import { formatDate } from "@/lib/format/date";

/**
 * One linked parent: what they can see, as four switches that save on
 * change (the API takes all four at once), and a revoke with a confirm.
 */
export function ParentSharingCard({ parent }: { parent: ParentView }) {
  const router = useRouter();
  const headingId = useId();
  const [sharing, setSharing] = useState<SharingFlags>(parent.sharing);
  const [saving, setSaving] = useState<SharingKey | null>(null);
  const name = firstName(parent.displayName);

  async function toggle(key: SharingKey, value: boolean) {
    if (saving) return;
    const previous = sharing;
    const next = { ...sharing, [key]: value };
    setSharing(next);
    setSaving(key);
    try {
      const link = await updateFamilySharing(parent.parentId, next);
      setSharing(link.sharing);
      toast.success(
        value ? `${name} can now see this` : `${name} can no longer see this`,
      );
    } catch (error) {
      setSharing(previous);
      toast.error(familyErrorMessage(error, "student"));
      if (error instanceof ApiError && error.status === 404) router.refresh();
    } finally {
      setSaving(null);
    }
  }

  return (
    <li>
      <section
        aria-labelledby={headingId}
        className="flex flex-col gap-4 rounded-lg border bg-card p-4"
      >
        <div className="flex flex-col gap-1">
          <h3 id={headingId} className="text-base font-semibold">
            {parent.displayName}
          </h3>
          <p className="text-sm text-muted-foreground">
            {relationshipLabel(parent.relationship)}, linked{" "}
            {formatDate(parent.linkedAt)}
            {parent.isConsentingParent ? ". Gave parental consent" : ""}
          </p>
        </div>

        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-sm font-medium">
            What {name} can see
          </legend>
          {SHARING_OPTIONS.map((option) => {
            const id = `${headingId}-${option.key}`;
            return (
              <div
                key={option.key}
                className="flex min-h-11 items-center justify-between gap-4 py-2"
              >
                <label htmlFor={id} className="flex min-w-0 flex-col">
                  <span className="text-base">{option.label}</span>
                  <span className="text-sm text-muted-foreground">
                    {option.description}
                  </span>
                </label>
                <Switch
                  id={id}
                  checked={sharing[option.key]}
                  disabled={saving !== null}
                  aria-busy={saving === option.key ? true : undefined}
                  onCheckedChange={(value) => toggle(option.key, value)}
                />
              </div>
            );
          })}
        </fieldset>

        <ConfirmDialog
          destructive
          trigger={
            <Button variant="outline" className="min-h-11 self-start px-4">
              <UserRoundX aria-hidden="true" />
              Remove {name}
            </Button>
          }
          title={`Remove ${parent.displayName}?`}
          description={`${name} will stop seeing anything you share straight away. To link again, you would give them a new code or accept a new invite.${parent.isConsentingParent ? ` Parental consent ${name} gave stays on record until they withdraw it.` : ""}`}
          confirmLabel="Remove parent"
          cancelLabel="Keep linked"
          onConfirm={async () => {
            try {
              await revokeFamilyParent(parent.parentId);
              toast.success(`${parent.displayName} removed`);
            } catch (error) {
              toast.error(familyErrorMessage(error, "student"));
            }
            router.refresh();
          }}
        />
      </section>
    </li>
  );
}
