"use client";

import { CircleCheck, Link2Off, LoaderCircle, LogIn } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { FormAlert } from "@/components/common/form-alert";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_SHARING,
  INVITE_ACCEPT_PATH,
  SHARING_OPTIONS,
  type SharingKey,
} from "@/features/family/lib/family";
import {
  clearPendingToken,
  loadPendingToken,
  readInviteToken,
  savePendingToken,
  urlHasToken,
} from "@/features/family/lib/invite-token";
import { familyErrorMessage } from "@/features/family/lib/problems";
import { errorCode } from "@/lib/api/fetcher";
import { acceptFamilyInvite } from "@/lib/api/generated/endpoints/family/family";
import type {
  AcceptInviteRequest,
  LinkView,
  SharingFlags,
} from "@/lib/api/generated/model";

/** Codes after which the token can never work, so it is forgotten. */
const FINAL_CODES = new Set([
  "family.invite_not_found",
  "family.invite_expired",
  "family.already_linked",
]);

const RETURN_TO = encodeURIComponent(INVITE_ACCEPT_PATH);

type TokenState = { ready: false } | { ready: true; token: string | null };

/**
 * Takes the invite token from the emailed link (fragment or query) on the
 * client, strips it from the address bar straight away and keeps it in
 * this tab's sessionStorage, so it survives a trip through sign in. The
 * token only ever leaves the browser in the POST body, through the BFF.
 */
export function useInviteToken(): TokenState {
  const [state, setState] = useState<TokenState>({ ready: false });
  useEffect(() => {
    const { location, history } = window;
    const fromUrl = readInviteToken(location);
    if (urlHasToken(location)) {
      history.replaceState(history.state, "", INVITE_ACCEPT_PATH);
    }
    if (fromUrl) savePendingToken(fromUrl);
    // Reading the browser location is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ ready: true, token: fromUrl ?? loadPendingToken() });
  }, []);
  return state;
}

export function AcceptInvite({
  signedIn,
  canAccept,
  accept = acceptFamilyInvite,
}: {
  signedIn: boolean;
  /** The account holds family.student. */
  canAccept: boolean;
  /** Injected in tests; defaults to the generated client call. */
  accept?: (body: AcceptInviteRequest) => Promise<LinkView>;
}) {
  const tokenState = useInviteToken();
  const legendId = useId();
  const [sharing, setSharing] = useState<SharingFlags>(DEFAULT_SHARING);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [dead, setDead] = useState(false);

  if (!tokenState.ready) {
    return (
      <p role="status" className="text-base text-muted-foreground">
        Checking your invite
      </p>
    );
  }

  if (done) {
    return (
      <section className="flex flex-col items-start gap-3 rounded-lg border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <CircleCheck aria-hidden="true" className="size-5 text-success" />
          You are linked
        </h2>
        <p className="text-base">
          Your parent can now see what you chose to share. You can change it or
          remove them at any time.
        </p>
        <Button asChild className="min-h-11 px-4">
          <Link href="/dashboard/settings/family">Manage family sharing</Link>
        </Button>
      </section>
    );
  }

  const token = tokenState.token;
  if (!token || dead) {
    return (
      <section className="flex flex-col items-start gap-3 rounded-lg border bg-card p-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Link2Off
            aria-hidden="true"
            className="size-5 text-muted-foreground"
          />
          {dead
            ? "This invite cannot be used"
            : "This invite link is not complete"}
        </h2>
        <p className="text-base">
          {error ??
            "Open the link from the invite email again, or ask your parent to send a new invite. You can also give them a link code from your family settings."}
        </p>
        {signedIn && canAccept ? (
          <Button asChild variant="outline" className="min-h-11 px-4">
            <Link href="/dashboard/settings/family">Family settings</Link>
          </Button>
        ) : null}
      </section>
    );
  }

  if (!signedIn) {
    return (
      <section className="flex flex-col gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Sign in to accept</h2>
        <p className="text-base">
          Sign in with the student account the invite was sent to. We will bring
          you back here to finish.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild className="min-h-11 px-4">
            <Link href={`/login?next=${RETURN_TO}`}>
              <LogIn aria-hidden="true" />
              Sign in
            </Link>
          </Button>
          <Button asChild variant="outline" className="min-h-11 px-4">
            <Link href={`/register?next=${RETURN_TO}`}>
              Create a student account
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  if (!canAccept) {
    return (
      <section className="flex flex-col gap-3 rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">This invite is for a student</h2>
        <p className="text-base">
          You are signed in with an account that cannot accept family invites.
          Sign out, then sign in with the student account the invite was sent
          to.
        </p>
      </section>
    );
  }

  async function onAccept() {
    if (pending || !token) return;
    setPending(true);
    setError(null);
    try {
      await accept({ token, sharing });
      clearPendingToken();
      setDone(true);
    } catch (failure) {
      setError(familyErrorMessage(failure, "student"));
      const code = errorCode(failure);
      if (code && FINAL_CODES.has(code)) {
        clearPendingToken();
        setDead(true);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg border bg-card p-4">
      <p className="text-base">
        A parent or guardian asked to link with your account. Choose what they
        can see. You can change this or remove them at any time.
      </p>
      <fieldset aria-labelledby={legendId} className="flex flex-col gap-1">
        <h2 id={legendId} className="mb-1 text-base font-semibold">
          What they can see
        </h2>
        {SHARING_OPTIONS.map((option) => {
          const id = `${legendId}-${option.key}`;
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
                onCheckedChange={(value) =>
                  setSharing((s) => ({
                    ...s,
                    [option.key as SharingKey]: value,
                  }))
                }
              />
            </div>
          );
        })}
      </fieldset>
      {error ? (
        <FormAlert>
          <p>{error}</p>
        </FormAlert>
      ) : null}
      <Button
        type="button"
        className="min-h-11 w-full px-4 sm:w-auto sm:self-start"
        onClick={onAccept}
        disabled={pending}
      >
        {pending ? (
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : null}
        Accept and link
      </Button>
    </section>
  );
}
