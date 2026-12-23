// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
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
import { HotkeyManager } from "@tanstack/react-hotkeys";
import {
  CancelablePromise,
  CapturesService,
  FindTranslationsRequestDto,
  TranslationPreferencesResponseDto,
  TranslationResponseDto,
  TranslationsService,
  type CaptureCommentResponseDto,
  type CaptureResponseDto,
  type CaptureShowcaseResponseDto,
  type PaginatedCaptureCommentsResponseDto,
  type ShowcaseSlotResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptureFeedCard } from "../../../../../packages/ui/src/components/captures/feed/CaptureFeedCard";
import { CaptureShowcaseGrid } from "../../../../../packages/ui/src/components/captures/showcase/CaptureShowcaseGrid";
import { CaptureViewerModal } from "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerModal";
import { CaptureCommentsSection } from "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerComments";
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

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@repo/locales", () => {
  const messages: Record<string, string> = {
    "contentTranslation.actions.show": "Ver tradução",
    "contentTranslation.actions.showOriginal": "Ver original",
    "contentTranslation.labels.translatedFrom":
      "Traduzido automaticamente de {{language}}",
    "captures.common.edit": "Editar",
    "captures.common.unknownGame": "Nenhum jogo vinculado",
    "captures.common.loading": "Carregando",
    "captures.upload.captionPlaceholder": "Escreva uma legenda",
    "captures.viewer.galleryOf": "Capturas de {{username}}",
    "captures.viewer.publishedAgo": "publicada {{ago}}",
    "captures.viewer.position": "{{current}} de {{total}}",
    "captures.viewer.commentsTitle": "{{count}} comentários",
    "captures.viewer.noComments": "Nenhum comentário ainda",
    "captures.viewer.commentPlaceholder": "Escreva um comentário",
    "comment.placeholders.reply": "Poste sua resposta",
    "comment.actions.reply": "Responder",
    "captures.visibility.publicAdjective": "Pública",
    "captures.visibility.followers": "Seguidores",
    "captures.visibility.private": "Privada",
    "captures.feed.publishedMultiple": "publicou {{count}} capturas",
    "captures.feed.publishedOne": "publicou uma captura",
  };

  const translate = (key: string, values?: Record<string, unknown>): string => {
    const template = messages[key] ?? key;

    return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
      String(values?.[name] ?? ""),
    );
  };

  return {
    useI18nContext: () => ({ language: "en-US" }),
    useTranslation: () => ({
      t: translate,
      i18n: { resolvedLanguage: "en", language: "en" },
    }),
  };
});

const PresenterLink = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

const IMAGE_URL = "https://cdn.test/captures/one.png";

/** Only these ids have a stored translation, so requests are proven per id. */
const CAPTION_TRANSLATIONS: Record<string, string> = {
  "pt-caption-1": "Legenda traduzida",
};
const COMMENT_TRANSLATIONS: Record<string, string> = {
  "pt-comment-1": "Comentário traduzido",
};

const CAPTURE_CAPTION = FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION;
const CAPTURE_COMMENT = FindTranslationsRequestDto.sourceType.CAPTURE_COMMENT;
const TARGET_LOCALE = FindTranslationsRequestDto.targetLocale.EN;

function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "u1",
    storageKey: "captures/one.png",
    imageUrl: IMAGE_URL,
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
    commentsCount: 0,
    savesCount: 1,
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

function makeComment(
  overrides: Partial<CaptureCommentResponseDto> = {},
): CaptureCommentResponseDto {
  return {
    id: "comment-1",
    captureId: "capture-1",
    profileUserId: "u2",
    content: "Comentário original",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    author: {
      userId: "u2",
      username: "bob",
      avatarUrl: null,
      isSupporter: false,
    },
    ...overrides,
  };
}

function makeSlot(
  capture: CaptureResponseDto,
  position: number,
): ShowcaseSlotResponseDto {
  return { position, capture, crop: null };
}

