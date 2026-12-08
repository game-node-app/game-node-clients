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
import {
  CapturesService,
  TranslationsService,
  type CaptureFeedGroupDto,
  type CaptureResponseDto,
  type CaptureShowcaseResponseDto,
  type PaginatedCaptureCommentsResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptureFeedCard } from "../../../../../packages/ui/src/components/captures/feed/CaptureFeedCard";
import { CaptureViewerModal } from "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerModal";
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
    "captures.common.save": "Salvar",
    "captures.common.unknownGame": "Nenhum jogo vinculado",
    "captures.cover.setAsCover": "Usar como capa",
    "captures.cover.coverUpdated": "Capa do perfil atualizada",
    "captures.cover.isCover": "Capa do perfil",
    "captures.cover.coverRemoved": "Capa do perfil removida",
    "captures.viewer.highlightSection": "Destacar",
    "captures.viewer.addToAlbum": "Adicionar a álbum",
    "captures.viewer.markSpoiler": "Marcar spoiler",
    "captures.viewer.unmarkSpoiler": "Remover spoiler",
    "captures.showcase.pin": "Fixar na vitrine",
    "captures.showcase.pinned": "Fixada na vitrine",
    "captures.feed.publishedMultiple": "publicou {{count}} capturas",
    "captures.feed.publishedOne": "publicou uma captura",
    "captures.saved.ownerSavesCount_one": "Salva {{count}} vez",
    "captures.saved.ownerSavesCount_other": "Salva {{count}} vezes",
    "captures.saved.save": "Salvar captura",
    "captures.saved.unsave": "Remover das salvas",
    "captures.viewer.galleryOf": "Capturas de {{username}}",
    "captures.viewer.publishedAgo": "publicada {{ago}}",
    "captures.viewer.position": "{{current}} de {{total}}",
  };

  const translate = (key: string, values?: Record<string, unknown>): string => {
    const count = values?.count;
    const pluralKey =
      typeof count === "number"
        ? `${key}_${count === 1 ? "one" : "other"}`
        : null;
    const template =
      (pluralKey ? messages[pluralKey] : undefined) ?? messages[key] ?? key;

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

function makeGroup(capture: CaptureResponseDto): CaptureFeedGroupDto {
  return {
    id: "group-1",
    author: {
      userId: capture.profileUserId,
      username: "alice",
      avatarUrl: null,
      isSupporter: false,
    },
    game: { id: 1, name: "Outer Wilds", coverUrl: null },
    createdAt: "2026-01-01T00:00:00.000Z",
    playtimeMinutesAtCapture: 600,
    captures: [capture],
  };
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

function signIn(userId: string) {
  useSession.mockReturnValue({
    data: { user: { id: userId } },
    isPending: false,
  });
}

function mockViewerServices() {
  vi.spyOn(
    TranslationsService,
    "translationControllerGetPreferencesV1",
  ).mockResolvedValue({ autoTranslate: true, keepOriginal: [] });
  vi.spyOn(
    TranslationsService,
    "translationControllerFindTranslationsV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    CapturesService,
    "capturesControllerListCommentsV1",
  ).mockResolvedValue({
    data: [],
    total: 0,
    hasNextPage: false,
  } as PaginatedCaptureCommentsResponseDto);
}

function mockShowcase(profileUserId: string) {
  return vi
    .spyOn(CapturesService, "capturesShowcaseControllerGetShowcaseV1")
    .mockResolvedValue({
      profileUserId,
      layout: "mosaic" as CaptureShowcaseResponseDto["layout"],
      slots: [],
      heroUsesAsCover: false,
      dailyRotation: false,
      isSupporter: false,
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
});

describe("capture feed card owner saves", () => {
  it("hides the save button when the viewer owns the active capture", async () => {
    mockViewerServices();
    signIn("u1");

    renderWithProviders(
      <CaptureFeedCard
        group={makeGroup(makeCapture())}
        onOpenViewer={vi.fn()}
      />,
    );

    expect(
      screen.queryAllByRole("button", { name: "Salvar captura" }),
    ).toHaveLength(0);
    expect(
      screen.queryAllByRole("button", { name: "Remover das salvas" }),
    ).toHaveLength(0);
    await waitFor(() =>
      expect(
        TranslationsService.translationControllerGetPreferencesV1,
      ).toHaveBeenCalled(),
    );
  });

  it("keeps the save button for other people's captures", async () => {
    mockViewerServices();
    signIn("u2");

    renderWithProviders(
      <CaptureFeedCard
        group={makeGroup(makeCapture())}
        onOpenViewer={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Salvar captura" })).toBeTruthy();
    expect(
      screen.queryAllByRole("button", { name: "Remover das salvas" }),
    ).toHaveLength(0);
    await waitFor(() =>
      expect(
        TranslationsService.translationControllerGetPreferencesV1,
      ).toHaveBeenCalled(),
    );
  });
});

describe("capture viewer owner saves", () => {
  it("shows a read-only count with the plural label and never saves", async () => {
    mockViewerServices();
    signIn("owner-1");
    const showcaseSpy = mockShowcase("owner-1");
    const capture = makeCapture({ profileUserId: "owner-1", savesCount: 3 });
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockResolvedValue(capture);
    const saveSpy = vi
      .spyOn(CapturesService, "capturesControllerSaveV1")
      .mockResolvedValue({ isSavedByViewer: true });

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    const stats = await screen.findAllByRole("img", {
      name: "Salva 3 vezes",
    });
    expect(stats.length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("button", { name: "Salvar" })).toHaveLength(0);

    fireEvent.click(stats[0]!);

    expect(saveSpy).not.toHaveBeenCalled();
    await waitFor(() => expect(showcaseSpy).toHaveBeenCalled());
  });

  it("keeps the save toggle for other people's captures", async () => {
    mockViewerServices();
    signIn("viewer-1");
    const capture = makeCapture({
      profileUserId: "author-1",
      savesCount: null,
    });
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockResolvedValue(capture);

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    const toggles = await screen.findAllByRole("button", { name: "Salvar" });
    expect(toggles.length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("img", { name: /Salva/ })).toHaveLength(0);
  });
});

describe("capture viewer owner highlights", () => {
  it("offers the owner a way to use the capture as the profile cover", async () => {
    mockViewerServices();
    signIn("owner-1");
    const showcase = mockShowcase("owner-1");
    const capture = makeCapture({ profileUserId: "owner-1" });
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockResolvedValue(capture);
    const setCover = vi
      .spyOn(CapturesService, "capturesShowcaseControllerSetCoverCaptureV1")
      .mockResolvedValue({
        profileUserId: "owner-1",
        layout: "mosaic" as CaptureShowcaseResponseDto["layout"],
        slots: [],
        coverCapture: capture,
        heroUsesAsCover: false,
        dailyRotation: false,
        isSupporter: false,
      });

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    const coverButtons = await screen.findAllByRole("button", {
      name: "Usar como capa",
    });
    expect(coverButtons.length).toBeGreaterThan(0);

    fireEvent.click(coverButtons[coverButtons.length - 1]!);

    await waitFor(() => expect(setCover).toHaveBeenCalledWith(capture.id));
    await waitFor(() => expect(showcase).toHaveBeenCalled());
  });

  it("removes the cover on a second tap without letting the featured capture take it back", async () => {
    mockViewerServices();
    signIn("owner-1");
    const capture = makeCapture({ profileUserId: "owner-1" });
    const other = makeCapture({ id: "capture-2", profileUserId: "owner-1" });
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockResolvedValue(capture);
    vi.spyOn(
      CapturesService,
      "capturesShowcaseControllerGetShowcaseV1",
    ).mockResolvedValue({
      profileUserId: "owner-1",
      layout: "mosaic" as CaptureShowcaseResponseDto["layout"],
      slots: [
        { position: 0, capture, crop: null },
        { position: 1, capture: other, crop: null },
      ] as never,
      coverCapture: capture,
      heroUsesAsCover: true,
      dailyRotation: false,
      isSupporter: false,
    });
    const update = vi
      .spyOn(CapturesService, "capturesShowcaseControllerUpdateShowcaseV1")
      .mockResolvedValue({} as never);

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    const activeButtons = await screen.findAllByRole("button", {
      name: "Capa do perfil",
    });
    fireEvent.click(activeButtons[activeButtons.length - 1]!);

    await waitFor(() => expect(update).toHaveBeenCalled());
    expect(update.mock.calls[0]![0]).toMatchObject({
      coverCaptureId: null,
      heroUsesAsCover: false,
      slots: [
        { captureId: capture.id, crop: null },
        { captureId: "capture-2", crop: null },
      ],
    });
  });

  it("hides the highlight actions from visitors", async () => {
    mockViewerServices();
    signIn("viewer-1");
    const capture = makeCapture({ profileUserId: "author-1" });
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockResolvedValue(capture);

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    expect(
      (await screen.findAllByRole("button", { name: "Salvar" })).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryAllByRole("button", { name: "Usar como capa" }),
    ).toHaveLength(0);
    expect(screen.queryByText("Destacar")).toBeNull();
  });
});
