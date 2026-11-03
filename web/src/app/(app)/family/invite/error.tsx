"use client";

import { SegmentError } from "@/components/shell/segment-error";

export default function FamilyInviteError({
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
      heading="Family invite"
      tag="family-invite"
      title="We couldn't open this invite"
      description="Check your connection and try again."
    />
  );
}
