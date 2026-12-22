// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FeedService,
  GameRepositoryService,
  PostsService,
  type FeedResponseDto,
} from "@repo/wrapper/server";
import { GameInfoPostsScreen } from "../../../../../packages/ui/src/components/game/info/posts/GameInfoPostsScreen";
import { ProfilePostsView } from "../../../../../packages/ui/src/components/profile/view/ProfilePostsView";
import { usePostDraft } from "../../../../../packages/ui/src/components/feed/composer/usePostDraft";
import {
  makePostItem,
  mockBaseServices,
  renderFeed,
  stubBrowserEnvironment,
} from "./feed-test-helpers";

const auth = vi.hoisted(() => ({ userId: "viewer" as string | null }));
const device = vi.hoisted(() => ({ mobile: false }));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: {
    useSession: () => ({
      data: auth.userId ? { user: { id: auth.userId } } : null,
      isPending: false,
    }),
  },
}));

vi.mock(
  "../../../../../packages/ui/src/components/general/hooks/useOnMobile",
  () => ({ useOnMobile: () => device.mobile }),
);

const page = (
  data: FeedResponseDto["data"],
  nextCursor: string | null = null,
): FeedResponseDto => ({ data, nextCursor, hasNextPage: nextCursor != null });

const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot="${name}"]`);

beforeEach(() => {
  auth.userId = "viewer";
  device.mobile = false;
  stubBrowserEnvironment();
  // jsdom has no scrolling.
  Element.prototype.scrollIntoView = vi.fn();
  mockBaseServices();
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindOneByIdV1",
  ).mockResolvedValue({ id: 1, name: "Outer Wilds" } as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("game Discussion tab", () => {
  it.each([false, true])(
    "shows the feed's cards and composer without the game (mobile: %s)",
    async (mobile) => {
      device.mobile = mobile;
      const list = vi
        .spyOn(FeedService, "feedControllerGetPostsV1")
        .mockResolvedValue(page([makePostItem({ id: "p1" })]));
      renderFeed(<GameInfoPostsScreen gameId={1} />);

      expect(await screen.findByText("Conteúdo da postagem")).toBeTruthy();
      expect(list).toHaveBeenCalledWith(expect.any(Number), undefined, 1, undefined);
      expect(screen.queryByText("Outer Wilds")).toBeNull();
      expect(screen.getByText("10h de jogo")).toBeTruthy();
      // A game page takes posts only: no loose captures and no floating button.
      expect(slot("feed-quickbar-capture")).toBeNull();
      expect(slot("feed-create-button")).toBeNull();

      await waitFor(() =>
        expect(slot("feed-quickbar-field")?.textContent).toContain(
          "Outer Wilds",
        ),
      );
      fireEvent.click(slot("feed-quickbar-field")!);
      await waitFor(() => expect(slot("post-composer")).not.toBeNull());
      expect(screen.queryByText("Escolher jogo")).toBeNull();
      expect(slot("feed-composer-mode-capture")).toBeNull();
    },
  );

  it("offers to write the first post when there are none", async () => {
    vi.spyOn(FeedService, "feedControllerGetPostsV1").mockResolvedValue(
      page([]),
    );
    renderFeed(<GameInfoPostsScreen gameId={1} />, { locale: "en" });

    fireEvent.click(await screen.findByRole("button", { name: /create/i }));
    await waitFor(() => expect(slot("post-composer")).not.toBeNull());
  });

  it("retries after an error", async () => {
    const list = vi
      .spyOn(FeedService, "feedControllerGetPostsV1")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(page([makePostItem({ id: "p1" })]));
    renderFeed(<GameInfoPostsScreen gameId={1} />, { locale: "en" });

    fireEvent.click(await screen.findByRole("button", { name: /try again|retry/i }));
    expect(await screen.findByText("Conteúdo da postagem")).toBeTruthy();
    expect(list).toHaveBeenCalledTimes(2);
  });
});

describe("post draft of a game page", () => {
  it("always publishes about the page's game", async () => {
    const create = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockResolvedValue({ id: "new" } as never);
    function Draft() {
      const draft = usePostDraft({ fixedGame: { id: 1, name: "Outer Wilds" } });
      return (
        <>
          <button
            onClick={() => {
              draft.setGame({ id: 2, name: "Other" });
              draft.setContent("<p>Oi</p>");
            }}
          >
            write
          </button>
          <button onClick={() => draft.requestPublish()}>publish</button>
        </>
      );
    }
    renderFeed(<Draft />);

    for (const count of [1, 2]) {
      fireEvent.click(screen.getByText("write"));
      fireEvent.click(screen.getByText("publish"));
      await waitFor(() => expect(create).toHaveBeenCalledTimes(count));
      expect(create.mock.lastCall?.[0]).toMatchObject({ gameId: 1 });
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  });
});

describe("profile posts tab", () => {
  it("lists the profile's posts with their game", async () => {
    const list = vi
      .spyOn(FeedService, "feedControllerGetPostsV1")
      .mockResolvedValue(page([makePostItem({ id: "p1" })]));
    renderFeed(<ProfilePostsView userId="author-1" />);

    expect(await screen.findByText("Outer Wilds")).toBeTruthy();
    expect(list).toHaveBeenCalledWith(
      expect.any(Number),
      undefined,
      undefined,
      "author-1",
    );
  });
});
