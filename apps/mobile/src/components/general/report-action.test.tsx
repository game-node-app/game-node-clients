// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReportDetailDto } from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import ReportHandleConfirmModal from "../../../../admin/src/components/report/modal/ReportHandleConfirmModal";

const mocks = vi.hoisted(() => ({
  handleReport: vi.fn(),
  session: { data: null as unknown, isPending: false },
  notifications: { show: vi.fn() },
}));

vi.mock("@repo/wrapper/server", async () => ({
  ...(await vi.importActual<typeof import("@repo/wrapper/server")>(
    "@repo/wrapper/server",
  )),
  ReportService: { reportControllerHandleV1: mocks.handleReport },
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => mocks.session },
}));

vi.mock("@mantine/notifications", () => ({
  notifications: mocks.notifications,
}));

beforeEach(() => {
  setupDom();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion"),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  mocks.handleReport.mockReset().mockResolvedValue(undefined);
  mocks.notifications.show.mockReset();
  signedInAs("mod");
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function signedInAs(role: string | null) {
  mocks.session = {
    data: { user: { id: "staff-1", role } },
    isPending: false,
  };
}

function renderModal({
  sourceType = ReportDetailDto.sourceType.REVIEW,
}: {
  sourceType?: ReportDetailDto.sourceType;
} = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const onClose = vi.fn();

  render(
    <MantineProvider theme={{ respectReducedMotion: true }}>
      <QueryClientProvider client={queryClient}>
        <ReportHandleConfirmModal
          reportId={42}
          sourceType={sourceType}
          opened
          onClose={onClose}
        />
      </QueryClientProvider>
    </MantineProvider>,
  );

  return { invalidate, onClose };
}

function confirmButton() {
  return screen.getByRole("button", { name: "Confirm" });
}

function selectOption(label: string | RegExp) {
  fireEvent.click(screen.getByRole("radio", { name: label }));
}

describe("ReportHandleConfirmModal", () => {
  it("keeps Confirm disabled until both choices are made", () => {
    renderModal();

    expect((confirmButton() as HTMLButtonElement).disabled).toBe(true);

    selectOption("Keep the content");
    expect((confirmButton() as HTMLButtonElement).disabled).toBe(true);

    selectOption("No action against the author");
    expect((confirmButton() as HTMLButtonElement).disabled).toBe(false);
  });

  it("sends exactly the selected content and author actions", async () => {
    renderModal();

    selectOption("Keep the content");
    selectOption("Alert the author");
    fireEvent.click(confirmButton());

    await waitFor(() =>
      expect(mocks.handleReport).toHaveBeenCalledWith(42, {
        contentAction: "keep",
        userAction: "alert",
      }),
    );
  });

  it("clears only the chosen profile parts and sends the staff message", async () => {
    renderModal({ sourceType: ReportDetailDto.sourceType.PROFILE });

    selectOption("Clear parts of the profile");
    selectOption("Alert the author");
    expect((confirmButton() as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("checkbox", { name: "Bio" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Banner" }));
    fireEvent.change(screen.getByLabelText("Message to the author"), {
      target: { value: " Your bio broke the rules. " },
    });
    fireEvent.click(confirmButton());

    await waitFor(() =>
      expect(mocks.handleReport).toHaveBeenCalledWith(42, {
        contentAction: "remove",
        userAction: "alert",
        profileFields: ["bio", "banner"],
        authorMessage: "Your bio broke the rules.",
      }),
    );
  });

  it("drops the message when the decision becomes a dismissal", async () => {
    renderModal();

    selectOption("Keep the content");
    selectOption("Alert the author");
    fireEvent.change(screen.getByLabelText("Message to the author"), {
      target: { value: "Not sent" },
    });
    selectOption("No action against the author");
    expect(screen.queryByLabelText("Message to the author")).toBeNull();
    fireEvent.click(confirmButton());

    await waitFor(() =>
      expect(mocks.handleReport).toHaveBeenCalledWith(42, {
        contentAction: "keep",
        userAction: "none",
      }),
    );
  });

  it("reserves bans for admins", () => {
    renderModal();

    expect(
      (
        screen.getByRole("radio", {
          name: "Ban the author",
        }) as HTMLInputElement
      ).disabled,
    ).toBe(true);
    expect(screen.getByText("Only admins can issue bans.")).toBeTruthy();

    cleanup();
    signedInAs("admin");

    renderModal();

    expect(
      (
        screen.getByRole("radio", {
          name: "Ban the author",
        }) as HTMLInputElement
      ).disabled,
    ).toBe(false);
    expect(screen.queryByText("Only admins can issue bans.")).toBeNull();
  });

  it("invalidates the queue and the detail after a successful decision", async () => {
    const { invalidate } = renderModal();

    selectOption("Remove the content");
    selectOption("Suspend the author for 14 days");
    fireEvent.click(confirmButton());

    await waitFor(() =>
      expect(mocks.handleReport).toHaveBeenCalledWith(42, {
        contentAction: "remove",
        userAction: "suspend",
      }),
    );
    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["reports"] }),
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["report"] });
  });

  it("invalidates the queue and the detail after a failed decision", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.handleReport.mockRejectedValueOnce(new Error("Already closed"));
    const { invalidate } = renderModal();

    selectOption("Keep the content");
    selectOption("Alert the author");
    fireEvent.click(confirmButton());

    await waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["reports"] }),
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["report"] });
    expect(mocks.notifications.show).toHaveBeenCalledWith(
      expect.objectContaining({ color: "red" }),
    );
  });
});
