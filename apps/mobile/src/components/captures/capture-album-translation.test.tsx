// @vitest-environment jsdom
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CancelablePromise,
  CapturesService,
  type CaptureAlbumDetailDto,
  type CaptureAlbumItemResponseDto,
  type CaptureResponseDto,
  FindTranslationsRequestDto,
  ProfileService,
  type ProfileResponseDto,
  type PaginatedCapturesResponseDto,
  type TranslationPreferencesResponseDto,
  TranslationsService,
  type TranslationResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptureAlbumView } from "../../../../../packages/ui/src/components/captures/albums/CaptureAlbumView";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";

const { useSession } = vi.hoisted(() => ({
  useSession: vi.fn<
    [],
    {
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
    "actions.delete": "Excluir",
    "actions.edit": "Editar",
    "actions.showMore": "Mostrar mais",
    "captures.albums.addCapture": "Adicionar captura",
    "captures.albums.allCapturesInAlbum":
      "Todas as capturas já estão neste álbum.",
    "captures.albums.chapterPrefix": "Capítulo {{number}}",
    "captures.albums.chapterTitleLabel": "Título do capítulo",
    "captures.albums.introLabel": "Introdução",
    "captures.albums.introPlaceholder": "Uma frase sobre o álbum…",
    "captures.albums.narrativeLabel": "Narrativa",
    "captures.albums.narrativePlaceholder": "O que aconteceu aqui…",
    "captures.albums.narratedCount": "{{count}} capítulos",
    "captures.albums.visibility.public": "Público",
    "captures.common.cancel": "Cancelar",
    "captures.common.loading": "Carregando",
    "captures.common.save": "Salvar",
    "captures.common.title": "Capturas",
    "captures.common.unknownGame": "Nenhum jogo vinculado",
    "captures.edge.emptyTitle": "Nenhuma captura ainda",
    "captures.gallery.albumsTitle": "Álbuns",
    "contentTranslation.actions.show": "Ver tradução",
    "contentTranslation.actions.showOriginal": "Ver original",
    "contentTranslation.labels.translated": "Tradução automática",
    "contentTranslation.labels.translatedFrom":
      "Traduzido automaticamente de {{language}}",
  };

  const translate = (key: string, values?: Record<string, unknown>): string => {
    const template = messages[key] ?? key;

    return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
      String(values?.[name] ?? ""),
    );
  };

  return {
    useI18nContext: () => ({ language: "en" }),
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

const ALBUM_INTRO = "Uma jornada pelo espaço";
const ITEM_NARRATIVE = "Uma noite no espaço";
const ITEM_CAPTION = "Segunda noite capturada";

const EN_TRANSLATIONS: Partial<
  Record<FindTranslationsRequestDto.sourceType, Record<string, string>>
> = {
  [FindTranslationsRequestDto.sourceType.CAPTURE_ALBUM_INTRO]: {
    "album-1": "A journey through space",
  },
  [FindTranslationsRequestDto.sourceType.CAPTURE_ALBUM_ITEM_NARRATIVE]: {
    "item-1": "First night",
  },
  [FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION]: {
    "capture-2": "Second night",
  },
};

function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "u1",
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

/**
 * One chapter that writes its own narrative and one that only carries the
 * capture caption, so both translation sources are exercised.
 */
function makeAlbum(
  overrides: Partial<CaptureAlbumDetailDto> = {},
): CaptureAlbumDetailDto {
  const items = overrides.items ?? [
    {
      id: "item-1",
      albumId: "album-1",
      captureId: "capture-1",
      position: 0,
      chapterTitle: "Primeira noite",
      narrativeText: ITEM_NARRATIVE,
      createdAt: "2026-01-01T00:00:00.000Z",
      capture: makeCapture({ id: "capture-1", caption: "Legenda ignorada" }),
    },
    {
      id: "item-2",
      albumId: "album-1",
      captureId: "capture-2",
      position: 1,
      chapterTitle: "Segunda noite",
      narrativeText: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      capture: makeCapture({ id: "capture-2", caption: ITEM_CAPTION }),
    },
  ];

  return {
    id: "album-1",
    profileUserId: "u1",
    title: "Viagem",
    intro: ALBUM_INTRO,
    visibility: "public" as CaptureAlbumDetailDto["visibility"],
    itemCount: items.length,
    coverImages: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    items,
    ...overrides,
  };
}

function mockTranslations() {
  return vi
    .spyOn(TranslationsService, "translationControllerFindTranslationsV1")
    .mockImplementation((body) => {
      const byId = EN_TRANSLATIONS[body.sourceType] ?? {};
      const translations = body.sourceIds
        .filter((id) => byId[id])
        .map(
          (id) =>
            ({
              sourceId: id,
              sourceLanguage: "pt",
              targetLocale: FindTranslationsRequestDto.targetLocale.EN,
              content: byId[id],
            }) as TranslationResponseDto,
        );

      return Promise.resolve(translations) as unknown as CancelablePromise<
        TranslationResponseDto[]
      >;
    });
}

function mockPreferences(
  preferences: TranslationPreferencesResponseDto = {
    autoTranslate: true,
    keepOriginal: [],
  },
) {
  return vi
    .spyOn(TranslationsService, "translationControllerGetPreferencesV1")
    .mockImplementation(
      () =>
        Promise.resolve(
          preferences,
        ) as unknown as CancelablePromise<TranslationPreferencesResponseDto>,
    );
}

function makeAlbumItem(
  capture: CaptureResponseDto,
  position = 0,
): CaptureAlbumItemResponseDto {
  return {
    id: `item-${position + 1}`,
    albumId: "album-1",
    captureId: capture.id,
    position,
    chapterTitle: null,
    narrativeText: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    capture,
  };
}

function capturePage(
  data: CaptureResponseDto[],
  nextCursor: string | null,
): PaginatedCapturesResponseDto {
  return { data, nextCursor, hasNextPage: nextCursor !== null };
}

function mockCapturePage(page: PaginatedCapturesResponseDto) {
  return vi
    .spyOn(CapturesService, "capturesControllerFindAllForUserV1")
    .mockReturnValue(
      Promise.resolve(
        page,
      ) as unknown as CancelablePromise<PaginatedCapturesResponseDto>,
    );
}

function renderAlbum(album: CaptureAlbumDetailDto) {
  vi.spyOn(
    CapturesService,
    "capturesAlbumsControllerGetAlbumDetailV1",
  ).mockResolvedValue(album);
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    userId: "u1",
    username: "alice",
  } as unknown as ProfileResponseDto);

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });

  function Wrapper({ children }: { children: ReactNode }) {
    return (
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
            {children}
          </UIProvider>
        </MantineProvider>
      </QueryClientProvider>
    );
  }

  return render(
    <Wrapper>
      <CaptureAlbumView albumId="album-1" onOpenViewer={vi.fn()} />
    </Wrapper>,
  );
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
  // Mantine's autosize textarea listens on `document.fonts`, absent in jsdom.
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      ready: Promise.resolve(),
    },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("narrated album translations", () => {
  it("shows the stored intro translation and switches back to the original", async () => {
    mockTranslations();
    renderAlbum(makeAlbum());

    expect(await screen.findByText(`“A journey through space”`)).toBeTruthy();

    // The intro's toggle comes before the chapters' toggles.
    fireEvent.click(screen.getAllByRole("button", { name: "Ver original" })[0]);

    await waitFor(() =>
      expect(screen.getByText(`“${ALBUM_INTRO}”`)).toBeTruthy(),
    );
    expect(screen.queryByText(`“A journey through space”`)).toBeNull();
  });

  it("translates a chapter narrative with the album item source and id", async () => {
    const spy = mockTranslations();
    renderAlbum(makeAlbum());

    expect(await screen.findByText(`“First night”`)).toBeTruthy();

    const narrativeCall = spy.mock.calls.find(
      ([body]) =>
        body.sourceType ===
        FindTranslationsRequestDto.sourceType.CAPTURE_ALBUM_ITEM_NARRATIVE,
    );

    expect(narrativeCall?.[0].sourceIds).toEqual(["item-1"]);
    // A chapter with its own narrative never reads the capture caption.
    expect(
      spy.mock.calls.some(
        ([body]) =>
          body.sourceType ===
            FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION &&
          body.sourceIds.includes("capture-1"),
      ),
    ).toBe(false);
  });

  it("falls back to the capture caption source when a chapter has no narrative", async () => {
    const spy = mockTranslations();
    renderAlbum(makeAlbum());

    expect(await screen.findByText(`“Second night”`)).toBeTruthy();

    const captionCall = spy.mock.calls.find(
      ([body]) =>
        body.sourceType ===
        FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION,
    );

    expect(captionCall?.[0].sourceIds).toEqual(["capture-2"]);
    // A chapter without a narrative never asks for one on its own id.
    expect(
      spy.mock.calls.some(
        ([body]) =>
          body.sourceType ===
            FindTranslationsRequestDto.sourceType
              .CAPTURE_ALBUM_ITEM_NARRATIVE &&
          body.sourceIds.includes("item-2"),
      ),
    ).toBe(false);
  });

  it("shows the owner their own album untranslated, editor included", async () => {
    useSession.mockReturnValue({
      data: { user: { id: "u1" } },
      isPending: false,
    });
    mockPreferences();
    const translationsSpy = mockTranslations();
    renderAlbum(makeAlbum());

    expect(await screen.findByText(`“${ALBUM_INTRO}”`)).toBeTruthy();
    expect(await screen.findByText(`“${ITEM_NARRATIVE}”`)).toBeTruthy();
    expect(screen.queryByText(`“A journey through space”`)).toBeNull();
    expect(screen.queryByText("Ver tradução")).toBeNull();
    // Intro, chapter narratives and captions are the owner's: none is requested.
    expect(translationsSpy).not.toHaveBeenCalled();

    // The intro's edit action comes before the chapter cards' ones.
    fireEvent.click(screen.getAllByRole("button", { name: "Editar" })[0]!);

    const editor = (await screen.findByLabelText(
      "Introdução",
    )) as HTMLTextAreaElement;

    expect(editor.value).toBe(ALBUM_INTRO);
    // The toggle belongs to the read view; the editor works on the original.
    expect(screen.queryByText("Ver original")).toBeNull();
  });
});

