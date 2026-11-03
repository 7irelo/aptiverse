// @vitest-environment node
import { describe, expect, it } from "vitest";

import { filterNavigation } from "@/components/shell/nav";
import { navByRole } from "@/components/shell/nav-config";

import { roleMayOpen } from "./landing";
import { permissionMayOpen, requiredPermission } from "./permission-areas";
import { decideRoute } from "./route-guard";

describe("requiredPermission", () => {
  it("maps the family areas to their permissions", () => {
    expect(requiredPermission("/parent/students")).toBe("family.parent");
    expect(requiredPermission("/parent/students/abc?tab=1")).toBe(
      "family.parent",
    );
    expect(requiredPermission("/dashboard/settings/family")).toBe(
      "family.student",
    );
  });

  it("leaves other pages to the role guard", () => {
    expect(requiredPermission("/parent")).toBeNull();
    expect(requiredPermission("/parent/studentsx")).toBeNull();
    expect(requiredPermission("/dashboard/settings")).toBeNull();
    expect(requiredPermission("/family/invite")).toBeNull();
  });
});

describe("permissionMayOpen", () => {
  it("lets a parent with family.parent open the parent family pages", () => {
    expect(permissionMayOpen(["family.parent"], "/parent/students/x")).toBe(
      true,
    );
    expect(permissionMayOpen(["billing.manage"], "/parent/students")).toBe(
      false,
    );
  });

  it("keeps the permissions apart", () => {
    expect(
      permissionMayOpen(["family.parent"], "/dashboard/settings/family"),
    ).toBe(false);
    expect(permissionMayOpen(["family.student"], "/parent/students")).toBe(
      false,
    );
    expect(
      permissionMayOpen(["family.student"], "/dashboard/settings/family"),
    ).toBe(true);
  });
});

describe("family routes in the role guard", () => {
  const parent = {
    state: "valid" as const,
    roles: ["parent"],
    onboardingRequired: false,
  };
  const student = { ...parent, roles: ["student"] };

  it("sends signed-out visitors on parent pages to login with next", () => {
    expect(decideRoute("/parent/students", "", { state: "none" })).toEqual({
      action: "redirect",
      to: "/login?next=%2Fparent%2Fstudents",
    });
  });

  it("keeps students out of the parent area and parents out of student settings", () => {
    expect(decideRoute("/parent/students", "", student)).toEqual({
      action: "redirect",
      to: "/dashboard",
    });
    expect(decideRoute("/dashboard/settings/family", "", parent)).toEqual({
      action: "redirect",
      to: "/parent",
    });
  });

  it("does not guard the invite accept page, which handles sign in itself", () => {
    expect(decideRoute("/family/invite", "", { state: "none" })).toEqual({
      action: "next",
    });
    expect(roleMayOpen(["parent"], "/family/invite")).toBe(true);
  });
});

describe("family navigation", () => {
  const ids = (role: "parent" | "student", permissions: string[]) =>
    filterNavigation(navByRole[role], { permissions, entitlements: [] })
      .sections.flatMap((s) => s.items)
      .map((i) => i.id);

  it("shows My students only with family.parent", () => {
    expect(ids("parent", ["family.parent"])).toContain("students");
    expect(ids("parent", [])).not.toContain("students");
  });

  it("shows Family only with family.student", () => {
    expect(ids("student", ["family.student"])).toContain("family");
    expect(ids("student", [])).not.toContain("family");
  });
});
