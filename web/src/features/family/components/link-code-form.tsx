"use client";

import { KeyRound, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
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
import {
  formatLinkCodeInput,
  normalizeLinkCode,
} from "@/features/family/lib/link-code";
import { familyErrorMessage, waitText } from "@/features/family/lib/problems";
import { ApiError } from "@/lib/api/fetcher";
import { redeemFamilyLinkCode } from "@/lib/api/generated/endpoints/family/family";
import type { LinkView } from "@/lib/api/generated/model";

type Errors = { code?: string; relationship?: string };

/** Seconds left until `until` (epoch ms), ticking once a second. */
function useSecondsLeft(until: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until === null) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [until]);
  return until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
}

/**
 * The parent types the code their child generated (XXXX-XXXX-XXXX) and
 * says how they are related. Wrong codes count against the parent; after
 * too many the API answers 429 with Retry-After, shown as a live wait.
 */
export function LinkCodeForm({
  redeem = redeemFamilyLinkCode,
  onLinked,
}: {
  /** Injected in tests; defaults to the generated client call. */
  redeem?: (body: { code: string; relationship: string }) => Promise<LinkView>;
  /** Called after a successful link; defaults to opening the children list. */
  onLinked?: (link: LinkView) => void;
}) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [relationship, setRelationship] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  const secondsLeft = useSecondsLeft(blockedUntil);
  const blocked = secondsLeft > 0;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (pending || blocked) return;
    const normalized = normalizeLinkCode(code);
    const found: Errors = {};
    if (!normalized) {
      found.code = "Enter the 12 character code, for example 7K3Q-9XWM-2HCD.";
    }
    if (!isRelationship(relationship)) {
      found.relationship = "Choose how you are related.";
    }
    setErrors(found);
    setFormError(null);
    if (!normalized || Object.keys(found).length > 0) return;

    setPending(true);
    try {
      const link = await redeem({ code: normalized, relationship });
      toast.success("You are now linked");
      if (onLinked) onLinked(link);
      else {
        router.push(`/parent/students/${link.studentUserId}`);
        router.refresh();
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) {
        // Without Retry-After, a minute is a fair courtesy wait.
        setBlockedUntil(Date.now() + (error.retryAfterSeconds ?? 60) * 1000);
      } else if (
        error instanceof ApiError &&
        error.code === "family.link_code_invalid"
      ) {
        setErrors({ code: familyErrorMessage(error, "parent") });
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
        id="link-code"
        label="Code from your child"
        hint="Your child finds it under Settings, Family. It works for 15 minutes."
        error={errors.code}
      >
        <NativeInput
          id="link-code"
          name="code"
          value={code}
          onChange={(e) => setCode(formatLinkCodeInput(e.target.value))}
          placeholder="XXXX-XXXX-XXXX"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          maxLength={14}
          className="font-mono tracking-widest uppercase"
          aria-invalid={errors.code ? true : undefined}
          aria-describedby={describedBy("link-code", true, errors.code)}
        />
      </FieldShell>

      <FieldShell
        id="link-relationship"
        label="You are their"
        error={errors.relationship}
      >
        <NativeSelect
          id="link-relationship"
          name="relationship"
          value={relationship}
          onChange={(e) => setRelationship(e.target.value)}
          aria-invalid={errors.relationship ? true : undefined}
          aria-describedby={describedBy(
            "link-relationship",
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

      {blocked ? (
        <FormAlert>
          <p>
            Too many tries. For your child&apos;s safety you can try again in{" "}
            <span className="font-semibold">{waitText(secondsLeft)}</span>.
          </p>
        </FormAlert>
      ) : formError ? (
        <FormAlert>
          <p>{formError}</p>
        </FormAlert>
      ) : null}

      <Button
        type="submit"
        className="min-h-11 w-full px-4 sm:w-auto sm:self-start"
        disabled={pending || blocked}
      >
        {pending ? (
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          <KeyRound aria-hidden="true" />
        )}
        Link with code
      </Button>
    </form>
  );
}