function renderWithProviders(ui: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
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
              push: async () => {},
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

function mockTranslations() {
  return vi
    .spyOn(TranslationsService, "translationControllerFindTranslationsV1")
    .mockImplementation((body) => {
      const table =
        body.sourceType === CAPTURE_CAPTION
          ? CAPTION_TRANSLATIONS
          : COMMENT_TRANSLATIONS;

      return Promise.resolve(
        body.sourceIds.flatMap((sourceId) => {
          const content = table[sourceId];

          return content
            ? [
                {
                  sourceId,
                  sourceLanguage: "pt",
                  targetLocale: TARGET_LOCALE,
                  content,
                } as TranslationResponseDto,
              ]
            : [];
        }),
      ) as unknown as CancelablePromise<TranslationResponseDto[]>;
    });
}

function mockComments(comments: CaptureCommentResponseDto[]) {
  return vi
    .spyOn(CapturesService, "capturesControllerListCommentsV1")
    .mockResolvedValue({
      data: comments,
      total: comments.length,
      hasNextPage: false,
    } as PaginatedCaptureCommentsResponseDto);
}

function signIn(userId: string) {
  useSession.mockReturnValue({
    data: { user: { id: userId } },
    isPending: false,
  });
}

beforeEach(() => {
  useSession.mockReturnValue({ data: null, isPending: false });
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
  // jsdom has no FontFaceSet; Mantine's autosize textarea listens on it.
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { addEventListener: vi.fn(), removeEventListener: vi.fn() },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  HotkeyManager.resetInstance();
  // Some jsdom versions do not implement scrollIntoView; individual tests stub
  // it, so make sure the prototype is clean for the next one.
  delete (Element.prototype as unknown as Record<string, unknown>)
    .scrollIntoView;
});

describe("capture caption translation", () => {
  it("shows the translated caption in the viewer and switches back to the original", async () => {
    const spy = mockTranslations();
    mockComments([]);
    const capture = makeCapture({
      id: "pt-caption-1",
      caption: "Legenda original",
    });

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    // The full-screen gallery opts out of theme atmosphere layers, so the Ruins
    // paper grid cannot be painted over the photographs.
    expect(
      document.querySelector("[data-gn-media-viewer]"),
      "the capture viewer must mark itself as a full-bleed media surface",
    ).not.toBeNull();

    // The desktop and the mobile layouts both draw the caption.
    await waitFor(() =>
      expect(screen.getAllByText("“Legenda traduzida”").length).toBeGreaterThan(
        0,
      ),
    );
    expect(spy).toHaveBeenCalledWith({
      sourceType: CAPTURE_CAPTION,
      sourceIds: ["pt-caption-1"],
      targetLocale: TARGET_LOCALE,
    });

    fireEvent.click(
      screen.getAllByRole("button", { name: "Ver original" })[0]!,
    );

    expect(screen.getAllByText("“Legenda original”").length).toBeGreaterThan(0);
    expect(screen.queryByText("“Legenda traduzida”")).toBeNull();
    // The switch goes back to offering the translation.
    expect(
      screen.getAllByRole("button", { name: "Ver tradução" }).length,
    ).toBeGreaterThan(0);
  });

  it("shows the owner their own caption untranslated, also in the edit modal", async () => {
    signIn("owner");
    const translationsSpy = mockTranslations();
    mockComments([]);
    vi.spyOn(
      TranslationsService,
      "translationControllerGetPreferencesV1",
    ).mockResolvedValue({
      autoTranslate: true,
      keepOriginal: [],
    } as TranslationPreferencesResponseDto);
    vi.spyOn(
      CapturesService,
      "capturesShowcaseControllerGetShowcaseV1",
    ).mockResolvedValue({
      profileUserId: "owner",
      layout: "mosaic" as CaptureShowcaseResponseDto["layout"],
      slots: [],
      heroUsesAsCover: false,
      dailyRotation: false,
      isSupporter: false,
    });
    const capture = makeCapture({
      id: "pt-caption-1",
      profileUserId: "owner",
      caption: "Legenda original",
    });

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    await waitFor(() =>
      expect(screen.getAllByText("“Legenda original”").length).toBeGreaterThan(
        0,
      ),
    );
    expect(screen.queryByText("“Legenda traduzida”")).toBeNull();
    // The author's own text never asks for a translation.
    expect(
      translationsSpy.mock.calls.some(([body]) =>
        body.sourceIds.includes("pt-caption-1"),
      ),
    ).toBe(false);

    fireEvent.click(screen.getAllByRole("button", { name: "Editar" })[0]!);

    const captionField = await screen.findByRole("textbox", {
      name: "Escreva uma legenda",
    });

    expect((captionField as HTMLTextAreaElement).value).toBe(
      "Legenda original",
    );
  });

  it("follows the active capture of the feed card", async () => {
    const spy = mockTranslations();
    const first = makeCapture({ id: "capture-a", caption: "Primeira" });
    const second = makeCapture({ id: "pt-caption-1", caption: "Segunda" });

    renderWithProviders(
      <CaptureFeedCard
        group={{
          id: "group-1",
          author: {
            userId: "u1",
            username: "alice",
            avatarUrl: null,
            isSupporter: false,
          },
          game: { id: 1, name: "Outer Wilds", coverUrl: null },
          createdAt: "2026-01-01T00:00:00.000Z",
          playtimeMinutesAtCapture: 600,
          captures: [first, second],
        }}
        onOpenViewer={vi.fn()}
      />,
    );

    expect(screen.getByText("Primeira")).toBeTruthy();
    // The first capture has no translation, so nothing was requested for it.
    await waitFor(() => expect(spy).toHaveBeenCalled());
    expect(spy).toHaveBeenCalledWith({
      sourceType: CAPTURE_CAPTION,
      sourceIds: ["capture-a"],
      targetLocale: TARGET_LOCALE,
    });

    fireEvent.click(screen.getAllByRole("button", { name: "2 de 2" })[0]!);

    expect(await screen.findByText("Legenda traduzida")).toBeTruthy();
    expect(screen.queryByText("Primeira")).toBeNull();
    expect(screen.queryByText("Segunda")).toBeNull();
    expect(spy).toHaveBeenCalledWith({
      sourceType: CAPTURE_CAPTION,
      sourceIds: ["pt-caption-1"],
      targetLocale: TARGET_LOCALE,
    });
  });

  it("translates the showcase hero only while it shows the capture caption", async () => {
    mockTranslations();
    const slots = [
      makeSlot(
        makeCapture({ id: "pt-caption-1", caption: "Legenda original" }),
        0,
      ),
    ];

    const { unmount } = renderWithProviders(
      <CaptureShowcaseGrid
        layout="mosaic"
        slots={slots}
        heroCaptionOverride="Legenda escrita pelo dono"
      />,
    );

    expect(
      screen.getAllByText("Legenda escrita pelo dono").length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText("Legenda traduzida")).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver original" })).toBeNull();

    unmount();

    renderWithProviders(<CaptureShowcaseGrid layout="mosaic" slots={slots} />);

    expect(await screen.findAllByText("Legenda traduzida")).not.toHaveLength(0);
  });
});

describe("capture comment translation", () => {
  it("shows the translated comment and requests it by capture comment id", async () => {
    const spy = mockTranslations();
    mockComments([
      makeComment({ id: "pt-comment-1", content: "Comentário original" }),
    ]);

    renderWithProviders(
      <CaptureCommentsSection captureId="capture-1" commentsCount={1} />,
    );

    expect(await screen.findByText("Comentário traduzido")).toBeTruthy();
    expect(screen.queryByText("Comentário original")).toBeNull();
    expect(screen.getByRole("button", { name: "Ver original" })).toBeTruthy();
    expect(spy).toHaveBeenCalledWith({
      sourceType: CAPTURE_COMMENT,
      sourceIds: ["pt-comment-1"],
      targetLocale: TARGET_LOCALE,
    });
  });
});

describe("capture viewer interactions", () => {
  it("reflects a save even when the opener passed a frozen capture list", async () => {
    signIn("u2");
    mockTranslations();
    mockComments([]);
    const capture = makeCapture();
    const saveSpy = vi
      .spyOn(CapturesService, "capturesControllerSaveV1")
      .mockResolvedValue({ isSavedByViewer: true });
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockResolvedValue({ ...capture, savesCount: 2, isSavedByViewer: true });

    // `CapturesViews` keeps the list it opened with in state; the viewer must
    // not depend on that array changing.
    const captures = [capture];
    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={captures} />,
    );

    const saveButton = screen
      .getAllByRole("button", { name: "captures.common.save" })
      .find((button) => button.hasAttribute("aria-pressed"));
    expect(saveButton).toBeDefined();
    expect(saveButton?.getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(saveButton!);

    await waitFor(() => expect(saveSpy).toHaveBeenCalledWith(capture.id));
    await waitFor(() => {
      const pressed = screen
        .getAllByRole("button", { name: "captures.common.save" })
        .find((button) => button.hasAttribute("aria-pressed"));
      expect(pressed?.getAttribute("aria-pressed")).toBe("true");
    });
  });

  it("zooms the capture from the controls and restores it", async () => {
    mockTranslations();
    mockComments([]);
    const capture = makeCapture();
    const renderedImages = () =>
      Array.from(
        document.querySelectorAll<HTMLImageElement>("img[data-capture-image]"),
      );

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    expect(renderedImages().length).toBeGreaterThan(0);
    expect(
      renderedImages().every((image) =>
        image.style.transform.includes("scale(1)"),
      ),
    ).toBe(true);

    fireEvent.click(
      screen.getAllByRole("button", { name: "captures.viewer.zoomIn" })[0]!,
    );

    await waitFor(() =>
      expect(
        renderedImages().some((image) =>
          image.style.transform.includes("scale(1.5)"),
        ),
      ).toBe(true),
    );
    expect(
      screen.getAllByRole("button", { name: "captures.viewer.resetZoom" })[0]
        ?.textContent,
    ).toBe("150%");

    fireEvent.click(
      screen.getAllByRole("button", { name: "captures.viewer.resetZoom" })[0]!,
    );

    await waitFor(() =>
      expect(
        renderedImages().every((image) =>
          image.style.transform.includes("scale(1)"),
        ),
      ).toBe(true),
    );
  });

  it("zooms the desktop photo on a plain click, matching the zoom-in cursor", async () => {
    mockTranslations();
    mockComments([]);

    renderWithProviders(
      <CaptureViewerModal
        opened
        onClose={vi.fn()}
        captures={[makeCapture()]}
      />,
    );

    const desktopImage = document.querySelector<HTMLImageElement>(
      "img[data-capture-image]",
    );
    expect(desktopImage).not.toBeNull();

    fireEvent.click(desktopImage!);

    await waitFor(() =>
      expect(desktopImage!.style.transform).toContain("scale(2)"),
    );
    expect(
      screen.getAllByRole("button", { name: "captures.viewer.resetZoom" })[0]
        ?.textContent,
    ).toBe("200%");
  });

  it("scrolls the filmstrip to the capture reached with the arrow keys", async () => {
    mockTranslations();
    mockComments([]);
    const scrollIntoView = vi.fn();
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      writable: true,
      value: scrollIntoView,
    });
    const captures = Array.from({ length: 6 }, (_, index) =>
      makeCapture({ id: `capture-${index + 1}` }),
    );

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={captures} />,
    );

    // The mount scroll brought the initial thumbnail into view already.
    scrollIntoView.mockClear();

    fireEvent.keyDown(window, { key: "ArrowRight" });

    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));

    const scrolledThumb = scrollIntoView.mock.instances[0] as HTMLElement;

    expect(scrolledThumb.getAttribute("aria-current")).toBe("true");
    expect(scrolledThumb.getAttribute("aria-label")).toBe("2 de 6");
  });
});

