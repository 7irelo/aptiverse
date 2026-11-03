"use client";

import { SegmentError } from "@/components/shell/segment-error";

export default function FamilySettingsError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <SegmentError
      error={error}
      retry={retry}
      heading="Family"
      tag="family-settings"
      title="We couldn't load your family settings"
      description="Check your connection and try again."
    />
  );
}
