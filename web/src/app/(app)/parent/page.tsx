import { redirect } from "next/navigation";

/**
 * The parent home. Until the parent dashboard is built, the children list
 * is the most useful place to land.
 */
export default function ParentHomePage() {
  redirect("/parent/students");
}
