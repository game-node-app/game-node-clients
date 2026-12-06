// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Game } from "@repo/wrapper/server";
import { EntryAchievementRow } from "../../../../../packages/ui/src/components/collection/collection-entry/detail/primitives/EntryAchievementRow";
import { EntryComparisonCard } from "../../../../../packages/ui/src/components/collection/collection-entry/detail/primitives/EntryComparisonCard";
import type { EntryRecordEntry } from "../../../../../packages/ui/src/components/collection/collection-entry/detail/primitives/EntryRecordFields";
import { EntryRelatedGameCard } from "../../../../../packages/ui/src/components/collection/collection-entry/detail/primitives/EntryRelatedGameCard";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import {
  setProjectContext,
  type LinkComponentProps,
} from "../../../../../packages/ui/src/util";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: "en", resolvedLanguage: "en" },
  }),
}));

const PresenterLink = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

function renderWithProviders(node: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <UIProvider
        presenters={{ Link: PresenterLink }}
        hooks={{
          useRouter: () => ({
            pathname: "",
            back: () => {},
            push: async () => {},
            query: new URLSearchParams(),
          }),
        }}
      >
        <MantineProvider>{node}</MantineProvider>
      </UIProvider>
    </QueryClientProvider>,
  );
}

const ownerEntry: EntryRecordEntry = {
  id: "entry-owner",
  startedAt: "2023-03-14T12:00:00.000Z",
  finishedAt: "2023-05-30T12:00:00.000Z",
  ownedPlatforms: [{ id: 1, name: "PlayStation 5", abbreviation: "PS5" }],
  collections: [{ id: "collection-1", name: "Soulslike" }],
  visibility: "public",
};

const viewerEntry: EntryRecordEntry = {
  id: "entry-viewer",
  startedAt: null,
  finishedAt: null,
  ownedPlatforms: [
    { id: 2, name: "PC (Microsoft Windows)", abbreviation: "PC" },
  ],
  collections: [],
  visibility: "public",
};

const game = {
  id: 1,
  name: "Dark Souls III",
  firstReleaseDate: "2016-03-24T00:00:00.000Z",
} as Game;

beforeEach(() => {
  setProjectContext({
    client: "mobile",
    s3BucketUrl: "",
    serverUrl: "",
    searchUrl: "",
  });
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("renders the desktop comparison with every row and the edit CTA", () => {
  renderWithProviders(
    <EntryComparisonCard
      ownerName="Ana"
      ownerEntry={ownerEntry}
      viewerEntry={viewerEntry}
      ownerPlaytimeSeconds={98 * 3600}
      viewerPlaytimeSeconds={0}
      ownerRating={4}
      viewerRating={null}
      onEditOwnRecord={() => {}}
      hasOwnEntry
    />,
  );

  for (const key of [
    "library.entryPage.comparison.rating",
    "library.entryPage.comparison.playtime",
    "library.entryPage.comparison.platforms",
    "library.entryPage.comparison.started",
    "library.entryPage.comparison.finished",
    "library.entryPage.comparison.collections",
  ]) {
    expect(screen.getByText(key)).toBeInTheDocument();
  }

  expect(screen.getByText("Ana")).toBeInTheDocument();
  expect(
    screen.getByText("library.entryPage.comparison.you"),
  ).toBeInTheDocument();
  expect(screen.getByText("4.0")).toBeInTheDocument();
  expect(screen.getByText("PS5")).toBeInTheDocument();
  expect(screen.getByText("PC")).toBeInTheDocument();
  expect(screen.getByText("Mar 14, 2023")).toBeInTheDocument();
  expect(screen.getByText("Soulslike")).toBeInTheDocument();
  expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  expect(
    screen.getByRole("button", {
      name: "library.entryPage.comparison.editMine",
    }),
  ).toBeInTheDocument();
});

it("renders the compact comparison without rating and collections", () => {
  renderWithProviders(
    <EntryComparisonCard
      ownerName="Ana"
      ownerEntry={ownerEntry}
      viewerEntry={null}
      ownerPlaytimeSeconds={98 * 3600}
      viewerPlaytimeSeconds={null}
      ownerRating={4}
      viewerRating={null}
      compact
      onEditOwnRecord={() => {}}
      hasOwnEntry={false}
    />,
  );

  expect(
    screen.queryByText("library.entryPage.comparison.rating"),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByText("library.entryPage.comparison.collections"),
  ).not.toBeInTheDocument();
  expect(
    screen.getByText("library.entryPage.comparison.playtime"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", {
      name: "library.entryPage.comparison.addToMine",
    }),
  ).toBeInTheDocument();
});

it("renders the owner status pill on a related game card", () => {
  renderWithProviders(
    <EntryRelatedGameCard
      game={game}
      href="/library/owner-1/collection/entry/entry-2"
      ownerStatus="finished"
    />,
  );

  const link = screen.getByRole("link");
  expect(link).toHaveAttribute(
    "href",
    "/library/owner-1/collection/entry/entry-2",
  );
  expect(screen.getByText("Dark Souls III")).toBeInTheDocument();
  expect(screen.getByText("2016")).toBeInTheDocument();
  expect(screen.getByText("library.status.finished")).toBeInTheDocument();
});

it("renders the not-in-library text when the owner has no entry", () => {
  renderWithProviders(
    <EntryRelatedGameCard game={game} href="/game/1" ownerStatus={null} />,
  );

  expect(
    screen.getByText(/library\.entryPage\.dlcs\.notInLibrary$/),
  ).toBeInTheDocument();
});

it("uses the short not-in-library text on the compact card", () => {
  renderWithProviders(
    <EntryRelatedGameCard
      game={game}
      href="/game/1"
      ownerStatus={null}
      compact
    />,
  );

  expect(
    screen.getByText(/library\.entryPage\.dlcs\.notInLibraryShort$/),
  ).toBeInTheDocument();
});

it("renders an achievement row with its obtained date", () => {
  const { container } = renderWithProviders(
    <EntryAchievementRow
      name="Elden Lord"
      obtainedAt="2022-04-25T12:00:00.000Z"
    />,
  );

  expect(screen.getByText("Elden Lord")).toBeInTheDocument();
  expect(screen.getByText("Apr 25, 2022")).toBeInTheDocument();
  // No icon URL: the brand trophy fallback is used.
  expect(container.querySelector("svg.tabler-icon-trophy")).not.toBeNull();
});
