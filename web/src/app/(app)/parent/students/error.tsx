"use client";

import { SegmentError } from "@/components/shell/segment-error";

export default function ParentStudentsError({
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
      heading="My students"
      tag="parent-students"
      title="We couldn't load your students"
      description="Check your connection and try again."
    />
  );
}
