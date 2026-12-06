// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  ApiError,
  CollectionsEntriesService,
  LibraryView,
  LibraryViewsService,
} from "@repo/wrapper/server";
import { setupDom } from "@/components/mcp/testUtils";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { LibraryProvider } from "../../../../../../packages/ui/src/components/library/context/LibraryContext";
import { LibrarySaveViewModal } from "../../../../../../packages/ui/src/components/library/filters/LibrarySaveViewModal";
import { createLibraryQuery } from "../../../../../../packages/ui/src/components/library/state/libraryQuery";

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

function makeView(overrides: Partial<LibraryView> = {}): LibraryView {
  return {
    id: "view-1",
    name: "PC",
    query: "status=playing",
    showInSidebar: true,
    isDefault: false,
    position: 0,
    libraryUserId: "owner-1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    library: {} as never,
    ...overrides,
  };
}

function renderModal(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const router = {
    pathname: "/library/owner-1",
    asPath: "/library/owner-1",
    query: new URLSearchParams(""),
    back: vi.fn(),
    push,
  };

  render(
    <UIProvider hooks={{ useRouter: () => router }}>
      <QueryClientProvider client={client}>
        <I18nProvider language="pt-BR">
          <MantineProvider
            theme={DEFAULT_MANTINE_THEME}
            forceColorScheme="dark"
          >
            <LibraryProvider ownerId="owner-1">{ui}</LibraryProvider>
          </MantineProvider>
        </I18nProvider>
      </QueryClientProvider>
    </UIProvider>,
  );
}

beforeEach(() => {
  setupDom();
  push.mockClear();
  vi.spyOn(
    CollectionsEntriesService,
    "librarySummaryControllerFindSummaryV1",
  ).mockResolvedValue({ total: 12 });
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerFindOwnV1",
  ).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("creates the view with the sanitized query and marks it active", async () => {
  const createSpy = vi
    .spyOn(LibraryViewsService, "libraryViewsControllerCreateV1")
    .mockResolvedValue(makeView());
  const onSaved = vi.fn();

  renderModal(
    <LibrarySaveViewModal
      opened
      onClose={vi.fn()}
      onSaved={onSaved}
      query={{
        ...createLibraryQuery(),
        status: ["playing"],
        view: "old-view",
        tab: "collections",
      }}
    />,
  );

  const nameInput = screen.getByLabelText("Nome");
  fireEvent.change(nameInput, { target: { value: "PC · 10 h ou mais" } });
  fireEvent.click(
    document.querySelector('[data-slot="library-save-view-submit"]')!,
  );

  await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
  expect(createSpy).toHaveBeenCalledWith({
    name: "PC · 10 h ou mais",
    query: "status=playing",
    showInSidebar: true,
    isDefault: false,
  });
  await waitFor(() =>
    expect(push).toHaveBeenCalledWith(
      "/library/owner-1?status=playing&view=view-1",
      { replace: true, shallow: true, scroll: false },
    ),
  );
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(makeView()));
});

it("applies the created view when the caller does not handle it", async () => {
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerCreateV1",
  ).mockResolvedValue(makeView());

  renderModal(
    <LibrarySaveViewModal
      opened
      onClose={vi.fn()}
      query={{ ...createLibraryQuery(), status: ["playing"] }}
    />,
  );

  fireEvent.change(screen.getByLabelText("Nome"), {
    target: { value: "Jogando" },
  });
  fireEvent.click(
    document.querySelector('[data-slot="library-save-view-submit"]')!,
  );

  await waitFor(() =>
    expect(push).toHaveBeenCalledWith(
      "/library/owner-1?status=playing&view=view-1",
      { replace: true, shallow: true, scroll: false },
    ),
  );
});

it("keeps the dialog open and shows the server error on 400", async () => {
  const limitError = new ApiError(
    {} as never,
    {
      url: "",
      status: 400,
      statusText: "Bad Request",
      body: { message: "View limit reached" },
    } as never,
    "View limit reached",
  );
  vi.spyOn(
    LibraryViewsService,
    "libraryViewsControllerCreateV1",
  ).mockRejectedValue(limitError);

  renderModal(
    <LibrarySaveViewModal
      opened
      onClose={vi.fn()}
      query={{ ...createLibraryQuery(), status: ["playing"] }}
    />,
  );

  fireEvent.change(screen.getByLabelText("Nome"), {
    target: { value: "PC" },
  });
  fireEvent.click(
    document.querySelector('[data-slot="library-save-view-submit"]')!,
  );

  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent("View limit reached"),
  );
  expect(
    document.querySelector('[data-slot="library-save-view-modal"]'),
  ).not.toBeNull();
  expect(push).not.toHaveBeenCalled();
});

it("renames a view and replaces its query with the current state", async () => {
  const view = makeView({
    name: "Antiga",
    query: "platformIds=6&layout=table",
  });
  const updateSpy = vi
    .spyOn(LibraryViewsService, "libraryViewsControllerUpdateV1")
    .mockResolvedValue(makeView({ name: "Nova", query: "status=finished" }));

  renderModal(
    <LibrarySaveViewModal
      opened
      onClose={vi.fn()}
      view={view}
      query={{ ...createLibraryQuery(), status: ["finished"] }}
    />,
  );

  expect((screen.getByLabelText("Nome") as HTMLInputElement).value).toBe(
    "Antiga",
  );
  fireEvent.change(screen.getByLabelText("Nome"), {
    target: { value: "Nova" },
  });
  fireEvent.click(screen.getByRole("switch", { name: /Atualizar/ }));
  fireEvent.click(
    document.querySelector('[data-slot="library-save-view-submit"]')!,
  );

  await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
  expect(updateSpy).toHaveBeenCalledWith("view-1", {
    name: "Nova",
    showInSidebar: true,
    isDefault: false,
    query: "status=finished",
  });
});
