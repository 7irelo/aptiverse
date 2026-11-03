import Link from "next/link";

import { PageForbidden } from "@/components/shell/page-states";
import { Button } from "@/components/ui/button";

/** Shown on parent family pages to an account without family.parent. */
export function ParentOnly({ home }: { home: string }) {
  return (
    <PageForbidden
      title="This page is for parents and guardians."
      description="Linking to a student needs a parent account. If you are a student, you can link to your parents from your family settings."
      action={
        <Button asChild variant="outline" className="min-h-11 px-4">
          <Link href={home}>Go to my home page</Link>
        </Button>
      }
    />
  );
}

/** Shown on student family pages to an account without family.student. */
export function StudentOnly({ home }: { home: string }) {
  return (
    <PageForbidden
      title="This page is for students."
      description="Students link to their parents here. If you are a parent, add your child from My students."
      action={
        <Button asChild variant="outline" className="min-h-11 px-4">
          <Link href={home}>Go to my home page</Link>
        </Button>
      }
    />
  );
}
