"use client";

import { LoaderCircle, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { FormAlert } from "@/components/common/form-alert";
import {
  describedBy,
  FieldShell,
  NativeInput,
  NativeSelect,
} from "@/components/common/native-fields";
import { Button } from "@/components/ui/button";
import { isRelationship, RELATIONSHIPS } from "@/features/family/lib/family";
import { familyErrorMessage } from "@/features/family/lib/problems";
import { errorCode, fieldErrors } from "@/lib/api/fetcher";
import { sendFamilyInvite } from "@/lib/api/generated/endpoints/family/family";

type Errors = { email?: string; relationship?: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Emails the child a link to accept. The child decides; nothing links until then. */
export function InviteForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [relationship, setRelationship] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const found: Errors = {};
    const trimmed = email.trim();
    if (!EMAIL.test(trimmed) || trimmed.length > 256) {
      found.email = "Enter your child's email address, like name@example.com.";
    }
    if (!isRelationship(relationship)) {
      found.relationship = "Choose how you are related.";
    }
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setPending(true);
    try {
      await sendFamilyInvite({ email: trimmed, relationship });
      toast.success(`Invite sent to ${trimmed}`);
      router.push("/parent/students");
      router.refresh();
    } catch (error) {
      const fields = fieldErrors(error);
      if (errorCode(error) === "family.self_invite" || fields.email) {
        setErrors({
          email: fields.email ?? familyErrorMessage(error, "parent"),
          relationship: fields.relationship,
        });
      } else if (fields.relationship) {
        setErrors({ relationship: fields.relationship });
      } else {
        setFormError(familyErrorMessage(error, "parent"));
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <FieldShell
        id="invite-email"
        label="Your child's email address"
        hint="They need an Aptiverse student account with this email. The link works for 7 days."
        error={errors.email}
      >
        <NativeInput
          id="invite-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy("invite-email", true, errors.email)}
        />
      </FieldShell>

      <FieldShell
        id="invite-relationship"
        label="You are their"
        error={errors.relationship}
      >
        <NativeSelect
          id="invite-relationship"
          name="relationship"
          value={relationship}
          onChange={(e) => setRelationship(e.target.value)}
          aria-invalid={errors.relationship ? true : undefined}
          aria-describedby={describedBy(
            "invite-relationship",
            false,
            errors.relationship,
          )}
        >
          <option value="" disabled>
            Choose one
          </option>
          {RELATIONSHIPS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </NativeSelect>
      </FieldShell>

      {formError ? (
        <FormAlert>
          <p>{formError}</p>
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
        ) : (
          <Send aria-hidden="true" />
        )}
        Send invite
      </Button>
    </form>
  );
}
