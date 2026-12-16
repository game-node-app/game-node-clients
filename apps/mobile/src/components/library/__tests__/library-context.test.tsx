// @vitest-environment jsdom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HotkeyManager } from "@tanstack/react-hotkeys";
import {
  CollectionsEntriesService,
  LibraryView,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import {
  LibraryProvider,
  useLibrary,
} from "../../../../../../packages/ui/src/components/library/context/LibraryContext";

vi.mock(
  "../../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "owner-1" }),
);

const push = vi.fn(
  async (
    _url: string,
    _options?: { replace?: boolean; shallow?: boolean; scroll?: boolean },
  ) => {},
);

function Probe() {
  const {
    ownerId,
    scope,
    isOwner,
    query,
    breakpoint,
    selectedCount,
    selection,
  } = useLibrary();
  return (
    <div data-testid="probe">
      {JSON.stringify({
        ownerId,
        scope,
        isOwner,
        breakpoint,
        status: query.status,
        layout: query.layout,
        view: query.view,
        selectedCount,
        allMatching: selection.allMatching,
      })}
    </div>
  );
}

function createWrapper(query: string, pathname = "/library/owner-1") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = {
    pathname,
    asPath: `${pathname}${query.length > 0 ? `?${query}` : ""}`,
    query: new URLSearchParams(query),
    back: vi.fn(),
    push,
  };

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <UIProvider hooks={{ useRouter: () => router }}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </UIProvider>
    );
  };
}

beforeEach(() => {
  push.mockClear();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 5 });
});

afterEach(() => {
  cleanup();
  if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  vi.restoreAllMocks();
  HotkeyManager.resetInstance();
});

it("applies the default saved view when the own library opens without parameters", async () => {
  const defaultView = {
    id: "view-1",
    name: "Para o Steam Deck",
    query: "status=playing&layout=table",
    showInSidebar: true,
    isDefault: true,
    position: 0,
  } as LibraryView;
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([defaultView]);

  render(
    <LibraryProvider ownerId="owner-1">
      <Probe />
    </LibraryProvider>,
    { wrapper: createWrapper("") },
  );

  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  expect(push.mock.calls[0][0]).toBe(
    "/library/owner-1?status=playing&layout=table&view=view-1",
  );
  expect(push.mock.calls[0][1]).toEqual({
    replace: true,
    shallow: true,
    scroll: false,
  });

  await waitFor(() =>
    expect(screen.getByTestId("probe").textContent).toContain(
      '"view":"view-1"',
    ),
  );
  const probe = JSON.parse(screen.getByTestId("probe").textContent!);
  expect(probe.ownerId).toBe("owner-1");
  expect(probe.isOwner).toBe(true);
  expect(probe.scope).toBe("library");
  expect(probe.breakpoint).toBe("desktop");
  expect(probe.status).toEqual(["playing"]);
  expect(probe.layout).toBe("table");
  expect(probe.selectedCount).toBe(0);
  expect(probe.allMatching).toBe(false);
});

it("does not apply a view when the library opens with parameters", async () => {
  const defaultView = {
    id: "view-1",
    name: "Default",
    query: "status=playing",
    showInSidebar: true,
    isDefault: true,
    position: 0,
  } as LibraryView;
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([defaultView]);

  const Wrapper = createWrapper("status=finished");

  render(
    <LibraryProvider ownerId="owner-1">
      <Probe />
    </LibraryProvider>,
    { wrapper: Wrapper },
  );

  await act(async () => {
    await Promise.resolve();
  });
  expect(push).not.toHaveBeenCalled();
  const probe = JSON.parse(screen.getByTestId("probe").textContent!);
  expect(probe.status).toEqual(["finished"]);
});

function PanelHost() {
  const { panelEntry, openPanel } = useLibrary();

  return (
    <>
      <button
        type="button"
        onClick={() => openPanel({ id: "entry-1" } as never)}
      >
        Abrir painel
      </button>
      <div data-testid="panel-entry">{panelEntry?.id ?? ""}</div>
    </>
  );
}

it("opens the quick-edit panel and closes it with Escape", async () => {
  render(
    <LibraryProvider ownerId="owner-1">
      <PanelHost />
    </LibraryProvider>,
    { wrapper: createWrapper("") },
  );

  fireEvent.click(screen.getByRole("button", { name: "Abrir painel" }));
  expect(screen.getByTestId("panel-entry").textContent).toBe("entry-1");

  fireEvent.keyDown(document, { key: "Escape" });

  await waitFor(() =>
    expect(screen.getByTestId("panel-entry").textContent).toBe(""),
  );
});

it("yields Escape to a focused dialog or menu before closing the panel", async () => {
  render(
    <LibraryProvider ownerId="owner-1">
      <PanelHost />
    </LibraryProvider>,
    { wrapper: createWrapper("") },
  );

  fireEvent.click(screen.getByRole("button", { name: "Abrir painel" }));
  expect(screen.getByTestId("panel-entry").textContent).toBe("entry-1");

  const dialog = document.createElement("div");
  dialog.setAttribute("role", "dialog");
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "OK";
  dialog.append(button);
  document.body.append(dialog);

  try {
    button.focus();
    expect(document.activeElement).toBe(button);

    fireEvent.keyDown(button, { key: "Escape" });
    expect(screen.getByTestId("panel-entry").textContent).toBe("entry-1");
  } finally {
    dialog.remove();
  }

  fireEvent.keyDown(document, { key: "Escape" });

  await waitFor(() =>
    expect(screen.getByTestId("panel-entry").textContent).toBe(""),
  );
});
