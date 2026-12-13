// @vitest-environment jsdom
import type { ReactElement, ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { CapturesService } from "@repo/wrapper/server";
import { CaptureSavedView } from "../../../../../packages/ui/src/components/captures/saved/CaptureSavedView";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";

const { useSession } = vi.hoisted(() => ({
  useSession: vi.fn<
    () => {
      isPending: boolean;
      data: { user: { id: string } } | null;
    }
  >(),
}));

const { showNotification, hideNotification } = vi.hoisted(() => ({
  showNotification: vi.fn<(...args: [unknown]) => string>(
    () => "notification-1",
  ),
  hideNotification: vi.fn<(...args: [string]) => void>(),
}));

const push = vi.hoisted(() => vi.fn<(...args: [string]) => Promise<void>>());

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@mantine/notifications", () => ({
  notifications: { show: showNotification, hide: hideNotification },
}));

vi.mock("@repo/locales", () => {
  const messages: Record<string, string> = {
    "captures.saved.title": "Salvas",
    "captures.saved.back": "Capturas",
    "captures.saved.privacyNote": "Só você vê suas capturas salvas.",
    "captures.saved.emptyTitle": "Nada salvo ainda",
    "captures.saved.emptyDescription":
      "Toque no marcador de uma captura da comunidade para guardá-la aqui.",
    "captures.saved.emptyAction": "Explorar capturas",
    "captures.saved.removedToast": "Removida das salvas",
    "captures.saved.undo": "Desfazer",
    "captures.saved.save": "Salvar captura",
    "captures.saved.unsave": "Remover das salvas",
    "captures.common.unknownGame": "Sem jogo vinculado",
    "captures.viewer.spoilerLabel": "Spoiler",
    "captures.viewer.spoilerClickReveal": "Clique para revelar",
    "common.error": "Erro",
    "actions.retry": "Tentar novamente",
  };

  const translate = (key: string, values?: Record<string, unknown>): string => {
    const template = messages[key] ?? key;

    return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
      String(values?.[name] ?? ""),
    );
  };

  return {
    useI18nContext: () => ({ language: "pt-BR" }),
    useTranslation: () => ({ t: translate }),
  };
});

const PresenterLink = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "author-1",
    storageKey: "captures/one.png",
    imageUrl: "https://cdn.test/captures/one.png",
    originalFilename: "one.png",
    originalFormat: "png",
    mimeType: "image/png",
    sizeBytes: 1024,
    width: 1920,
    height: 1080,
    moments: [],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: "public" as CaptureResponseDto["visibility"],
    source: "upload" as CaptureResponseDto["source"],
    likesCount: 12,
    commentsCount: 3,
    savesCount: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 1, name: "Outer Wilds", coverUrl: null },
    author: {
      userId: "author-1",
      username: "alice",
      avatarUrl: null,
      isSupporter: false,
    },
    isLikedByViewer: false,
    isSavedByViewer: true,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    ...overrides,
  };
}

function savedPage(data: CaptureResponseDto[]) {
  return { data, nextCursor: null, hasNextPage: false };
}

