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
import { CaptureFeedView } from "../../../../../packages/ui/src/components/captures/feed/CaptureFeedView";
import { CaptureTile } from "../../../../../packages/ui/src/components/captures/primitives/CaptureTile";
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

const push = vi.hoisted(() => vi.fn<(...args: [string]) => Promise<void>>());

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@repo/locales", () => {
  const messages: Record<string, string> = {
    "captures.saved.save": "Salvar captura",
    "captures.saved.unsave": "Remover das salvas",
    "captures.saved.entry": "Salvas",
    "captures.showcase.pinned": "No showcase",
    "captures.showcase.pin": "Fixar no showcase",
    "captures.viewer.spoilerLabel": "Spoiler",
    "captures.viewer.spoilerClickReveal": "Clique para revelar",
    "captures.viewer.ownerSpoilerPill": "Spoiler · visível só para você",
    "captures.common.upload": "Enviar capturas",
    "captures.common.unknownGame": "Sem jogo vinculado",
    "captures.feed.title": "Feed de capturas",
    "captures.feed.followingTab": "Seguindo",
    "captures.feed.allTab": "Comunidade",
    "captures.edge.emptyTitle": "Nenhuma captura ainda",
    "captures.edge.emptyDescription":
      "Suas capturas de PC, console ou celular viram um showcase.",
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
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    ...overrides,
  };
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
              pathname: "/captures",
              asPath: "/captures",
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
  useSession.mockReturnValue({ data: null, isPending: false });
  push.mockClear();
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

describe("CaptureTile save toggle", () => {
  it("renders an unsaved bookmark and reports the toggle", () => {
    const capture = makeCapture();
    const onSaveToggle = vi.fn();

    renderWithProviders(
      <CaptureTile capture={capture} onSaveToggle={onSaveToggle} />,
    );

    const button = screen.getByRole("button", { name: "Salvar captura" });

    expect(button.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(button);

    expect(onSaveToggle).toHaveBeenCalledWith(capture);
  });

  it("renders the saved state as pressed with the remove label", () => {
    renderWithProviders(
      <CaptureTile
        capture={makeCapture({ isSavedByViewer: true })}
        onSaveToggle={vi.fn()}
      />,
    );

    const button = screen.getByRole("button", { name: "Remover das salvas" });

    expect(button.getAttribute("aria-pressed")).toBe("true");
  });

  it("never renders the bookmark together with the pin button", () => {
    renderWithProviders(
      <CaptureTile
        capture={makeCapture({ isPinnedInShowcase: true })}
        isOwner
        onPinToggle={vi.fn()}
        onSaveToggle={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "No showcase" })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Remover das salvas" }),
    ).toBeNull();
  });

  it("renders the metadata overlay by default and omits it with showMeta={false}", () => {
    const capture = makeCapture();
    const { unmount } = renderWithProviders(<CaptureTile capture={capture} />);

    expect(
      document.querySelector('[data-slot="capture-tile-meta"]'),
    ).toBeTruthy();
    expect(screen.getByText("Outer Wilds")).toBeTruthy();

    unmount();

    renderWithProviders(<CaptureTile capture={capture} showMeta={false} />);

    expect(
      document.querySelector('[data-slot="capture-tile-meta"]'),
    ).toBeNull();
    expect(screen.queryByText("Outer Wilds")).toBeNull();
  });

  it("keeps the metadata overlay hidden until hover with metaOnHover", () => {
    const capture = makeCapture();
    const { unmount } = renderWithProviders(
      <CaptureTile capture={capture} metaOnHover />,
    );

    const meta = document.querySelector('[data-slot="capture-tile-meta"]');

    expect(meta).toBeTruthy();
    expect(meta?.className).toContain("opacity-0");
    expect(meta?.className).not.toContain("sm:opacity-0");

    unmount();

    renderWithProviders(<CaptureTile capture={capture} />);

    expect(
      document.querySelector('[data-slot="capture-tile-meta"]')?.className,
    ).toContain("sm:opacity-0");
  });

  it("shows the saves count in the hover overlay only to the owner", () => {
    const { unmount } = renderWithProviders(
      <CaptureTile
        capture={makeCapture({ savesCount: 34 })}
        isOwner
        onPinToggle={vi.fn()}
      />,
    );

    expect(screen.getByText("34")).toBeTruthy();

    unmount();

    renderWithProviders(
      <CaptureTile capture={makeCapture({ savesCount: 34 })} />,
    );

    expect(screen.queryByText("34")).toBeNull();
  });
});

describe("CaptureFeedView saved entry", () => {
  it("shows the Saved entry to signed-in viewers and opens /captures/saved", async () => {
    useSession.mockReturnValue({
      data: { user: { id: "viewer-1" } },
      isPending: false,
    });
    vi.spyOn(CapturesService, "capturesControllerGetFeedV1").mockResolvedValue({
      data: [],
      nextCursor: null,
      hasNextPage: false,
    });

    renderWithProviders(<CaptureFeedView onOpenViewer={vi.fn()} />);

    const entries = screen.getAllByRole("button", { name: "Salvas" });

    expect(entries).toHaveLength(2);

    fireEvent.click(entries[0]);

    expect(push).toHaveBeenCalledWith("/captures/saved");
  });

  it("hides the Saved entry from signed-out viewers", async () => {
    vi.spyOn(CapturesService, "capturesControllerGetFeedV1").mockResolvedValue({
      data: [],
      nextCursor: null,
      hasNextPage: false,
    });

    renderWithProviders(
      <CaptureFeedView onOpenViewer={vi.fn()} onOpenUpload={vi.fn()} />,
    );

    expect(
      screen.getByRole("button", { name: "Enviar capturas" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Salvas" })).toBeNull();

    await waitFor(() =>
      expect(CapturesService.capturesControllerGetFeedV1).toHaveBeenCalled(),
    );
  });
});
