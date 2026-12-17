// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MantineProvider, Tabs } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FormProvider, useForm } from "react-hook-form";
import { GuildService, ReviewsService } from "@repo/wrapper/server";
import { CollectionEntryFormReviewPanel } from "../../../../../packages/ui/src/components/collection/collection-entry/form/CollectionEntryFormReviewPanel";
import { useReviewForUserIdAndGameId } from "../../../../../packages/ui/src/components/review/hooks/useReviewForUserIdAndGameId";
import { useUserId } from "../../../../../packages/ui/src/components/auth/hooks/useUserId";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const mocks = vi.hoisted(() => ({
  session: {
    data: { user: { id: "viewer" } } as { user: { id: string } } | null,
    isPending: false,
  },
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: {
    useSession: () => mocks.session,
    getSession: vi.fn(),
  },
}));

const REVIEW = {
  id: "review-1",
  rating: 4,
  content: "<p>Great game</p>",
} as never;

const REVIEW_WITH_CAPTURE = {
  id: "review-1",
  rating: 4,
  content: '<p>Great game</p><div data-review-captures="cap-1"></div>',
  captures: [
    {
      id: "cap-1",
      profileUserId: "viewer",
      storageKey: "captures/cap-1.webp",
      imageUrl: "https://cdn.test/captures/cap-1.webp",
      moments: [],
      palette: [],
      isSpoiler: false,
      communitySpoilerFlags: 0,
      visibility: "public",
      source: "upload",
      likesCount: 0,
      commentsCount: 0,
      savesCount: 0,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      isLikedByViewer: false,
      isSavedByViewer: false,
      isPinnedInShowcase: false,
      viewerShouldBlur: false,
      hasViewerFlaggedSpoiler: false,
      caption: "Castelo",
    },
  ],
} as never;

function Harness() {
  const form = useForm<{
    review: { rating?: number | null; content?: string | null };
  }>({
    defaultValues: { review: {} },
  });
  const userId = useUserId();

  // CollectionEntryEditForm fetches the review at the form level, so it is
  // already cached when the Review tab is first revealed.
  useReviewForUserIdAndGameId(userId, 42);

  return (
    <FormProvider {...form}>
      <Tabs defaultValue={"details"} keepMounted>
        <Tabs.List>
          <Tabs.Tab value={"details"}>details</Tabs.Tab>
          <Tabs.Tab value={"review"}>review</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value={"details"}>details panel</Tabs.Panel>
        <Tabs.Panel value={"review"}>
          <CollectionEntryFormReviewPanel gameId={42} />
        </Tabs.Panel>
      </Tabs>
    </FormProvider>
  );
}

function renderPanel() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  });

  const result = render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <Harness />
      </MantineProvider>
    </QueryClientProvider>,
  );

  return { ...result, queryClient };
}

beforeEach(() => {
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

it("shows the saved review the first time the Review tab is opened", async () => {
  vi.spyOn(
    ReviewsService,
    "reviewsControllerFindOneByUserIdAndGameIdV1",
  ).mockResolvedValue(REVIEW);
  vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue({
    hasAccess: false,
  } as never);

  const { queryClient } = renderPanel();

  // The review loads while the panel is mounted but hidden behind the
  // Details tab, which is the state the modal opens in.
  await waitFor(() =>
    expect(queryClient.getQueryState(["review", "viewer", 42])?.status).toBe(
      "success",
    ),
  );
  await act(async () => {});

  fireEvent.click(screen.getByText("review"));

  const checkedRating = screen.getByRole("radio", {
    checked: true,
  }) as HTMLInputElement;
  expect(checkedRating.value).toBe("4");
  expect(screen.getByText("Great game")).toBeTruthy();
});

it("renders existing review captures as ready media instead of deleted boxes", async () => {
  vi.spyOn(
    ReviewsService,
    "reviewsControllerFindOneByUserIdAndGameIdV1",
  ).mockResolvedValue(REVIEW_WITH_CAPTURE);
  vi.spyOn(GuildService, "guildControllerGetAccessV1").mockResolvedValue({
    hasAccess: false,
  } as never);

  const { queryClient } = renderPanel();

  await waitFor(() =>
    expect(queryClient.getQueryState(["review", "viewer", 42])?.status).toBe(
      "success",
    ),
  );
  await act(async () => {});

  fireEvent.click(screen.getByText("review"));

  await waitFor(() =>
    expect(
      document.querySelector('img[src="https://cdn.test/captures/cap-1.webp"]'),
    ).not.toBeNull(),
  );
  expect(screen.queryByText("review.editor.captures.deletedTitle")).toBeNull();
  expect(screen.queryByText("review.editor.captures.deletedHint")).toBeNull();
});