function renderWithProviders(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <UIProvider
          presenters={{ Link: PresenterLink }}
          hooks={{
            useRouter: () => ({
              pathname: "/captures/saved",
              asPath: "/captures/saved",
              back: () => {},
              push,
              query: new URLSearchParams(),
            }),
          }}
        >
          {ui as ReactElement}
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  useSession.mockReturnValue({
    data: { user: { id: "viewer-1" } },
    isPending: false,
  });
  push.mockClear();
  showNotification.mockClear();
  hideNotification.mockClear();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("CaptureSavedView", () => {
  it("renders the saved cards with author and game attribution", async () => {
    const first = makeCapture({ id: "saved-1", caption: "Primeira" });
    const second = makeCapture({
      id: "saved-2",
      caption: "Segunda",
      author: {
        userId: "author-2",
        username: "bob",
        avatarUrl: null,
        isSupporter: false,
      },
      game: { id: 2, name: "Hollow Knight", coverUrl: null },
    });

    vi.spyOn(
      CapturesService,
      "capturesControllerFindSavedV1",
    ).mockResolvedValue(savedPage([first, second]));

    renderWithProviders(<CaptureSavedView onOpenViewer={vi.fn()} />);

    expect(await screen.findByAltText("Primeira")).toBeTruthy();
    expect(screen.getByAltText("Segunda")).toBeTruthy();
    expect(screen.getByText("alice")).toBeTruthy();
    expect(screen.getByText("bob")).toBeTruthy();
    expect(screen.getByText("alice").closest("a")?.getAttribute("href")).toBe(
      "/profile/author-1",
    );
    expect(screen.getByText("bob").closest("a")?.getAttribute("href")).toBe(
      "/profile/author-2",
    );

    expect(screen.getByText("alice").closest("article")?.textContent).toContain(
      "Outer Wilds",
    );
    expect(screen.getByText("bob").closest("article")?.textContent).toContain(
      "Hollow Knight",
    );
  });

  it("hides the tile metadata overlay so the card footer is the only attribution", async () => {
    const capture = makeCapture({ id: "saved-1", caption: "Primeira" });

    vi.spyOn(
      CapturesService,
      "capturesControllerFindSavedV1",
    ).mockResolvedValue(savedPage([capture]));

    renderWithProviders(<CaptureSavedView onOpenViewer={vi.fn()} />);

    expect(await screen.findByAltText("Primeira")).toBeTruthy();
    expect(
      document.querySelector('[data-slot="capture-tile-meta"]'),
    ).toBeNull();

    const article = screen.getByAltText("Primeira").closest("article");
    // The footer keeps a single, always-visible game name.
    expect(article?.textContent?.match(/Outer Wilds/g)?.length).toBe(1);
  });

  it("hides the back link only when asked, keeping the privacy note", async () => {
    vi.spyOn(
      CapturesService,
      "capturesControllerFindSavedV1",
    ).mockResolvedValue(savedPage([makeCapture()]));

    const { unmount } = renderWithProviders(
      <CaptureSavedView onOpenViewer={vi.fn()} />,
    );

    expect(await screen.findByRole("link", { name: "Capturas" })).toBeTruthy();
    expect(screen.getByText("Só você vê suas capturas salvas.")).toBeTruthy();

    unmount();

    renderWithProviders(
      <CaptureSavedView
        onOpenViewer={vi.fn()}
        showTitle={false}
        showBackLink={false}
      />,
    );

    expect(
      await screen.findByText("Só você vê suas capturas salvas."),
    ).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Capturas" })).toBeNull();
  });

  it("opens the viewer with the loaded captures and the Saved context title", async () => {
    const first = makeCapture({ id: "saved-1", caption: "Primeira" });
    const second = makeCapture({ id: "saved-2", caption: "Segunda" });

    vi.spyOn(
      CapturesService,
      "capturesControllerFindSavedV1",
    ).mockResolvedValue(savedPage([first, second]));

    const onOpenViewer = vi.fn();
    renderWithProviders(<CaptureSavedView onOpenViewer={onOpenViewer} />);

    fireEvent.click(await screen.findByRole("button", { name: "Segunda" }));

    expect(onOpenViewer).toHaveBeenCalledWith([first, second], 1, "Salvas");
  });

  it("shows the private empty state and links back to the community feed", async () => {
    vi.spyOn(
      CapturesService,
      "capturesControllerFindSavedV1",
    ).mockResolvedValue(savedPage([]));

    renderWithProviders(<CaptureSavedView onOpenViewer={vi.fn()} />);

    expect(await screen.findByText("Nada salvo ainda")).toBeTruthy();
    expect(
      screen.getByText(
        "Toque no marcador de uma captura da comunidade para guardá-la aqui.",
      ),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Explorar capturas" }));

    expect(push).toHaveBeenCalledWith("/captures");
  });

  it("shows the error state and retries the saved list", async () => {
    const spy = vi
      .spyOn(CapturesService, "capturesControllerFindSavedV1")
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValueOnce(savedPage([makeCapture()]));

    renderWithProviders(<CaptureSavedView onOpenViewer={vi.fn()} />);

    expect(await screen.findByText("Erro")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
    expect(
      await screen.findByRole("button", { name: "Remover das salvas" }),
    ).toBeTruthy();
  });

  it("unsaves from the card and offers an Undo that saves it again", async () => {
    const capture = makeCapture({ id: "saved-1", caption: "Primeira" });

    vi.spyOn(
      CapturesService,
      "capturesControllerFindSavedV1",
    ).mockResolvedValue(savedPage([capture]));
    const unsaveSpy = vi
      .spyOn(CapturesService, "capturesControllerUnsaveV1")
      .mockResolvedValue({ isSavedByViewer: false });
    const saveSpy = vi
      .spyOn(CapturesService, "capturesControllerSaveV1")
      .mockResolvedValue({ isSavedByViewer: true });

    renderWithProviders(<CaptureSavedView onOpenViewer={vi.fn()} />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Remover das salvas" }),
    );

    await waitFor(() => expect(unsaveSpy).toHaveBeenCalledWith("saved-1"));
    await waitFor(() => expect(showNotification).toHaveBeenCalledTimes(1));

    const notification = showNotification.mock.calls[0]?.[0] as
      | { message?: ReactNode }
      | undefined;
    render(<MantineProvider>{notification?.message}</MantineProvider>);

    expect(screen.getByText("Removida das salvas")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Desfazer" }));

    await waitFor(() => expect(saveSpy).toHaveBeenCalledWith("saved-1"));
    expect(hideNotification).toHaveBeenCalledWith("notification-1");
  });
});
