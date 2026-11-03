"use client";

import { SegmentError } from "@/components/shell/segment-error";

export default function LinkCodeError({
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
      heading="Enter a link code"
      tag="parent-link-code"
      title="We couldn't open the code form"
      description="Check your connection and try again."
    />
  );
}
