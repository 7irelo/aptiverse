"use client";

import { SegmentError } from "@/components/shell/segment-error";

export default function InviteChildError({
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
      heading="Invite your child"
      tag="parent-invite"
      title="We couldn't open the invite form"
      description="Check your connection and try again."
    />
  );
}
