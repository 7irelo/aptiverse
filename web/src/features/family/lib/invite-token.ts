/**
 * Invite tokens arrive in the emailed link as ?token=... (or #token=...
 * when a link keeps them out of server logs). The page reads the token on
 * the client, keeps it in this tab's sessionStorage so it survives signing
 * in, strips it from the address bar and sends it only in a POST body.
 */

/** sessionStorage key for a token waiting for the student to sign in. */
export const PENDING_INVITE_KEY = "aptiverse.family.invite";

/** 32 random bytes in base64url: 43 to 64 URL-safe characters. */
export function looksLikeInviteToken(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 43 &&
    value.length <= 64 &&
    /^[A-Za-z0-9_-]+$/.test(value)
  );
}

/** The token from a URL fragment or query, fragment first. */
export function readInviteToken(location: {
  hash: string;
  search: string;
}): string | null {
  const hash = location.hash.replace(/^#/, "");
  if (hash) {
    const fromHash = new URLSearchParams(hash).get("token");
    if (looksLikeInviteToken(fromHash)) return fromHash;
    if (looksLikeInviteToken(hash)) return hash;
  }
  const fromQuery = new URLSearchParams(location.search).get("token");
  return looksLikeInviteToken(fromQuery) ? fromQuery : null;
}

/** True when the URL still carries anything token-like to strip. */
export function urlHasToken(location: { hash: string; search: string }) {
  return location.hash.length > 1 || location.search.includes("token");
}

export function savePendingToken(token: string): void {
  try {
    window.sessionStorage.setItem(PENDING_INVITE_KEY, token);
  } catch {
    // Private mode or storage blocked: the token stays in memory only.
  }
}

export function loadPendingToken(): string | null {
  try {
    const value = window.sessionStorage.getItem(PENDING_INVITE_KEY);
    return looksLikeInviteToken(value) ? value : null;
  } catch {
    return null;
  }
}

export function clearPendingToken(): void {
  try {
    window.sessionStorage.removeItem(PENDING_INVITE_KEY);
  } catch {
    // Nothing to clear.
  }
}