describe("add chapter capture picker", () => {
  beforeEach(() => {
    useSession.mockReturnValue({
      data: { user: { id: "u1" } },
      isPending: false,
    });
    mockPreferences();
    mockTranslations();
  });

  it("asks the server to leave out the album's own captures", async () => {
    const narrated = makeCapture({ id: "capture-1", caption: "Já narrada" });
    const available = makeCapture({ id: "capture-2", caption: "Disponível" });
    const findSpy = mockCapturePage(capturePage([available], null));

    renderAlbum(makeAlbum({ items: [makeAlbumItem(narrated)], itemCount: 1 }));

    fireEvent.click(
      await screen.findByRole("button", { name: "Adicionar captura" }),
    );

    expect(
      await screen.findByRole("button", { name: "Disponível" }),
    ).toBeTruthy();
    // excludeAlbumId is the last positional argument of the generated client.
    expect(findSpy.mock.calls[0]?.[9]).toBe("album-1");
  });

  it("tells every capture is already in the album when none is left", async () => {
    const narrated = makeCapture({ id: "capture-1", caption: "Já narrada" });
    mockCapturePage(capturePage([], null));

    renderAlbum(makeAlbum({ items: [makeAlbumItem(narrated)], itemCount: 1 }));

    fireEvent.click(
      await screen.findByRole("button", { name: "Adicionar captura" }),
    );

    expect(
      await screen.findByText("Todas as capturas já estão neste álbum."),
    ).toBeTruthy();
    expect(screen.queryByText("Nenhuma captura ainda")).toBeNull();
    expect(screen.queryByRole("button", { name: "Mostrar mais" })).toBeNull();
  });
});
