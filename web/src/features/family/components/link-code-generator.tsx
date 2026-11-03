"use client";

import { Check, Copy, KeyRound, LoaderCircle, RefreshCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { FormAlert } from "@/components/common/form-alert";
import { Button } from "@/components/ui/button";
import { familyErrorMessage } from "@/features/family/lib/problems";
import { createFamilyLinkCode } from "@/lib/api/generated/endpoints/family/family";
import { formatClock } from "@/lib/format/date";

/** Codes live 15 minutes (Family:LinkCodeExpiryMinutes). */
const DEFAULT_LIFETIME_MS = 15 * 60 * 1000;

/**
 * How long a code has left, anchored to the monotonic clock when it
 * arrived so a wrong device clock cannot show a code as expired at once.
 * The server's expiresAt is trusted only when it is plausible.
 */
function lifetimeMs(expiresAt: string): number {
  const ms = Date.parse(expiresAt) - Date.now();
  return ms > 0 && ms <= 60 * 60 * 1000 ? ms : DEFAULT_LIFETIME_MS;
}

type ActiveCode = { code: string; deadline: number };

/**
 * The student makes a one-time code to read out or send to a parent. It
 * shows a live 15 minute countdown and a copy button; a new code replaces
 * the old one.
 */
export function LinkCodeGenerator() {
  const [active, setActive] = useState<ActiveCode | null>(null);
  const [left, setLeft] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!active) return;
    const tick = () =>
      setLeft(
        Math.max(0, Math.ceil((active.deadline - performance.now()) / 1000)),
      );
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  async function generate() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const view = await createFamilyLinkCode();
      setActive({
        code: view.code,
        deadline: performance.now() + lifetimeMs(view.expiresAt),
      });
      setCopied(false);
    } catch (failure) {
      setError(familyErrorMessage(failure, "student"));
    } finally {
      setPending(false);
    }
  }

  async function copy() {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(active.code);
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Could not copy. Select the code and copy it yourself.");
    }
  }

  const expired = active !== null && left <= 0;
  const live = active !== null && !expired;

  return (
    <div className="flex flex-col gap-3">
      {live ? (
        <div className="flex flex-col gap-3 rounded-lg border bg-muted p-4">
          <p className="text-sm text-muted-foreground">
            Give this code to your parent. They enter it under My students.
          </p>
          <p
            className="font-mono text-2xl font-semibold tracking-widest break-all select-all sm:text-3xl"
            aria-label={`Link code ${active.code.split("").join(" ")}`}
          >
            {active.code}
          </p>
          <p className="text-sm" aria-live="off">
            Works for{" "}
            <span className="font-semibold tabular-nums">
              {formatClock(left)}
            </span>{" "}
            more, once only.
          </p>
          <span className="sr-only" aria-live="polite">
            {left === 60 ? "One minute left on your code." : ""}
          </span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full px-4 sm:w-auto sm:self-start"
            onClick={copy}
          >
            {copied ? (
              <Check aria-hidden="true" />
            ) : (
              <Copy aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy code"}
          </Button>
          <span className="sr-only" aria-live="polite">
            {copied ? "Code copied" : ""}
          </span>
        </div>
      ) : expired ? (
        <p className="text-base text-muted-foreground">
          That code has expired. Make a new one when your parent is ready.
        </p>
      ) : null}

      {error ? (
        <FormAlert>
          <p>{error}</p>
        </FormAlert>
      ) : null}

      <Button
        type="button"
        variant={live ? "ghost" : "default"}
        className="min-h-11 w-full px-4 sm:w-auto sm:self-start"
        onClick={generate}
        disabled={pending}
      >
        {pending ? (
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : live ? (
          <RefreshCw aria-hidden="true" />
        ) : (
          <KeyRound aria-hidden="true" />
        )}
        {live ? "Make a new code" : "Make a link code"}
      </Button>
    </div>
  );
}
