import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/fetcher";
import type { LinkView } from "@/lib/api/generated/model";

import { PENDING_INVITE_KEY, readInviteToken } from "../lib/invite-token";
import { AcceptInvite } from "./accept-invite";

const TOKEN = "Qm9vZ2llLXRva2VuLWZvci10ZXN0aW5nLW9ubHktMTIzNDU2Nzg5";

const link = {
  linkId: "11111111-1111-4111-8111-111111111111",
} as LinkView;

function visit(url: string) {
  window.history.replaceState(null, "", url);
}

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  visit("/");
});

describe("readInviteToken", () => {
  it("reads the fragment first, then the query", () => {
    expect(readInviteToken({ hash: `#token=${TOKEN}`, search: "" })).toBe(
      TOKEN,
    );
    expect(readInviteToken({ hash: `#${TOKEN}`, search: "" })).toBe(TOKEN);
    expect(readInviteToken({ hash: "", search: `?token=${TOKEN}` })).toBe(
      TOKEN,
    );
  });

  it("ignores junk", () => {
    expect(readInviteToken({ hash: "#token=short", search: "" })).toBeNull();
    expect(
      readInviteToken({ hash: "", search: "?token=<script>alert(1)</script>" }),
    ).toBeNull();
  });
});

describe("AcceptInvite", () => {
  it("strips a query token from the URL and POSTs it in the body", async () => {
    visit(`/family/invite?token=${TOKEN}`);
    const accept = vi.fn().mockResolvedValue(link);
    render(<AcceptInvite signedIn canAccept accept={accept} />);

    const button = await screen.findByRole("button", {
      name: "Accept and link",
    });
    expect(window.location.pathname).toBe("/family/invite");
    expect(window.location.search).toBe("");
    expect(window.location.hash).toBe("");

    await userEvent.click(button);
    expect(accept).toHaveBeenCalledWith({
      token: TOKEN,
      sharing: {
        academics: true,
        practice: true,
        goals: true,
        tutorActivity: false,
      },
    });
    expect(
      await screen.findByRole("heading", { name: "You are linked" }),
    ).toBeInTheDocument();
    expect(window.sessionStorage.getItem(PENDING_INVITE_KEY)).toBeNull();
  });

  it("strips a fragment token and sends the sharing the student picked", async () => {
    visit(`/family/invite#token=${TOKEN}`);
    const accept = vi.fn().mockResolvedValue(link);
    render(<AcceptInvite signedIn canAccept accept={accept} />);

    await userEvent.click(
      await screen.findByRole("switch", { name: /AI tutor use/ }),
    );
    expect(window.location.hash).toBe("");
    await userEvent.click(
      screen.getByRole("button", { name: "Accept and link" }),
    );
    expect(accept).toHaveBeenCalledWith(
      expect.objectContaining({
        token: TOKEN,
        sharing: expect.objectContaining({ tutorActivity: true }),
      }),
    );
  });

  it("keeps the token through sign in and returns to a clean URL", async () => {
    visit(`/family/invite?token=${TOKEN}`);
    const accept = vi.fn();
    const { unmount } = render(
      <AcceptInvite signedIn={false} canAccept={false} accept={accept} />,
    );

    const signIn = await screen.findByRole("link", { name: "Sign in" });
    expect(signIn).toHaveAttribute("href", "/login?next=%2Ffamily%2Finvite");
    expect(signIn.getAttribute("href")).not.toContain(TOKEN);
    expect(window.location.search).toBe("");
    expect(accept).not.toHaveBeenCalled();
    unmount();

    // Back from the login page: no token in the URL, but the tab kept it.
    const acceptLater = vi.fn().mockResolvedValue(link);
    render(<AcceptInvite signedIn canAccept accept={acceptLater} />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Accept and link" }),
    );
    expect(acceptLater).toHaveBeenCalledWith(
      expect.objectContaining({ token: TOKEN }),
    );
  });

  it("explains an expired invite and forgets the token", async () => {
    visit(`/family/invite?token=${TOKEN}`);
    const accept = vi
      .fn()
      .mockRejectedValue(
        new ApiError(410, { code: "family.invite_expired" }, "/x"),
      );
    render(<AcceptInvite signedIn canAccept accept={accept} />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Accept and link" }),
    );

    expect(
      await screen.findByText(
        "This invite has expired. Ask your parent to send a new one.",
      ),
    ).toBeInTheDocument();
    expect(window.sessionStorage.getItem(PENDING_INVITE_KEY)).toBeNull();
  });

  it("says when the link has no token", async () => {
    visit("/family/invite");
    render(<AcceptInvite signedIn canAccept accept={vi.fn()} />);
    expect(
      await screen.findByRole("heading", {
        name: "This invite link is not complete",
      }),
    ).toBeInTheDocument();
  });

  it("tells a parent account it cannot accept", async () => {
    visit(`/family/invite?token=${TOKEN}`);
    const accept = vi.fn();
    render(<AcceptInvite signedIn canAccept={false} accept={accept} />);
    expect(
      await screen.findByRole("heading", {
        name: "This invite is for a student",
      }),
    ).toBeInTheDocument();
    expect(window.location.search).toBe("");
    expect(accept).not.toHaveBeenCalled();
  });
});
