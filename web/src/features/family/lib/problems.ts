import { ApiError, problemNumber } from "@/lib/api/fetcher";

/** Who is acting, so a shared code (family.limit_reached) reads right. */
export type FamilySide = "parent" | "student";

/** "45 seconds", "1 minute", "15 minutes", "2 hours". */
export function waitText(seconds: number): string {
  const s = Math.max(1, Math.ceil(seconds));
  if (s < 60) return `${s} ${s === 1 ? "second" : "seconds"}`;
  const m = Math.ceil(s / 60);
  if (m < 60) return `${m} ${m === 1 ? "minute" : "minutes"}`;
  const h = Math.ceil(m / 60);
  return `${h} ${h === 1 ? "hour" : "hours"}`;
}

const GENERIC = "That did not work. Check your connection and try again.";

/**
 * Plain words for a failed Family call. Switches on the API's stable code,
 * never its title, and falls back on the status for problems without one
 * (the rate limiter, a missing permission).
 */
export function familyErrorMessage(error: unknown, side: FamilySide): string {
  if (!(error instanceof ApiError)) return GENERIC;
  const wait = error.retryAfterSeconds;

  switch (error.code) {
    case "family.child_not_found":
      return "This student is not linked to your account any more.";
    case "family.parent_not_found":
      return "This parent is not linked to your account any more.";
    case "family.invite_not_found":
      return "This invite link is not valid. It may have been cancelled or already used.";
    case "family.invite_expired":
      return "This invite has expired. Ask your parent to send a new one.";
    case "family.invite_email_mismatch":
      return "This invite was sent to a different email address. Sign in with the account that got the email.";
    case "family.email_not_verified":
      return "Verify your email address first, then try again.";
    case "family.self_invite":
      return "Use your child's email address, not your own.";
    case "family.already_linked":
      return "These accounts are already linked.";
    case "family.link_code_invalid":
      return "That code is not valid. Check it with your child and try again.";
    case "family.link_code_expired":
      return "That code has expired. Ask your child for a new one.";
    case "family.too_many_attempts":
      return wait
        ? `Too many wrong codes. You can try again in ${waitText(wait)}.`
        : "Too many wrong codes. Try again later.";
    case "family.invite_duplicate":
      return "You already have a pending invite to this email. Cancel it before sending another.";
    case "family.limit_reached": {
      const limit = problemNumber(error, "limit");
      if (side === "student") {
        return limit
          ? `You can link up to ${limit} parents. Remove one before adding another.`
          : "You have linked as many parents as you can. Remove one before adding another.";
      }
      return limit
        ? `Your plan covers ${limit} linked ${limit === 1 ? "child" : "children"}. Change your plan to link more.`
        : "Your plan does not cover another linked child. Change your plan to link more.";
    }
    case "family.consent_not_needed":
      return "Parental consent is only needed for students under 18.";
    case "family.consent_already_granted":
      return "Another parent has already given consent for this student.";
    case "family.consent_not_parent":
      return "Only the parent who gave consent can withdraw it.";
    case "family.consent_not_found":
      return "There is no parental consent on record to withdraw.";
    case "family.parent_not_verified_adult":
      return "Only a verified adult parent account can give consent. Verify your email and confirm your date of birth, then try again.";
    case "family.consent_version_outdated":
      return "The consent wording was updated. Read it again and confirm.";
  }

  switch (error.status) {
    case 401:
      return "Your session has ended. Sign in again to continue.";
    case 403:
      return side === "parent"
        ? "Your account cannot do this. Linking is for parent accounts."
        : "Your account cannot do this. This is for student accounts.";
    case 410:
      return side === "parent"
        ? "That has expired. Ask your child for a new one."
        : "This invite has expired. Ask your parent to send a new one.";
    case 429:
      return wait
        ? `You have done that a lot. Wait ${waitText(wait)} and try again.`
        : "You have done that a lot. Wait a little and try again.";
    default:
      return GENERIC;
  }
}
