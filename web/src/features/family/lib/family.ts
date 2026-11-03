import type { SharingFlags } from "@/lib/api/generated/model";

/** Relationship values the API accepts, in the words parents see. */
export const RELATIONSHIPS = [
  { value: "mother", label: "Mother" },
  { value: "father", label: "Father" },
  { value: "guardian", label: "Guardian" },
  { value: "other", label: "Other family or carer" },
] as const;

export type Relationship = (typeof RELATIONSHIPS)[number]["value"];

export function relationshipLabel(value: string): string {
  return RELATIONSHIPS.find((r) => r.value === value)?.label ?? value;
}

export function isRelationship(value: string): value is Relationship {
  return RELATIONSHIPS.some((r) => r.value === value);
}

export type SharingKey = keyof SharingFlags;

/** The four sharing switches, in the order the student sees them. */
export const SHARING_OPTIONS: readonly {
  key: SharingKey;
  label: string;
  description: string;
}[] = [
  {
    key: "academics",
    label: "Subjects and marks",
    description:
      "Your subjects or courses, upcoming assessments and topic mastery.",
  },
  {
    key: "practice",
    label: "Practice tests",
    description: "Practice tests you finished and their scores.",
  },
  {
    key: "goals",
    label: "Goals",
    description: "Your active goals and how far along they are.",
  },
  {
    key: "tutorActivity",
    label: "AI tutor use",
    description:
      "How often you used the tutor. Your conversations are never shared.",
  },
];

/** What a new link shares unless the student changes it (API defaults). */
export const DEFAULT_SHARING: SharingFlags = {
  academics: true,
  practice: true,
  goals: true,
  tutorActivity: false,
};

/** "Thandi Mokoena" to "Thandi". */
export function firstName(displayName: string): string {
  return displayName.trim().split(/\s+/)[0] || displayName;
}

/**
 * The parental consent text version this page shows. The API has no read
 * endpoint for it yet, so it is kept in step with Family:ParentalConsentVersion
 * by hand; a mismatch comes back as family.consent_version_outdated with the
 * current version, which the consent form then offers to confirm again.
 */
export const PARENTAL_CONSENT_VERSION = "2026-10-28";

/** The accept page path the API puts in invite emails. */
export const INVITE_ACCEPT_PATH = "/family/invite";
