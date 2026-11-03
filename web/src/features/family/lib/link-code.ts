/**
 * Family link codes: 12 Crockford base32 characters shown as XXXX-XXXX-XXXX.
 * The API folds the look-alikes (O to 0, I and L to 1) and ignores dashes
 * and spaces, so the form does the same before it sends anything. The API
 * stays the judge of whether a code is real.
 */

export const LINK_CODE_LENGTH = 12;

const ALPHABET = /^[0-9A-HJKMNP-TV-Z]+$/;

/** Letters and digits only, upper case, with look-alikes folded. */
function fold(input: string): string {
  return input
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
}

/** Groups of four with dashes: "7K3Q9X" to "7K3Q-9X". */
function group(chars: string): string {
  return (chars.match(/.{1,4}/g) ?? []).join("-");
}

/**
 * What the input shows while the parent types: upper case, grouped with
 * dashes, at most 12 characters. Unknown characters are dropped.
 */
export function formatLinkCodeInput(raw: string): string {
  return group(fold(raw).slice(0, LINK_CODE_LENGTH));
}

/** The code as the API expects it ("7K3Q-9XWM-2HCD"), or null when malformed. */
export function normalizeLinkCode(raw: string): string | null {
  const chars = fold(raw);
  if (chars.length !== LINK_CODE_LENGTH || !ALPHABET.test(chars)) return null;
  return group(chars);
}
