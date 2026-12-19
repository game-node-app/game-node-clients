// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UserRoleBadge } from "@repo/ui";

const roleMessages: Record<string, string> = {
  "userRoles.badge.ariaLabel": "{{role}}. View role details.",
  "userRoles.admin.label": "Administrator",
  "userRoles.admin.description": "Manages GameNode and its community.",
  "userRoles.mod.label": "Moderator",
  "userRoles.mod.description":
    "Handles reports and helps keep the community safe.",
  "userRoles.editor.label": "Editor",
  "userRoles.editor.description": "Curates blog content and achievements.",
};

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      (roleMessages[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
        String(values?.[name] ?? ""),
      ),
  }),
}));

let isMobile = false;

beforeEach(() => {
  isMobile = false;
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: isMobile,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

function renderBadge(roles?: readonly string[] | null) {
  return render(
    <MantineProvider>
      <UserRoleBadge roles={roles} />
    </MantineProvider>,
  );
}

describe("UserRoleBadge", () => {
  it.each([
    ["admin", "Administrator"],
    ["mod", "Moderator"],
    ["editor", "Editor"],
  ] as const)(
    "renders an icon-only button for the %s role",
    (role, label) => {
      renderBadge([role]);

      const badge = screen.getByTestId("user-role-badge");
      expect(badge.tagName).toBe("BUTTON");
      expect(badge.getAttribute("data-role")).toBe(role);
      expect(badge.getAttribute("aria-label")).toBe(
        `${label}. View role details.`,
      );
      expect(badge.textContent).toBe("");
    },
  );

  it.each([
    [["user"]],
    [["unknown"]],
    [["user", "unknown"]],
    [[]],
    [undefined],
    [null],
  ])("renders nothing for roles %j", (roles) => {
    renderBadge(roles);

    expect(screen.queryByTestId("user-role-badge")).toBeNull();
  });

  it("shows only the highest staff role", () => {
    const { rerender } = renderBadge(["editor", "mod", "admin"]);

    expect(
      screen.getByTestId("user-role-badge").getAttribute("data-role"),
    ).toBe("admin");

    rerender(
      <MantineProvider>
        <UserRoleBadge roles={["editor", "mod", "user", "unknown"]} />
      </MantineProvider>,
    );
    expect(
      screen.getByTestId("user-role-badge").getAttribute("data-role"),
    ).toBe("mod");

    rerender(
      <MantineProvider>
        <UserRoleBadge roles={["editor", "user"]} />
      </MantineProvider>,
    );
    expect(
      screen.getByTestId("user-role-badge").getAttribute("data-role"),
    ).toBe("editor");
  });

  it("opens a hover card with the role name and description on desktop", async () => {
    isMobile = false;
    renderBadge(["admin"]);

    fireEvent.mouseEnter(screen.getByTestId("user-role-badge"));

    await waitFor(() =>
      expect(screen.getByText("Administrator")).toBeTruthy(),
    );
    expect(
      screen.getByText("Manages GameNode and its community."),
    ).toBeTruthy();
  });

  it("describes the editor role in the hover card", async () => {
    isMobile = false;
    renderBadge(["editor"]);

    fireEvent.mouseEnter(screen.getByTestId("user-role-badge"));

    await waitFor(() => expect(screen.getByText("Editor")).toBeTruthy());
    expect(
      screen.getByText("Curates blog content and achievements."),
    ).toBeTruthy();
  });

  it("opens a popover with the role name and description on mobile", async () => {
    isMobile = true;
    renderBadge(["mod"]);

    fireEvent.click(screen.getByTestId("user-role-badge"));

    await waitFor(() => expect(screen.getByText("Moderator")).toBeTruthy());
    expect(
      screen.getByText("Handles reports and helps keep the community safe."),
    ).toBeTruthy();
  });

  it("closes the desktop info when the pointer leaves or Escape is pressed", async () => {
    isMobile = false;
    renderBadge(["admin"]);
    const badge = screen.getByTestId("user-role-badge");

    fireEvent.mouseEnter(badge);
    await waitFor(() => expect(screen.getByText("Administrator")).toBeTruthy());
    expect(badge.getAttribute("aria-expanded")).toBe("true");

    fireEvent.mouseLeave(badge);
    await waitFor(() => expect(badge.getAttribute("aria-expanded")).toBe("false"));

    fireEvent.mouseEnter(badge);
    await waitFor(() => expect(screen.getByText("Administrator")).toBeTruthy());
    fireEvent.keyDown(document.body, { key: "Escape" });
    await waitFor(() => expect(badge.getAttribute("aria-expanded")).toBe("false"));
  });

  it("keeps the desktop info open while the pointer moves into the dropdown", async () => {
    isMobile = false;
    renderBadge(["admin"]);
    const badge = screen.getByTestId("user-role-badge");

    fireEvent.mouseEnter(badge);
    await waitFor(() => expect(screen.getByText("Administrator")).toBeTruthy());

    const card = screen.getByTestId("user-role-card");
    fireEvent.mouseLeave(badge);
    fireEvent.mouseEnter(card);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(badge.getAttribute("aria-expanded")).toBe("true");

    fireEvent.mouseLeave(card);
    await waitFor(() =>
      expect(badge.getAttribute("aria-expanded")).toBe("false"),
    );
  });

  it("forwards a tab index to the trigger button", () => {
    render(
      <MantineProvider>
        <UserRoleBadge roles={["admin"]} tabIndex={-1} />
      </MantineProvider>,
    );

    expect(screen.getByTestId("user-role-badge").getAttribute("tabindex")).toBe(
      "-1",
    );
  });

  it("opens and closes the desktop info from the keyboard", async () => {
    isMobile = false;
    renderBadge(["admin"]);
    const badge = screen.getByTestId("user-role-badge");

    badge.focus();
    expect(document.activeElement).toBe(badge);
    expect(badge.getAttribute("aria-expanded")).toBe("false");

    fireEvent.keyDown(badge, { key: "Enter" });
    await waitFor(() => expect(screen.getByText("Administrator")).toBeTruthy());
    expect(badge.getAttribute("aria-expanded")).toBe("true");

    fireEvent.keyDown(badge, { key: "Escape" });
    await waitFor(() => expect(badge.getAttribute("aria-expanded")).toBe("false"));

    fireEvent.keyDown(badge, { key: " " });
    await waitFor(() => expect(screen.getByText("Administrator")).toBeTruthy());
    expect(badge.getAttribute("aria-expanded")).toBe("true");

    fireEvent.blur(badge);
    await waitFor(() => expect(badge.getAttribute("aria-expanded")).toBe("false"));
    await waitFor(() =>
      expect(screen.queryByText("Administrator")).toBeNull(),
    );
  });
});
