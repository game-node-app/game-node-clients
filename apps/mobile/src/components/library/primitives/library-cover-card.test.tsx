// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import type { TGameOrSearchGame } from "../../../../../../packages/ui/src/components/game/util/types";
import { LibraryVisitorCoverActions } from "../../../../../../packages/ui/src/components/library/actions/LibraryCoverQuickActions";
import { LibraryCoverCard } from "../../../../../../packages/ui/src/components/library/primitives/LibraryCoverCard";
import { LibraryTableRowShell } from "../../../../../../packages/ui/src/components/library/primitives/LibraryTableRowShell";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "pt-BR", resolvedLanguage: "pt-BR" },
  }),
}));

const GAME = {
  id: 1029,
  name: "Elden Ring",
  cover: {
    id: 1,
    url: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.jpg",
  },
} as unknown as TGameOrSearchGame;

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false } },
});

function renderCard(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
        {ui}
      </MantineProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  setupDom();
});

afterEach(() => {
  cleanup();
});

describe("LibraryCoverCard", () => {
  it("renders the default cover, title, rating, favourite and status", () => {
    const { container } = renderCard(
      <LibraryCoverCard
        game={GAME}
        status="playing"
        isFavorite
        platform="PC"
        playtimeSeconds={511200}
        rating={4.5}
      />,
    );

    expect(screen.getByText("Elden Ring")).toBeInTheDocument();
    expect(screen.getByAltText("library.cover.coverAlt")).toBeInTheDocument();
    expect(screen.getByText("library.cover.meta")).toBeInTheDocument();
    expect(screen.getByLabelText("library.cover.rating")).toBeInTheDocument();
    expect(screen.getByText("library.status.playing")).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="library-cover-favorite"]'),
    ).toBeTruthy();
    expect(
      container.querySelector('[data-slot="library-cover-card"]'),
    ).toHaveAttribute("data-size", "m");
    expect(
      container.querySelector('[data-slot="library-cover-quick-actions"]'),
    ).toBeNull();
  });

  it("shows only the platform when there is no synced playtime", () => {
    const { container } = renderCard(
      <LibraryCoverCard
        game={GAME}
        platform="PC"
        playtimeSeconds={0}
        showRating={false}
      />,
    );

    expect(container).toHaveTextContent("PC");
    expect(screen.queryByText("library.cover.noRecord")).toBeNull();
    expect(container).not.toHaveTextContent("library.cover.hours");
  });

  it("shows the quick-actions slot and checkbox only in the hover state", () => {
    const { container, rerender } = renderCard(
      <LibraryCoverCard
        game={GAME}
        quickActions={<button type="button">Status rápido</button>}
      />,
    );

    expect(
      container.querySelector('[data-slot="library-cover-quick-actions"]'),
    ).toBeNull();
    expect(
      screen.queryByRole("checkbox", { name: "library.cover.select" }),
    ).toBeNull();

    rerender(
      <QueryClientProvider client={queryClient}>
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          <LibraryCoverCard
            game={GAME}
            hovered
            quickActions={<button type="button">Status rápido</button>}
          />
        </MantineProvider>
      </QueryClientProvider>,
    );

    expect(
      container.querySelector('[data-slot="library-cover-quick-actions"]'),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Status rápido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "library.cover.select" }),
    ).toBeInTheDocument();
  });

  it("renders the selected state with the brand border and a checked box", () => {
    const onSelectedChange = vi.fn();
    const { container } = renderCard(
      <LibraryCoverCard
        game={GAME}
        selected
        onSelectedChange={onSelectedChange}
      />,
    );

    expect(
      container.querySelector('[data-slot="library-cover-card"]'),
    ).toHaveAttribute("data-selected", "true");
    expect(container.querySelector(".border-brand")).toBeTruthy();

    const checkbox = screen.getByRole("checkbox", {
      name: "library.cover.select",
    }) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);

    fireEvent.click(checkbox);
    expect(onSelectedChange).toHaveBeenCalledWith(false);
  });

  it("renders the order badge and drag grip and hides editing affordances in reorder mode", () => {
    const { container } = renderCard(
      <LibraryCoverCard
        game={GAME}
        reorder
        orderNumber={3}
        status="playing"
        isFavorite
        quickActions={<button type="button">Status rápido</button>}
      />,
    );

    const badge = container.querySelector('[data-slot="library-cover-order"]');
    expect(badge).toHaveTextContent("3");
    expect(badge).toHaveAttribute("aria-label", "library.cover.order");
    expect(
      container.querySelector('[data-slot="library-cover-drag-handle"]'),
    ).toBeTruthy();
    expect(screen.queryByText("library.status.playing")).toBeNull();
    expect(
      container.querySelector('[data-slot="library-cover-favorite"]'),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Status rápido" })).toBeNull();
  });

  it("shows the visitor's own status menu with the chevron", () => {
    renderCard(
      <LibraryCoverCard
        game={GAME}
        hovered
        visitorActions={
          <LibraryVisitorCoverActions
            status="finished"
            onStatusChange={vi.fn()}
          />
        }
      />,
    );

    const trigger = screen.getByRole("button", {
      name: "library.cover.yourStatus",
    });
    expect(trigger).toBeInTheDocument();
    expect(trigger.querySelector("svg")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "library.cover.addToLibrary" }),
    ).toBeNull();
  });

  it("changes the viewer's own status from the visitor menu", async () => {
    const onStatusChange = vi.fn();
    renderCard(
      <LibraryCoverCard
        game={GAME}
        hovered
        visitorActions={
          <LibraryVisitorCoverActions
            status="finished"
            onStatusChange={onStatusChange}
          />
        }
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "library.cover.yourStatus" }),
    );
    fireEvent.click(await screen.findByText("library.status.dropped"));

    expect(onStatusChange).toHaveBeenCalledWith("dropped");
  });

  it("keeps the visitor overlay reachable without hover", () => {
    const { container } = renderCard(
      <LibraryCoverCard
        game={GAME}
        visitorActions={
          <LibraryVisitorCoverActions
            status="finished"
            onStatusChange={vi.fn()}
          />
        }
      />,
    );

    const row = container.querySelector(
      '[data-slot="library-cover-visitor-actions"]',
    );
    expect(row?.className).toContain("group-focus-within:opacity-100");
    expect(row?.className).toContain("[@media(hover:none)]:opacity-100");
  });

  it("offers to add a game the visitor does not own", () => {
    const onAddToLibrary = vi.fn();
    renderCard(
      <LibraryCoverCard
        game={GAME}
        hovered
        visitorActions={
          <LibraryVisitorCoverActions
            status={null}
            onAddToLibrary={onAddToLibrary}
          />
        }
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "library.cover.addToLibrary" }),
    );
    expect(onAddToLibrary).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole("checkbox", { name: "library.cover.select" }),
    ).toBeNull();
  });

  it("formats ratings with exactly one locale decimal", () => {
    const { container, rerender } = renderCard(
      <LibraryCoverCard game={GAME} rating={5} />,
    );

    expect(
      container.querySelector('[data-slot="library-cover-rating"]'),
    ).toHaveTextContent("5,0");

    rerender(
      <QueryClientProvider client={queryClient}>
        <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
          <LibraryCoverCard game={GAME} rating={4.5} />
        </MantineProvider>
      </QueryClientProvider>,
    );

    expect(
      container.querySelector('[data-slot="library-cover-rating"]'),
    ).toHaveTextContent("4,5");
  });

  it("renders the mobile meta as one inline line without the platform icon", () => {
    const { container } = renderCard(
      <LibraryCoverCard
        game={GAME}
        mobile
        platform="PC"
        platformIcon={<svg data-testid="platform-icon" />}
        playtimeSeconds={511200}
        rating={4.5}
      />,
    );

    const meta = container.querySelector('[data-slot="library-cover-meta"]');
    expect(meta).toHaveTextContent("library.cover.meta");
    expect(meta).toHaveTextContent("4,5");
    expect(screen.queryByTestId("platform-icon")).toBeNull();
    expect(
      meta?.querySelector('[data-slot="library-cover-rating"] svg'),
    ).toBeTruthy();
  });

  it("moves the mobile selection checkbox to the bottom-right and hides badges and quick actions", () => {
    const { container } = renderCard(
      <LibraryCoverCard
        game={GAME}
        mobile
        selectionMode
        selected
        hovered
        status="playing"
        isFavorite
        quickActions={<button type="button">Status rápido</button>}
      />,
    );

    const box = container.querySelector('[data-slot="library-cover-select"]');
    expect(box).toBeTruthy();
    expect(box?.className).toContain("bottom-2");
    expect(box?.className).toContain("right-2");
    expect(screen.queryByText("library.status.playing")).toBeNull();
    expect(
      container.querySelector('[data-slot="library-cover-favorite"]'),
    ).toBeNull();
    expect(
      container.querySelector('[data-slot="library-cover-quick-actions"]'),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Status rápido" })).toBeNull();
  });

  it("opens the card and forwards the context menu", () => {
    const onOpen = vi.fn();
    const onContextMenu = vi.fn((event: React.MouseEvent) =>
      event.preventDefault(),
    );
    const { container } = renderCard(
      <LibraryCoverCard
        game={GAME}
        onOpen={onOpen}
        onContextMenu={onContextMenu}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "library.cover.open" }));
    expect(onOpen).toHaveBeenCalledOnce();

    fireEvent.contextMenu(
      container.querySelector('[data-slot="library-cover-image"]')!,
    );
    expect(onContextMenu).toHaveBeenCalledOnce();
  });

  it("can hide the display elements independently", () => {
    renderCard(
      <LibraryCoverCard
        game={GAME}
        status="playing"
        isFavorite
        rating={5}
        showStatus={false}
        showFavorite={false}
        showRating={false}
        showTitle={false}
        showPlaytime={false}
      />,
    );

    expect(screen.queryByText("Elden Ring")).toBeNull();
    expect(screen.queryByText("library.status.playing")).toBeNull();
    expect(screen.queryByLabelText("library.cover.rating")).toBeNull();
    expect(screen.queryByText("library.cover.hours")).toBeNull();
  });
});

describe("LibraryTableRowShell", () => {
  it("marks the selected state and calls onOpen from a plain cell", () => {
    const onOpen = vi.fn();
    const { container } = renderCard(
      <LibraryTableRowShell selected onOpen={onOpen} ariaLabel="Linha Hades">
        <span>Hades</span>
        <button type="button">Ações</button>
      </LibraryTableRowShell>,
    );

    const row = container.querySelector('[data-slot="library-table-row"]');
    expect(row).toHaveAttribute("data-selected", "true");
    expect(row?.className).toContain("bg-nav-accent-subtle");

    fireEvent.click(screen.getByText("Hades"));
    expect(onOpen).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Ações" }));
    expect(onOpen).toHaveBeenCalledOnce();
  });

  it("is not interactive without onOpen", () => {
    const { container } = renderCard(
      <LibraryTableRowShell>
        <span>Linha</span>
      </LibraryTableRowShell>,
    );

    const row = container.querySelector('[data-slot="library-table-row"]');
    expect(row).not.toHaveAttribute("role");
    expect(row).not.toHaveAttribute("tabindex");
  });
});
