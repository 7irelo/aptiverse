"use client";

import { SegmentError } from "@/components/shell/segment-error";

export default function ChildSummaryError({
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
      heading="Student"
      tag="parent-child"
      title="We couldn't load this student"
      description="Check your connection and try again."
    />
  );
}
