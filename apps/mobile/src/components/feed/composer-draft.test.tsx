// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  CapturesService,
  PostsService,
  CaptureResponseDto,
  type Post,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { setAnalyticsSink, type AnalyticsEventName } from "../../../../../packages/ui/src/util/analytics";
import {
  MAX_POST_CAPTURES,
  usePostDraft,
} from "../../../../../packages/ui/src/components/feed/composer/usePostDraft";
import { PostPrivacyReviewModal } from "../../../../../packages/ui/src/components/feed/composer/PostPrivacyReviewModal";
import { DiscardDraftModal } from "../../../../../packages/ui/src/components/feed/composer/DiscardDraftModal";
import { setupDom } from "../mcp/testUtils";

const notificationsShow = vi.hoisted(() => vi.fn());
const authState = vi.hoisted(() => ({ userId: "user-1" as string | undefined }));

vi.mock("@mantine/notifications", () => ({
  notifications: {
    show: notificationsShow,
    hide: vi.fn(),
    update: vi.fn(),
    clean: vi.fn(),
  },
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => authState.userId }),
);

function makeCapture(
  id: string,
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id,
    profileUserId: "user-1",
    gameId: 42,
    storageKey: `captures/${id}.webp`,
    imageUrl: `https://cdn.example.com/${id}.webp`,
    originalFormat: "png",
    mimeType: "image/webp",
    sizeBytes: 1000,
    width: 1920,
    height: 1080,
    moments: [],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: CaptureResponseDto.visibility.PUBLIC,
    source: CaptureResponseDto.source.UPLOAD,
    likesCount: 0,
    commentsCount: 0,
    savesCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 42, name: "Dishonored 2", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    caption: `Captura ${id}`,
    ...overrides,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function apiError(status: number, message: string) {
  return Object.assign(new Error(message), {
    status,
    body: { message, statusCode: status },
  });
}

const routerPush = vi.fn(async () => {});

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  });
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <QueryClientProvider client={createClient()}>
          <UIProvider
            hooks={{
              useRouter: () => ({
                pathname: "/explore",
                asPath: "/explore",
                back: vi.fn(),
                push: routerPush,
                query: new URLSearchParams(),
              }),
              authPath: "/login",
            }}
          >
            {children}
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>
  );
}

function renderDraft(options?: Parameters<typeof usePostDraft>[0]) {
  return renderHook(() => usePostDraft(options), { wrapper: Wrapper });
}

beforeEach(() => {
  setupDom();
  authState.userId = "user-1";
  notificationsShow.mockClear();
  routerPush.mockClear();
});

