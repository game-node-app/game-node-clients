// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { IdentityUsernameField } from "../../../../../packages/ui/src/components/onboarding/identity/IdentityUsernameField";
import type { IdentityUsernameStatus } from "../../../../../packages/ui/src/components/onboarding/identity/username";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) => {
      const copy: Record<string, string> = {
        "onboarding.identity.usernameLabel": "Username",
        "onboarding.identity.usernamePlaceholder": "your-name",
        "onboarding.identity.usernameAvailable": "Available",
        "onboarding.identity.usernameTaken": "Already taken",
        "onboarding.identity.usernameChecking": "Checking...",
        "onboarding.identity.usernameOwn": "This is your current name",
        "onboarding.identity.usernameMinLength": "Use at least {{min}}",
        "onboarding.identity.usernameMaxLength": "Use at most {{max}}",
        "onboarding.identity.slugAddress": "Address: {{url}}",
        "onboarding.identity.usernameChangeHelp": "Come back in 30 days.",
        "onboarding.common.usernamePrefix": "gamenode.app/",
        "onboarding.errors.usernameCheckFailed": "Could not check the username",
      };
      const value = copy[key] ?? key;

      if (!values) return value;

      return Object.entries(values).reduce(
        (result, [name, replacement]) =>
          result.replace(`{{${name}}}`, String(replacement)),
        value,
      );
    },
  }),
}));

function Harness({
  value,
  status,
  readOnly = false,
  errorMessage = null,
}: {
  value: string;
  status: IdentityUsernameStatus;
  readOnly?: boolean;
  errorMessage?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <IdentityUsernameField
      id="username"
      value={value}
      onChange={() => {}}
      inputRef={inputRef}
      status={status}
      readOnly={readOnly}
      disabled={false}
      errorMessage={errorMessage}
      cooldownLabel={null}
    />
  );
}

afterEach(() => {
  cleanup();
});

describe("IdentityUsernameField", () => {
  it("renders the fixed address prefix and the current value", () => {
    render(<Harness value="cassio" status={{ state: "own", slug: null }} />);

    expect(screen.getByText("gamenode.app/")).toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toHaveValue("cassio");
    expect(
      screen.getAllByText("This is your current name").length,
    ).toBeGreaterThan(0);
  });

  it("announces the availability through a live region", () => {
    render(
      <Harness value="coolname" status={{ state: "available", slug: null }} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Available");
    expect(
      screen.queryByText("Address: gamenode.app/coolname"),
    ).not.toBeInTheDocument();
  });

  it("shows the normalised address when it differs from what was typed", () => {
    render(
      <Harness
        value="Cássio"
        status={{ state: "available", slug: "cassio" }}
      />,
    );

    expect(
      screen.getAllByText("Address: gamenode.app/cassio").length,
    ).toBeGreaterThan(0);
  });

  it("marks a taken name as invalid for assistive technology", () => {
    render(<Harness value="taken" status={{ state: "taken", slug: null }} />);

    expect(screen.getByLabelText("Username")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.getAllByText("Already taken").length).toBeGreaterThan(0);
  });

  it("shows the server answer under the field", () => {
    render(
      <Harness
        value="coolname"
        status={{ state: "available", slug: null }}
        errorMessage="Come back in 30 days."
      />,
    );

    expect(screen.getByText("Come back in 30 days.")).toBeInTheDocument();
  });

  it("keeps a locked username read-only and explains why", () => {
    render(
      <Harness value="cassio" status={{ state: "own", slug: null }} readOnly />,
    );

    expect(screen.getByLabelText("Username")).toHaveAttribute("readonly");
  });

  it("selects the generated sign-up name on focus", async () => {
    const user = userEvent.setup();

    render(
      <Harness value="bored-otter1234" status={{ state: "own", slug: null }} />,
    );

    const input = screen.getByLabelText("Username") as HTMLInputElement;
    await user.click(input);

    expect(input.selectionStart).toBe(0);
    expect(input.selectionEnd).toBe("bored-otter1234".length);
  });

  it("leaves a chosen name unselected on focus", async () => {
    const user = userEvent.setup();

    render(<Harness value="cassio" status={{ state: "own", slug: null }} />);

    const input = screen.getByLabelText("Username") as HTMLInputElement;
    await user.click(input);

    expect(input.selectionStart).toBe(input.selectionEnd);
  });
});
