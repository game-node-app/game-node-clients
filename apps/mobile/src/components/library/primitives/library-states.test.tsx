// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { setupDom } from "@/components/mcp/testUtils";
import { DEFAULT_MANTINE_THEME } from "../../../../../../packages/ui/src/util/theme";
import { LibraryEmptyState } from "../../../../../../packages/ui/src/components/library/primitives/LibraryEmptyState";
import { LibraryEndOfList } from "../../../../../../packages/ui/src/components/library/primitives/LibraryEndOfList";
import { LibraryErrorState } from "../../../../../../packages/ui/src/components/library/primitives/LibraryErrorState";
import { LibraryHiddenLibraryState } from "../../../../../../packages/ui/src/components/library/primitives/LibraryHiddenLibraryState";
import { LibraryLoadingState } from "../../../../../../packages/ui/src/components/library/primitives/LibraryLoadingState";
import { LibraryNoResultsState } from "../../../../../../packages/ui/src/components/library/primitives/LibraryNoResultsState";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "pt-BR", resolvedLanguage: "pt-BR" },
  }),
}));

function renderState(ui: React.ReactNode) {
  return render(
    <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
      {ui}
    </MantineProvider>,
  );
}

beforeEach(() => {
  setupDom();
});

afterEach(() => {
  cleanup();
});

describe("LibraryEmptyState", () => {
  it("renders the copy and both actions", () => {
    const onImport = vi.fn();
    const onSearch = vi.fn();
    const { container } = renderState(
      <LibraryEmptyState onImport={onImport} onSearch={onSearch} />,
    );

    expect(screen.getByText("library.states.empty.title")).toBeInTheDocument();
    expect(
      screen.getByText("library.states.empty.description"),
    ).toBeInTheDocument();
    expect(
      container.querySelectorAll("[aria-hidden] .border-dashed").length,
    ).toBe(3);

    fireEvent.click(
      screen.getByRole("button", { name: "library.states.empty.import" }),
    );
    expect(onImport).toHaveBeenCalledOnce();

    fireEvent.click(
      screen.getByRole("button", { name: "library.states.empty.search" }),
    );
    expect(onSearch).toHaveBeenCalledOnce();
  });
});

describe("LibraryNoResultsState", () => {
  it("lists removable chips and clears every filter", () => {
    const onClear = vi.fn();
    const onRemovePlatform = vi.fn();
    renderState(
      <LibraryNoResultsState
        chips={[
          {
            key: "platform",
            label: "Plataforma",
            value: "Switch",
            onRemove: onRemovePlatform,
          },
          { key: "rating", label: "Nota", value: "5" },
        ]}
        onClear={onClear}
      />,
    );

    expect(
      screen.getByText("library.states.noResults.title"),
    ).toBeInTheDocument();
    expect(screen.getByText("Plataforma:")).toBeInTheDocument();
    expect(screen.getByText("Switch")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "library.chips.remove" }),
    );
    expect(onRemovePlatform).toHaveBeenCalledOnce();

    fireEvent.click(
      screen.getByRole("button", { name: "library.states.noResults.clear" }),
    );
    expect(onClear).toHaveBeenCalledOnce();
  });
});

describe("LibraryHiddenLibraryState", () => {
  it("explains a followers-only library and offers to follow", () => {
    const onFollow = vi.fn();
    renderState(
      <LibraryHiddenLibraryState username="Ana" onFollow={onFollow} />,
    );

    expect(
      screen.getByText("library.states.hidden.followersTitle"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("library.states.hidden.followersDescription"),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "library.states.hidden.follow" }),
    );
    expect(onFollow).toHaveBeenCalledOnce();
  });

  it("uses the generic copy without a username and disables the action when following", () => {
    renderState(<LibraryHiddenLibraryState onFollow={() => {}} following />);

    expect(
      screen.getByText("library.states.hidden.followersTitleGeneric"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "library.states.hidden.following" }),
    ).toBeDisabled();
  });

  it("never offers follow for a private library", () => {
    renderState(
      <LibraryHiddenLibraryState variant="private" onFollow={() => {}} />,
    );

    expect(
      screen.getByText("library.states.hidden.privateTitle"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("LibraryLoadingState", () => {
  it("renders the same number of cards as the grid columns", () => {
    const { container } = renderState(
      <LibraryLoadingState columns={4} rows={3} showToolbar />,
    );

    expect(
      container.querySelectorAll('[data-slot="library-loading-card"]').length,
    ).toBe(12);
    expect(screen.getByRole("status")).toHaveAccessibleName(
      "library.states.loading.label",
    );
  });
});

describe("LibraryErrorState", () => {
  it("renders the copy and retries", () => {
    const onRetry = vi.fn();
    renderState(<LibraryErrorState onRetry={onRetry} />);

    expect(screen.getByText("library.states.error.title")).toBeInTheDocument();
    expect(
      screen.getByText("library.states.error.description"),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "library.states.error.retry" }),
    );
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe("LibraryEndOfList", () => {
  it("shows the loaded/total progress and loads the next page", () => {
    const onLoadMore = vi.fn();
    renderState(
      <LibraryEndOfList loaded={86} total={248} onLoadMore={onLoadMore} />,
    );

    const progress = screen.getByRole("progressbar");
    expect(progress).toHaveAttribute("aria-valuenow", "86");
    expect(progress).toHaveAttribute("aria-valuemax", "248");
    expect(progress.firstElementChild).toHaveClass("bg-brand");
    expect(
      Number.parseFloat(
        (progress.firstElementChild as HTMLElement).style.width,
      ),
    ).toBeCloseTo(34.68, 1);

    expect(screen.getByText("library.states.end.showing")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "library.states.end.loadMore" }),
    );
    expect(onLoadMore).toHaveBeenCalledOnce();
  });

  it("disables the button while the next page is loading and hides it without a handler", () => {
    const { rerender } = renderState(
      <LibraryEndOfList
        loaded={30}
        total={248}
        onLoadMore={() => {}}
        isLoadingMore
      />,
    );

    expect(
      screen.getByRole("button", { name: "library.states.end.loadingMore" }),
    ).toBeDisabled();

    rerender(
      <MantineProvider theme={DEFAULT_MANTINE_THEME} forceColorScheme="dark">
        <LibraryEndOfList loaded={248} total={248} />
      </MantineProvider>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