describe("capture viewer keyboard hotkeys", () => {
  const renderedImages = () =>
    Array.from(
      document.querySelectorAll<HTMLImageElement>("img[data-capture-image]"),
    );

  it("zooms the capture with +, =, -, _ and resets it with 0", async () => {
    mockTranslations();
    mockComments([]);

    renderWithProviders(
      <CaptureViewerModal
        opened
        onClose={vi.fn()}
        captures={[makeCapture()]}
      />,
    );

    expect(
      renderedImages().every((image) =>
        image.style.transform.includes("scale(1)"),
      ),
    ).toBe(true);

    fireEvent.keyDown(window, { key: "=", code: "Equal" });
    await waitFor(() =>
      expect(
        renderedImages().some((image) =>
          image.style.transform.includes("scale(1.5)"),
        ),
      ).toBe(true),
    );

    fireEvent.keyDown(window, { key: "-", code: "Minus" });
    await waitFor(() =>
      expect(
        renderedImages().every((image) =>
          image.style.transform.includes("scale(1)"),
        ),
      ).toBe(true),
    );

    fireEvent.keyDown(window, { key: "+", code: "Equal", shiftKey: true });
    await waitFor(() =>
      expect(
        renderedImages().some((image) =>
          image.style.transform.includes("scale(1.5)"),
        ),
      ).toBe(true),
    );

    fireEvent.keyDown(window, {
      key: "_",
      code: "Minus",
      shiftKey: true,
    });
    await waitFor(() =>
      expect(
        renderedImages().every((image) =>
          image.style.transform.includes("scale(1)"),
        ),
      ).toBe(true),
    );

    fireEvent.keyDown(window, { key: "=", code: "Equal" });
    await waitFor(() =>
      expect(
        renderedImages().some((image) =>
          image.style.transform.includes("scale(1.5)"),
        ),
      ).toBe(true),
    );

    fireEvent.keyDown(window, { key: "0", code: "Digit0" });
    await waitFor(() =>
      expect(
        renderedImages().every((image) =>
          image.style.transform.includes("scale(1)"),
        ),
      ).toBe(true),
    );
  });

  it("keeps Escape out of text fields but closes from the viewer", async () => {
    mockTranslations();
    mockComments([]);
    const onClose = vi.fn();

    renderWithProviders(
      <CaptureViewerModal
        opened
        onClose={onClose}
        captures={[makeCapture()]}
      />,
    );

    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();
    fireEvent.keyDown(input, { key: "Escape", code: "Escape" });

    expect(onClose).not.toHaveBeenCalled();
    input.remove();

    const viewer = document.querySelector("[data-gn-media-viewer]");
    expect(viewer).not.toBeNull();
    fireEvent.keyDown(viewer!, { key: "Escape", code: "Escape" });

    expect(onClose).toHaveBeenCalled();
  });

  it("closes the viewer when Escape is pressed on the document body", async () => {
    mockTranslations();
    mockComments([]);
    const onClose = vi.fn();

    renderWithProviders(
      <CaptureViewerModal
        opened
        onClose={onClose}
        captures={[makeCapture()]}
      />,
    );

    fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });

    expect(onClose).toHaveBeenCalled();
  });

  it("leaves Escape to an external dialog opened over the viewer", () => {
    mockTranslations();
    mockComments([]);
    const onClose = vi.fn();

    renderWithProviders(
      <CaptureViewerModal
        opened
        onClose={onClose}
        captures={[makeCapture()]}
      />,
    );

    const dialog = document.createElement("div");
    dialog.setAttribute("role", "dialog");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "External dialog action";
    dialog.appendChild(button);
    document.body.appendChild(dialog);
    button.focus();

    try {
      const escape = new KeyboardEvent("keydown", {
        key: "Escape",
        code: "Escape",
        bubbles: true,
        cancelable: true,
      });
      button.dispatchEvent(escape);

      expect(onClose).not.toHaveBeenCalled();
      expect(escape.defaultPrevented).toBe(false);
    } finally {
      dialog.remove();
    }
  });

  it("toggles cinema mode only once while F repeats", async () => {
    mockTranslations();
    mockComments([]);

    renderWithProviders(
      <CaptureViewerModal
        opened
        onClose={vi.fn()}
        captures={[makeCapture()]}
      />,
    );

    const cinemaButton = screen.getByRole("button", {
      name: /captures\.viewer\.cinemaMode/,
    });
    expect(cinemaButton).toHaveAttribute("aria-pressed", "false");

    fireEvent.keyDown(window, { key: "f", code: "KeyF" });
    await waitFor(() =>
      expect(cinemaButton).toHaveAttribute("aria-pressed", "true"),
    );

    fireEvent.keyDown(window, { key: "f", code: "KeyF", repeat: true });
    expect(cinemaButton).toHaveAttribute("aria-pressed", "true");
  });
});