afterEach(() => {
  cleanup();
  setAnalyticsSink(null);
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("usePostDraft", () => {
  it("adds captures in order, dedupes, enforces the limit and keeps an existing game", () => {
    const { result } = renderDraft();
    const gameA = { id: 42, name: "Dishonored 2", coverUrl: null };
    const gameB = { id: 99, name: "Path of Exile 2", coverUrl: null };

    act(() => {
      expect(
        result.current.addCapture(makeCapture("c1"), { game: gameA }),
      ).toBe(true);
    });
    expect(result.current.game).toEqual(gameA);

    act(() => {
      result.current.addCapture(makeCapture("c2"), { game: gameB });
      result.current.addCapture(makeCapture("c1"), { game: gameB });
    });
    expect(result.current.game).toEqual(gameA);
    expect(result.current.activeCaptures.map((c) => c.id)).toEqual([
      "c1",
      "c2",
    ]);

    act(() => {
      for (let index = 2; index < MAX_POST_CAPTURES; index += 1) {
        expect(result.current.addCapture(makeCapture(`c${index + 1}`))).toBe(
          true,
        );
      }
    });
    expect(result.current.activeCaptures).toHaveLength(MAX_POST_CAPTURES);

    act(() => {
      expect(result.current.addCapture(makeCapture("overflow"))).toBe(false);
    });
    expect(result.current.activeCaptures).toHaveLength(MAX_POST_CAPTURES);
  });

  it("takes the game of the picked captures unless one was chosen", () => {
    const first = {
      ...makeCapture("c1"),
      game: { id: 42, name: "Dishonored 2", coverUrl: null },
    } as CaptureResponseDto;
    const { result } = renderDraft();

    act(() => result.current.setActiveCaptures([first]));
    expect(result.current.game?.id).toBe(42);

    act(() => {
      result.current.setGame({ id: 7, name: "Portal 2", coverUrl: null });
    });
    act(() => result.current.setActiveCaptures([first]));
    expect(result.current.game?.id).toBe(7);
  });

  it("refuses a capture that is still processing", () => {
    const { result } = renderDraft();
    const processing = {
      ...makeCapture("processing"),
      processingStatus: "processing",
    } as CaptureResponseDto;

    act(() => {
      expect(result.current.addCapture(processing)).toBe(false);
    });
    expect(result.current.activeCaptures).toHaveLength(0);
  });

  it("publishes the ordered payload with game, text and id-only analytics", async () => {
    const events: Array<{ name: AnalyticsEventName; properties: unknown }> = [];
    setAnalyticsSink((name, properties) => events.push({ name, properties }));
    const post = { id: "post-1" } as Post;
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockResolvedValue(post);
    const onPublished = vi.fn();
    const { result } = renderDraft({ onPublished });

    act(() => {
      result.current.setContent("<p>Olá</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.addCapture(makeCapture("c2"));
      result.current.addCapture(makeCapture("c1"));
      result.current.addCapture(makeCapture("c3"));
    });

    expect(result.current.isValid).toBe(true);
    act(() => result.current.requestPublish());

    await waitFor(() => expect(onPublished).toHaveBeenCalledWith(post));
    const postNotice = notificationsShow.mock.calls[0]?.[0] as {
      autoClose?: number;
      message: React.ReactElement;
    };
    expect(postNotice.autoClose).toBe(5000);
    const postNoticeView = render(postNotice.message);
    expect(postNoticeView.getByText("Post publicado")).toBeTruthy();
    fireEvent.click(postNoticeView.getByRole("button", { name: "Ver" }));
    expect(routerPush).toHaveBeenCalledWith("/explore?postId=post-1");
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(createSpy).toHaveBeenCalledWith({
      content: "<p>Olá</p>",
      gameId: 42,
      captureIds: ["c2", "c1", "c3"],
    });
    expect(result.current.content).toBe("");
    expect(result.current.activeCaptures).toHaveLength(0);
    expect(result.current.game).toBeNull();
    expect(events).toEqual([
      {
        name: "feed_post_published",
        properties: {
          post_id: "post-1",
          game_id: 42,
          capture_count: 3,
          has_text: true,
          made_captures_public: false,
        },
      },
    ]);
  });

  it("opens privacy review for non-public captures and only sends makeCapturesPublic after confirming", async () => {
    const post = { id: "post-1" } as Post;
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockResolvedValue(post);
    const { result } = renderDraft();

    act(() => {
      result.current.setContent("<p>Texto</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.addCapture(makeCapture("public"));
      result.current.addCapture(
        makeCapture("private", {
          visibility: CaptureResponseDto.visibility.PRIVATE,
        }),
      );
    });

    act(() => result.current.requestPublish());
    expect(createSpy).not.toHaveBeenCalled();
    expect(result.current.privacyReview.opened).toBe(true);
    expect(
      result.current.privacyReview.captures.map((capture) => capture.id),
    ).toEqual(["private"]);

    act(() => result.current.confirmPrivacyPublish(["private"]));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(createSpy).toHaveBeenCalledWith({
      content: "<p>Texto</p>",
      gameId: 42,
      captureIds: ["public", "private"],
      makeCapturesPublic: true,
    });
  });

  it("asks no consent for captures uploaded for this post", async () => {
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockResolvedValue({ id: "post-1" } as Post);
    const { result } = renderDraft();

    act(() => {
      result.current.setContent("<p>Texto</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.addCapture(
        makeCapture("uploaded", {
          visibility: CaptureResponseDto.visibility.PRIVATE,
          isAwaitingPost: true,
        }),
      );
    });
    act(() => result.current.requestPublish());

    expect(result.current.privacyReview.opened).toBe(false);
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(createSpy.mock.calls[0]?.[0]).not.toHaveProperty(
      "makeCapturesPublic",
      true,
    );
  });

  it("removes captures switched off in the privacy review from the request only and keeps the full draft on failure", async () => {
    const gate = deferred<Post>();
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockReturnValue(gate.promise as never);
    const { result } = renderDraft();

    act(() => {
      result.current.setContent("<p>Texto</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.addCapture(makeCapture("public"));
      result.current.addCapture(
        makeCapture("private", {
          visibility: CaptureResponseDto.visibility.PRIVATE,
        }),
      );
      result.current.addCapture(
        makeCapture("followers", {
          visibility: CaptureResponseDto.visibility.FOLLOWERS,
        }),
      );
    });

    act(() => result.current.requestPublish());
    expect(result.current.privacyReview.opened).toBe(true);

    act(() => result.current.confirmPrivacyPublish(["followers"]));
    expect(createSpy).toHaveBeenCalledWith({
      content: "<p>Texto</p>",
      gameId: 42,
      captureIds: ["public", "followers"],
      makeCapturesPublic: true,
    });
    expect(result.current.isPublishing).toBe(true);
    expect(result.current.activeCaptures.map((c) => c.id)).toEqual([
      "public",
      "private",
      "followers",
    ]);

    await act(async () => {
      gate.reject(new Error("network"));
      try {
        await gate.promise;
      } catch {
        // expected
      }
    });
    await waitFor(() => expect(notificationsShow).toHaveBeenCalledTimes(1));
    expect(result.current.isPublishing).toBe(false);
    expect(result.current.privacyReview.opened).toBe(false);
    expect(result.current.activeCaptures.map((c) => c.id)).toEqual([
      "public",
      "private",
      "followers",
    ]);
  });

  it("keeps the draft on failure, shows retry and repeats the same request without double submit", async () => {
    const first = deferred<Post>();
    const second = deferred<Post>();
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockReturnValueOnce(first.promise as never)
      .mockReturnValueOnce(second.promise as never);
    const { result } = renderDraft();

    act(() => {
      result.current.setContent("<p>Fica aqui</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.addCapture(makeCapture("c1"));
      result.current.addCapture(makeCapture("c2"));
    });

    act(() => {
      result.current.requestPublish();
      result.current.requestPublish();
    });
    expect(createSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      first.reject(new Error("network"));
      try {
        await first.promise;
      } catch {
        // expected
      }
    });

    await waitFor(() => expect(notificationsShow).toHaveBeenCalledTimes(1));
    const notice = notificationsShow.mock.calls[0]?.[0] as {
      message: React.ReactElement;
    };
    const noticeView = render(notice.message);
    expect(
      noticeView.getByText(
        "Não foi possível publicar. O rascunho continua aqui.",
      ),
    ).toBeTruthy();
    const retry = noticeView.getByRole("button", { name: "Tentar de novo" });
    expect(result.current.content).toBe("<p>Fica aqui</p>");
    expect(result.current.activeCaptures.map((c) => c.id)).toEqual([
      "c1",
      "c2",
    ]);

    act(() => {
      fireEvent.click(retry);
      fireEvent.click(retry);
    });
    expect(createSpy).toHaveBeenCalledTimes(2);
    expect(createSpy).toHaveBeenNthCalledWith(2, {
      content: "<p>Fica aqui</p>",
      gameId: 42,
      captureIds: ["c1", "c2"],
    });

    await act(async () => {
      second.resolve({ id: "post-1" } as Post);
      await second.promise;
    });
    await waitFor(() => expect(result.current.content).toBe(""));
  });

  it("refreshes changed visibility from the query cache before deciding to publish", () => {
    const client = createClient();
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockResolvedValue({ id: "post-1" } as Post);
    const { result } = renderHook(() => usePostDraft(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <Wrapper>
          <QueryClientProvider client={client}>
            {children}
          </QueryClientProvider>
        </Wrapper>
      ),
    });

    act(() => {
      result.current.setContent("<p>Texto</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.addCapture(makeCapture("c1"));
    });
    act(() => {
      client.setQueryData(
        ["captures", "detail", "c1", "user-1"],
        makeCapture("c1", { visibility: CaptureResponseDto.visibility.PRIVATE }),
      );
    });

    act(() => result.current.requestPublish());
    expect(createSpy).not.toHaveBeenCalled();
    expect(result.current.privacyReview.opened).toBe(true);
    expect(result.current.privacyReview.captures[0]?.id).toBe("c1");
  });

  it("invalidates feed, posts and captures after a successful publish", async () => {
    const client = createClient();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    vi.spyOn(PostsService, "postsControllerCreateV1").mockResolvedValue({
      id: "post-1",
    } as Post);
    const { result } = renderHook(() => usePostDraft(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <Wrapper>
          <QueryClientProvider client={client}>
            {children}
          </QueryClientProvider>
        </Wrapper>
      ),
    });

    act(() => {
      result.current.setContent("<p>Texto</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.requestPublish();
    });

    await waitFor(() =>
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["feed"] }),
    );
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["captures"] });
  });

  it("refreshes captures after a 400 and marks the missing capture as deleted", async () => {
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockRejectedValue(apiError(400, "Some capture does not exist"));
    const findSpy = vi
      .spyOn(CapturesService, "capturesControllerFindOneByIdV1")
      .mockImplementation(((id: string) => {
        if (id === "gone") {
          return Promise.reject(apiError(404, "Not found"));
        }
        return Promise.resolve(makeCapture(id));
      }) as never);
    const { result } = renderDraft();

    act(() => {
      result.current.setContent("<p>Texto</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.addCapture(makeCapture("gone"));
      result.current.addCapture(makeCapture("kept"));
    });

    act(() => result.current.requestPublish());

    await waitFor(() =>
      expect(
        result.current.captures.find((entry) => entry.id === "gone")?.deleted,
      ).toBe(true),
    );
    expect(findSpy).toHaveBeenCalledWith("gone");
    expect(findSpy).toHaveBeenCalledWith("kept");
    expect(result.current.activeCaptures.map((c) => c.id)).toEqual(["kept"]);
    expect(createSpy).toHaveBeenCalledTimes(1);
  });

  it("refreshes and opens privacy review when the server rejects non-public captures", async () => {
    const createSpy = vi
      .spyOn(PostsService, "postsControllerCreateV1")
      .mockRejectedValueOnce(apiError(400, "captures_not_public"))
      .mockResolvedValue({ id: "post-1" } as Post);
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockResolvedValue(
      makeCapture("c1", { visibility: CaptureResponseDto.visibility.PRIVATE }),
    );
    const { result } = renderDraft();

    act(() => {
      result.current.setContent("<p>Texto</p>");
      result.current.setGame({ id: 42, name: "Dishonored 2" });
      result.current.addCapture(makeCapture("c1"));
    });

    act(() => result.current.requestPublish());

    await waitFor(() => expect(result.current.privacyReview.opened).toBe(true));
    expect(
      result.current.privacyReview.captures.map((capture) => capture.id),
    ).toEqual(["c1"]);
    expect(createSpy).toHaveBeenCalledTimes(1);

    act(() => result.current.confirmPrivacyPublish(["c1"]));
    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(2));
    expect(createSpy).toHaveBeenNthCalledWith(2, {
      content: "<p>Texto</p>",
      gameId: 42,
      captureIds: ["c1"],
      makeCapturesPublic: true,
    });
  });
});

describe("PostPrivacyReviewModal", () => {
  it("starts with every non-public capture included and toggles rows off", () => {
    const onConfirm = vi.fn();
    const privateCapture = makeCapture("private", {
      visibility: CaptureResponseDto.visibility.PRIVATE,
      postUsages: [{ postId: "p1", gameId: 42, gameName: "Dishonored 2" }],
    });
    const followersCapture = makeCapture("followers", {
      visibility: CaptureResponseDto.visibility.FOLLOWERS,
    });

    render(
      <Wrapper>
        <PostPrivacyReviewModal
          opened
          onClose={vi.fn()}
          captures={[privateCapture, followersCapture]}
          hasText
          onConfirm={onConfirm}
        />
      </Wrapper>,
    );

    const dialog = document.querySelector(
      '[data-slot="post-privacy-review"]',
    ) as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(within(dialog).getByText("Tornar estas capturas públicas?")).toBeTruthy();
    expect(
      within(dialog).getByRole("button", {
        name: "Tornar 2 públicas e publicar",
      }),
    ).toBeTruthy();
    const rows = dialog.querySelectorAll('[data-slot="post-privacy-row"]');
    expect(rows).toHaveLength(2);
    const switches = screen.getAllByRole("switch");
    expect(switches[0]).toBeChecked();
    expect(switches[1]).toBeChecked();

    fireEvent.click(switches[1]!);
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Tornar pública e publicar" }),
    );
    expect(onConfirm).toHaveBeenCalledWith(["private"]);
  });

  it("gives every switch an accessible name that includes its capture title", () => {
    const privateCapture = makeCapture("private", {
      visibility: CaptureResponseDto.visibility.PRIVATE,
      caption: "Chefe final",
    });
    const followersCapture = makeCapture("followers", {
      visibility: CaptureResponseDto.visibility.FOLLOWERS,
      caption: "Vista da torre",
    });
    render(
      <Wrapper>
        <PostPrivacyReviewModal
          opened
          onClose={vi.fn()}
          captures={[privateCapture, followersCapture]}
          onConfirm={vi.fn()}
        />
      </Wrapper>,
    );
    expect(
      screen.getByRole("switch", {
        name: /Dishonored 2 · Chefe final Tornar pública/,
      }),
    ).toBeChecked();
    expect(
      screen.getByRole("switch", {
        name: /Dishonored 2 · Vista da torre Tornar pública/,
      }),
    ).toBeChecked();
  });

  it("cannot be dismissed with Escape while publishing", () => {
    const onClose = vi.fn();
    render(
      <Wrapper>
        <PostPrivacyReviewModal
          opened
          loading
          onClose={onClose}
          captures={[
            makeCapture("private", {
              visibility: CaptureResponseDto.visibility.PRIVATE,
            }),
          ]}
          onConfirm={vi.fn()}
        />
      </Wrapper>,
    );
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
    expect(
      document.querySelector('[data-slot="post-privacy-review"]'),
    ).not.toBeNull();
  });

  it("goes back without publishing", () => {
    const onClose = vi.fn();
    const captures = [
      makeCapture("a", { visibility: CaptureResponseDto.visibility.PRIVATE }),
      makeCapture("b", { visibility: CaptureResponseDto.visibility.PRIVATE }),
    ];
    render(
      <Wrapper>
        <PostPrivacyReviewModal
          opened
          onClose={onClose}
          captures={captures}
          onConfirm={vi.fn()}
        />
      </Wrapper>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("DiscardDraftModal", () => {
  it("renders the post variant", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <Wrapper>
        <DiscardDraftModal
          opened
          variant="post"
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </Wrapper>,
    );
    expect(
      document.querySelector('[data-slot="discard-draft-title"]')?.textContent,
    ).toBe("Descartar este post?");
    expect(
      document.querySelector('[data-slot="discard-draft-body"]'),
    ).toBeNull();
    fireEvent.click(
      document.querySelector('[data-slot="discard-draft-keep"]') as HTMLElement,
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(
      document.querySelector(
        '[data-slot="discard-draft-confirm"]',
      ) as HTMLElement,
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("says that captures stay on the profile only when the post has some", () => {
    render(
      <Wrapper>
        <DiscardDraftModal
          opened
          variant="post"
          captureCount={2}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      </Wrapper>,
    );
    expect(
      document.querySelector('[data-slot="discard-draft-body"]')?.textContent,
    ).toBe("Suas capturas continuam no seu perfil.");
  });

  it("says that captures uploaded for the post stay private", () => {
    render(
      <Wrapper>
        <DiscardDraftModal
          opened
          variant="post"
          captureCount={2}
          hasUploads
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      </Wrapper>,
    );
    expect(
      document.querySelector('[data-slot="discard-draft-body"]')?.textContent,
    ).toBe("As fotos enviadas aqui ficam privadas na sua galeria.");
  });

  it("renders the captures variant with count", () => {
    render(
      <Wrapper>
        <DiscardDraftModal
          opened
          variant="captures"
          captureCount={3}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      </Wrapper>,
    );
    expect(
      document.querySelector('[data-slot="discard-draft-title"]')?.textContent,
    ).toBe("Descartar 3 capturas?");
    expect(
      document.querySelector('[data-slot="discard-draft-body"]'),
    ).toBeNull();
  });
});
