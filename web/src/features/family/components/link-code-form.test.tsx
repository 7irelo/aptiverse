import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/fetcher";
import type { LinkView } from "@/lib/api/generated/model";

import { formatLinkCodeInput, normalizeLinkCode } from "../lib/link-code";
import { LinkCodeForm } from "./link-code-form";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const link: LinkView = {
  linkId: "11111111-1111-4111-8111-111111111111",
  parentUserId: "22222222-2222-4222-8222-222222222222",
  studentUserId: "33333333-3333-4333-8333-333333333333",
  relationship: "mother",
  method: "link_code",
  linkedAt: "2026-10-28T08:00:00Z",
  sharing: {
    academics: true,
    practice: true,
    goals: true,
    tutorActivity: false,
  },
};

async function fill(code: string, relationship = "mother") {
  const user = userEvent.setup({
    advanceTimers: (ms) => {
      if (vi.isFakeTimers()) vi.advanceTimersByTime(ms);
    },
  });
  await user.type(screen.getByLabelText("Code from your child"), code);
  await user.selectOptions(
    screen.getByLabelText("You are their"),
    relationship,
  );
  await user.click(screen.getByRole("button", { name: "Link with code" }));
  return user;
}

afterEach(() => {
  vi.useRealTimers();
});

describe("link code helpers", () => {
  it("groups what the parent types as XXXX-XXXX-XXXX", () => {
    expect(formatLinkCodeInput("7k3q9xwm2hcd")).toBe("7K3Q-9XWM-2HCD");
    expect(formatLinkCodeInput("7K3Q 9X")).toBe("7K3Q-9X");
    expect(formatLinkCodeInput("7K3Q-9XWM-2HCD-EXTRA")).toBe("7K3Q-9XWM-2HCD");
  });

  it("folds look-alikes and rejects malformed codes", () => {
    expect(normalizeLinkCode("oil0-9xwm-2hcd")).toBe("0110-9XWM-2HCD");
    expect(normalizeLinkCode("7K3Q-9XWM")).toBeNull();
    expect(normalizeLinkCode("7K3Q-9XWM-2HCU")).toBeNull();
  });
});

describe("LinkCodeForm", () => {
  it("formats the code while typing and sends the normalised code", async () => {
    const redeem = vi.fn().mockResolvedValue(link);
    const onLinked = vi.fn();
    render(<LinkCodeForm redeem={redeem} onLinked={onLinked} />);

    await fill("7k3q9xwm2hcd", "guardian");

    expect(screen.getByLabelText("Code from your child")).toHaveValue(
      "7K3Q-9XWM-2HCD",
    );
    expect(redeem).toHaveBeenCalledWith({
      code: "7K3Q-9XWM-2HCD",
      relationship: "guardian",
    });
    expect(onLinked).toHaveBeenCalledWith(link);
  });

  it("stops a short code and a missing relationship before calling the API", async () => {
    const redeem = vi.fn();
    render(<LinkCodeForm redeem={redeem} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Code from your child"), "7K3Q");
    await user.click(screen.getByRole("button", { name: "Link with code" }));

    expect(
      await screen.findByText(/Enter the 12 character code/),
    ).toBeInTheDocument();
    expect(screen.getByText("Choose how you are related.")).toBeInTheDocument();
    expect(redeem).not.toHaveBeenCalled();
  });

  it("shows a wrong code next to the field", async () => {
    const redeem = vi
      .fn()
      .mockRejectedValue(
        new ApiError(404, { code: "family.link_code_invalid" }, "/x"),
      );
    render(<LinkCodeForm redeem={redeem} />);
    await fill("7K3Q9XWM2HCD");

    expect(
      await screen.findByText(
        "That code is not valid. Check it with your child and try again.",
      ),
    ).toBeInTheDocument();
  });

  it("explains an expired code", async () => {
    const redeem = vi
      .fn()
      .mockRejectedValue(
        new ApiError(410, { code: "family.link_code_expired" }, "/x"),
      );
    render(<LinkCodeForm redeem={redeem} />);
    await fill("7K3Q9XWM2HCD");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "That code has expired. Ask your child for a new one.",
    );
  });

  it("blocks the form for the Retry-After time on 429 and then lets the parent try again", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const redeem = vi
      .fn()
      .mockRejectedValue(
        new ApiError(429, { code: "family.too_many_attempts" }, "/x", 90),
      );
    render(<LinkCodeForm redeem={redeem} />);
    await fill("7K3Q9XWM2HCD");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "try again in 2 minutes",
    );
    const button = screen.getByRole("button", { name: "Link with code" });
    expect(button).toBeDisabled();

    await act(async () => {
      vi.advanceTimersByTime(45_000);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("45 seconds");

    await act(async () => {
      vi.advanceTimersByTime(46_000);
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(button).toBeEnabled();
  });
});
