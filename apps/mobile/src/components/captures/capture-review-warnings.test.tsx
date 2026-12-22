// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import type { ReactNode } from "react";
import { MantineProvider } from "@mantine/core";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CapturesService,
  ProfileService,
  TranslationsService,
  type CaptureResponseDto,
  type PaginatedCapturesResponseDto,
  type ProfileResponseDto,
  type UserCapturesSummaryResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileCapturesGalleryView } from "../../../../../packages/ui/src/components/captures/gallery/ProfileCapturesGalleryView";
import { CaptureEditModal } from "../../../../../packages/ui/src/components/captures/viewer/CaptureEditModal";
import { CaptureViewerModal } from "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerModal";
import { CaptureUsageWarningModal } from "../../../../../packages/ui/src/components/captures/warnings/CaptureUsageWarningModal";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";

const { useSession, localeState } = vi.hoisted(() => ({
  useSession: vi.fn<
    () => {
      isPending: boolean;
      data: { user: { id: string } } | null;
    }
  >(),
  localeState: { language: "pt-BR" as "en" | "pt-BR" },
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@repo/locales", async () => {
  const en = (
    await import(
      "../../../../../packages/locales/src/translations/json/en.json"
    )
  ).default as Record<string, unknown>;
  const ptBR = (
    await import(
      "../../../../../packages/locales/src/translations/json/pt-BR.json"
    )
  ).default as Record<string, unknown>;

  const lookup = (dictionary: Record<string, unknown>, path: string) =>
    path.split(".").reduce<unknown>((current, key) => {
      if (current && typeof current === "object") {
        return (current as Record<string, unknown>)[key];
      }
      return undefined;
    }, dictionary);

  const translate = (key: string, values?: Record<string, unknown>): string => {
    const dictionary = localeState.language === "pt-BR" ? ptBR : en;
    const count = values?.count;
    const pluralKey =
      typeof count === "number"
        ? `${key}_${count === 1 ? "one" : "other"}`
        : null;
    const template =
      (pluralKey ? lookup(dictionary, pluralKey) : undefined) ??
      lookup(dictionary, key) ??
      key;

    if (typeof template !== "string") return key;

    return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
      String(values?.[name] ?? ""),
    );
  };

  return {
    useI18nContext: () => ({ language: localeState.language }),
    useTranslation: () => ({
      t: translate,
      i18n: {
        resolvedLanguage: localeState.language,
        language: localeState.language,
      },
    }),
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

function makeSummary(
  overrides: Partial<UserCapturesSummaryResponseDto> = {},
): UserCapturesSummaryResponseDto {
  return {
    totalCaptures: 3,
    totalGames: 1,
    totalLikes: 12,
    showcaseCount: 1,
    firstCaptureAt: "2024-03-01T00:00:00.000Z",
    palette: [],
    topMoments: [],
    mostPhotographedGame: null,
    gamesBreakdown: [],
    ...overrides,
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
          {ui}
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

function mockViewerServices(capture: CaptureResponseDto) {
  vi.spyOn(
    TranslationsService,
    "translationControllerGetPreferencesV1",
  ).mockResolvedValue({ autoTranslate: false, keepOriginal: [] });
  vi.spyOn(
    TranslationsService,
    "translationControllerFindTranslationsV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    CapturesService,
    "capturesControllerFindOneByIdV1",
  ).mockResolvedValue(capture);
  vi.spyOn(
    CapturesService,
    "capturesControllerListCommentsV1",
  ).mockResolvedValue({
    data: [],
    total: 0,
    hasNextPage: false,
  } as never);
  vi.spyOn(
    CapturesService,
    "capturesShowcaseControllerGetShowcaseV1",
  ).mockResolvedValue({
    profileUserId: capture.profileUserId,
    layout: "mosaic" as never,
    slots: [],
    heroUsesAsCover: false,
    dailyRotation: false,
    isSupporter: false,
  });
}

async function openViewerDeleteModal() {
  const menuButtons = screen.getAllByRole("button", { name: "Mostrar mais" });
  fireEvent.click(menuButtons[0]!);
  const item = await screen.findByRole("menuitem", { name: "Excluir" });
  fireEvent.click(item);
}

async function expectWarningCopy(title: string, body: string) {
  await waitFor(() => {
    expect(warningSlot("capture-usage-warning-title")?.textContent).toBe(title);
    expect(warningSlot("capture-usage-warning-body")?.textContent).toBe(body);
  });
}

async function expectNoWarning() {
  await waitFor(() => {
    expect(warningSlot("capture-usage-warning-card")).toBeNull();
  });
}

function mockGalleryServices(captures: CaptureResponseDto[]) {
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    userId: "u1",
    username: "alice",
  } as unknown as ProfileResponseDto);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetUserSummaryV1",
  ).mockResolvedValue(makeSummary({ totalCaptures: captures.length }));
  vi.spyOn(
    CapturesService,
    "capturesAlbumsControllerListUserAlbumsV1",
  ).mockResolvedValue([]);
  vi.spyOn(
    CapturesService,
    "capturesControllerFindAllForUserV1",
  ).mockResolvedValue({
    data: captures,
    nextCursor: null,
    hasNextPage: false,
  } as PaginatedCapturesResponseDto);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetProcessingStatusV1",
  ).mockResolvedValue({
    processing: [],
    failed: [],
    processingCount: 0,
    failedCount: 0,
    maxProcessing: 30,
  });
  return vi
    .spyOn(CapturesService, "capturesControllerBulkActionV1")
    .mockResolvedValue({ affectedCount: captures.length });
}

function selectGalleryCapture(caption: string) {
  const buttons = screen.getAllByRole("button", { name: "selecionadas" });
  const button = buttons.find((entry) =>
    entry.parentElement?.querySelector(`img[alt="${caption}"]`),
  );

  if (!button) {
    throw new Error(`Could not find select button for ${caption}`);
  }

  fireEvent.click(button);
}

function warningSlot(slot: string) {
  return document.querySelector(`[data-slot="${slot}"]`);
}

function warningAction(slot: "cancel" | "confirm") {
  return warningSlot(`capture-usage-warning-${slot}`) as HTMLElement | null;
}

beforeEach(() => {
  localeState.language = "pt-BR";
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

describe("CaptureUsageWarningModal", () => {
  const capture = makeCapture();
  const secondCapture = makeCapture({
    id: "capture-2",
    imageUrl: "https://cdn.test/captures/two.png",
  });

  const cases = [
    {
      name: "delete single",
      props: {
        action: "delete" as const,
        bulk: false,
        gameName: "Outer Wilds",
      },
      title: "Apagar captura usada em uma avaliação?",
      body: "Ela também some da sua avaliação de Outer Wilds. O texto continua lá.",
      confirm: "Apagar",
    },
    {
      name: "private single",
      props: {
        action: "private" as const,
        bulk: false,
        gameName: "Outer Wilds",
      },
      title: "Deixar esta captura privada?",
      body: "Ela deixa de aparecer na sua avaliação de Outer Wilds. Se você publicar a avaliação de novo com ela no texto, ela volta a ser pública.",
      confirm: "Deixar privada",
    },
    {
      name: "followers single",
      props: {
        action: "followers" as const,
        bulk: false,
        gameName: "Outer Wilds",
      },
      title: "Deixar esta captura visível só para seguidores?",
      body: "Ela deixa de aparecer na sua avaliação de Outer Wilds para quem não te segue. Se você publicar a avaliação de novo com ela no texto, ela volta a ser pública.",
      confirm: "Deixar para seguidores",
    },
    {
      name: "delete bulk",
      props: { action: "delete" as const, bulk: true },
      title: "Apagar capturas usadas em avaliações?",
      body: "Elas também somem das suas avaliações. O texto continua lá.",
      confirm: "Apagar",
    },
    {
      name: "private bulk",
      props: { action: "private" as const, bulk: true },
      title: "Deixar estas capturas privadas?",
      body: "Elas deixam de aparecer nas suas avaliações. Se você publicar a avaliação de novo com elas no texto, elas voltam a ser públicas.",
      confirm: "Deixar privadas",
    },
    {
      name: "followers bulk",
      props: { action: "followers" as const, bulk: true },
      title: "Deixar estas capturas visíveis só para seguidores?",
      body: "Elas deixam de aparecer nas suas avaliações para quem não te segue. Se você publicar a avaliação de novo com elas no texto, elas voltam a ser públicas.",
      confirm: "Deixar para seguidores",
    },
  ];

  it.each(cases)(
    "renders the $name copy, thumbnail, and action callbacks",
    async ({ props, title, body, confirm }) => {
      const onClose = vi.fn();
      const onConfirm = vi.fn();

      renderWithProviders(
        <CaptureUsageWarningModal
          opened
          onClose={onClose}
          onConfirm={onConfirm}
          captures={props.bulk ? [capture, secondCapture] : [capture]}
          action={props.action}
          bulk={props.bulk}
          gameName={props.gameName}
        />,
      );

      const titleNode = warningSlot("capture-usage-warning-title");
      const bodyNode = warningSlot("capture-usage-warning-body");

      expect(titleNode?.textContent).toBe(title);
      expect(bodyNode?.textContent).toBe(body);
      expect(warningSlot("capture-usage-warning-card")).toHaveAttribute(
        "role",
        "alertdialog",
      );
      expect(
        warningSlot("capture-usage-warning-card")?.getAttribute(
          "aria-labelledby",
        ),
      ).toBe(titleNode?.id);

      const thumbnails = document.querySelectorAll(
        '[data-slot="capture-usage-warning-thumbnail"]',
      );
      expect(thumbnails).toHaveLength(props.bulk ? 2 : 1);
      expect(thumbnails[0]).toHaveAttribute(
        "src",
        "https://cdn.test/captures/one.png",
      );
      expect(thumbnails[0]).toHaveAttribute("alt", "");

      const cancelButton = warningAction("cancel")!;
      const confirmButton = warningAction("confirm")!;
      expect(cancelButton.textContent).toBe("Cancelar");
      expect(confirmButton.textContent).toBe(confirm);

      fireEvent.click(cancelButton);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onConfirm).not.toHaveBeenCalled();

      fireEvent.click(confirmButton);
      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    },
  );
});

describe("CaptureViewerModal delete warning gate", () => {
  it("warns before deleting a capture used in a review and keeps it on cancel", async () => {
    signIn("u1");
    const capture = makeCapture({
      profileUserId: "u1",
      reviewUsages: [
        { reviewId: "review-1", gameId: 1, gameName: "Outer Wilds" },
      ],
    });
    mockViewerServices(capture);
    const deleteSpy = vi
      .spyOn(CapturesService, "capturesControllerRemoveV1")
      .mockResolvedValue(undefined);
    const onClose = vi.fn();

    renderWithProviders(
      <CaptureViewerModal opened onClose={onClose} captures={[capture]} />,
    );

    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "Mostrar mais" }).length,
      ).toBeGreaterThan(0),
    );

    await openViewerDeleteModal();

    await expectWarningCopy(
      "Apagar captura usada em uma avaliação?",
      "Ela também some da sua avaliação de Outer Wilds. O texto continua lá.",
    );
    expect(
      document.querySelector('[data-slot="capture-usage-warning-thumbnail"]'),
    ).toHaveAttribute("src", capture.imageUrl);

    fireEvent.click(warningAction("cancel")!);

    expect(deleteSpy).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    await expectNoWarning();
    expect(
      screen.getAllByRole("button", { name: "Mostrar mais" }).length,
    ).toBeGreaterThan(0);
  });

  it("deletes exactly once when confirming the warning for a used capture", async () => {
    signIn("u1");
    const capture = makeCapture({
      profileUserId: "u1",
      reviewUsages: [
        { reviewId: "review-1", gameId: 1, gameName: "Outer Wilds" },
      ],
    });
    mockViewerServices(capture);
    const deleteSpy = vi
      .spyOn(CapturesService, "capturesControllerRemoveV1")
      .mockResolvedValue(undefined);
    const onClose = vi.fn();

    renderWithProviders(
      <CaptureViewerModal opened onClose={onClose} captures={[capture]} />,
    );

    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "Mostrar mais" }).length,
      ).toBeGreaterThan(0),
    );

    await openViewerDeleteModal();

    await expectWarningCopy(
      "Apagar captura usada em uma avaliação?",
      "Ela também some da sua avaliação de Outer Wilds. O texto continua lá.",
    );

    fireEvent.click(warningAction("confirm")!);

    await waitFor(() => expect(deleteSpy).toHaveBeenCalledTimes(1));
    expect(deleteSpy).toHaveBeenCalledWith("capture-1");
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it("keeps the simple delete confirmation when the capture has no review usage", async () => {
    signIn("u1");
    const capture = makeCapture({ profileUserId: "u1" });
    mockViewerServices(capture);
    const deleteSpy = vi
      .spyOn(CapturesService, "capturesControllerRemoveV1")
      .mockResolvedValue(undefined);
    const onClose = vi.fn();

    renderWithProviders(
      <CaptureViewerModal opened onClose={onClose} captures={[capture]} />,
    );

    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "Mostrar mais" }).length,
      ).toBeGreaterThan(0),
    );

    await openViewerDeleteModal();

    expect(await screen.findByText("Excluir?")).toBeTruthy();
    expect(warningSlot("capture-usage-warning-card")).toBeNull();
    expect(deleteSpy).not.toHaveBeenCalled();

    const dialog = screen.getByText("Excluir?").closest('[role="dialog"]');
    const confirm = [...(dialog?.querySelectorAll("button") ?? [])].find(
      (button) => button.textContent === "Excluir",
    );
    expect(confirm).toBeTruthy();
    fireEvent.click(confirm!);

    await waitFor(() => expect(deleteSpy).toHaveBeenCalledTimes(1));
    expect(deleteSpy).toHaveBeenCalledWith("capture-1");
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });
});

describe("CaptureEditModal visibility warning gate", () => {
  it("warns before saving a private visibility for a capture used in a review", async () => {
    const capture = makeCapture({
      id: "capture-1",
      profileUserId: "u1",
      caption: "  Minha legenda  ",
      reviewUsages: [
        { reviewId: "review-1", gameId: 1, gameName: "Outer Wilds" },
      ],
    });
    const updateSpy = vi
      .spyOn(CapturesService, "capturesControllerUpdateV1")
      .mockResolvedValue({ ...capture, visibility: "private" as never });
    const onClose = vi.fn();

    renderWithProviders(
      <CaptureEditModal opened onClose={onClose} capture={capture} />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Só eu" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await expectWarningCopy(
      "Deixar esta captura privada?",
      "Ela deixa de aparecer na sua avaliação de Outer Wilds. Se você publicar a avaliação de novo com ela no texto, ela volta a ser pública.",
    );
    expect(
      document.querySelector('[data-slot="capture-usage-warning-thumbnail"]'),
    ).toHaveAttribute("src", capture.imageUrl);
    expect(updateSpy).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox")).toBeTruthy();

    fireEvent.click(warningAction("cancel")!);

    expect(updateSpy).not.toHaveBeenCalled();
    await expectNoWarning();
    expect(screen.getByRole("textbox")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await expectWarningCopy(
      "Deixar esta captura privada?",
      "Ela deixa de aparecer na sua avaliação de Outer Wilds. Se você publicar a avaliação de novo com ela no texto, ela volta a ser pública.",
    );
    fireEvent.click(warningAction("confirm")!);

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(updateSpy).toHaveBeenCalledWith("capture-1", {
      caption: "Minha legenda",
      moments: [],
      isSpoiler: false,
      spoilerThresholdMinutes: null,
      visibility: "private",
    });
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it("uses followers copy when saving followers visibility with a review usage", async () => {
    const capture = makeCapture({
      profileUserId: "u1",
      reviewUsages: [{ reviewId: "review-1", gameId: 1, gameName: "Hades" }],
    });
    const updateSpy = vi
      .spyOn(CapturesService, "capturesControllerUpdateV1")
      .mockResolvedValue({ ...capture, visibility: "followers" as never });

    renderWithProviders(
      <CaptureEditModal opened onClose={vi.fn()} capture={capture} />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Seguidores" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await expectWarningCopy(
      "Deixar esta captura visível só para seguidores?",
      "Ela deixa de aparecer na sua avaliação de Hades para quem não te segue. Se você publicar a avaliação de novo com ela no texto, ela volta a ser pública.",
    );
    expect(warningAction("confirm")?.textContent).toBe(
      "Deixar para seguidores",
    );
    expect(updateSpy).not.toHaveBeenCalled();

    fireEvent.click(warningAction("cancel")!);
    expect(updateSpy).not.toHaveBeenCalled();
    await expectNoWarning();

    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await expectWarningCopy(
      "Deixar esta captura visível só para seguidores?",
      "Ela deixa de aparecer na sua avaliação de Hades para quem não te segue. Se você publicar a avaliação de novo com ela no texto, ela volta a ser pública.",
    );
    fireEvent.click(warningAction("confirm")!);

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(updateSpy).toHaveBeenCalledWith("capture-1", {
      caption: null,
      moments: [],
      isSpoiler: false,
      spoilerThresholdMinutes: null,
      visibility: "followers",
    });
  });

  it("saves public visibility immediately without warning even with usage", async () => {
    const capture = makeCapture({
      profileUserId: "u1",
      visibility: "private" as CaptureResponseDto["visibility"],
      reviewUsages: [
        { reviewId: "review-1", gameId: 1, gameName: "Outer Wilds" },
      ],
    });
    const updateSpy = vi
      .spyOn(CapturesService, "capturesControllerUpdateV1")
      .mockResolvedValue({ ...capture, visibility: "public" as never });

    renderWithProviders(
      <CaptureEditModal opened onClose={vi.fn()} capture={capture} />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Todos" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(warningSlot("capture-usage-warning-card")).toBeNull();
    expect(updateSpy).toHaveBeenCalledWith("capture-1", {
      caption: null,
      moments: [],
      isSpoiler: false,
      spoilerThresholdMinutes: null,
      visibility: "public",
    });
  });

  it("confirms a used-capture visibility warning only once on a rapid double click", async () => {
    const capture = makeCapture({
      profileUserId: "u1",
      reviewUsages: [
        { reviewId: "review-1", gameId: 1, gameName: "Outer Wilds" },
      ],
    });
    let resolveUpdate: (value: unknown) => void = () => {};
    const updateSpy = vi
      .spyOn(CapturesService, "capturesControllerUpdateV1")
      .mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveUpdate = resolve;
          }) as never,
      );

    renderWithProviders(
      <CaptureEditModal opened onClose={vi.fn()} capture={capture} />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Só eu" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await expectWarningCopy(
      "Deixar esta captura privada?",
      "Ela deixa de aparecer na sua avaliação de Outer Wilds. Se você publicar a avaliação de novo com ela no texto, ela volta a ser pública.",
    );

    const confirm = warningAction("confirm")!;
    await act(async () => {
      confirm.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      confirm.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(updateSpy).toHaveBeenCalledWith("capture-1", {
      caption: null,
      moments: [],
      isSpoiler: false,
      spoilerThresholdMinutes: null,
      visibility: "private",
    });
    await act(async () => {
      resolveUpdate({ ...capture, visibility: "private" });
    });
  });

  it("saves private visibility immediately when there is no review usage", async () => {
    const capture = makeCapture({ profileUserId: "u1" });
    const updateSpy = vi
      .spyOn(CapturesService, "capturesControllerUpdateV1")
      .mockResolvedValue({ ...capture, visibility: "private" as never });

    renderWithProviders(
      <CaptureEditModal opened onClose={vi.fn()} capture={capture} />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Só eu" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(warningSlot("capture-usage-warning-card")).toBeNull();
  });
});

describe("ProfileCapturesGalleryView bulk usage warnings", () => {
  const usedCapture = makeCapture({
    id: "used-1",
    caption: "Used shot",
    reviewUsages: [
      { reviewId: "review-1", gameId: 1, gameName: "Outer Wilds" },
    ],
  });
  const plainCapture = makeCapture({
    id: "plain-1",
    caption: "Plain shot",
    imageUrl: "https://cdn.test/captures/plain.png",
  });

  async function renderGallery(captures: CaptureResponseDto[]) {
    signIn("u1");
    const bulkSpy = mockGalleryServices(captures);

    renderWithProviders(
      <ProfileCapturesGalleryView userId="u1" onOpenViewer={vi.fn()} />,
    );

    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "selecionadas" }).length,
      ).toBeGreaterThan(0),
    );

    return bulkSpy;
  }

  it("warns on bulk delete for used captures, cancel does nothing and confirm deletes once", async () => {
    const bulkSpy = await renderGallery([usedCapture, plainCapture]);

    selectGalleryCapture("Used shot");
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    await expectWarningCopy(
      "Apagar capturas usadas em avaliações?",
      "Elas também somem das suas avaliações. O texto continua lá.",
    );
    expect(
      document.querySelector('[data-slot="capture-usage-warning-thumbnail"]'),
    ).toHaveAttribute("src", usedCapture.imageUrl);
    expect(bulkSpy).not.toHaveBeenCalled();

    fireEvent.click(warningAction("cancel")!);
    expect(bulkSpy).not.toHaveBeenCalled();
    await expectNoWarning();

    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));
    await expectWarningCopy(
      "Apagar capturas usadas em avaliações?",
      "Elas também somem das suas avaliações. O texto continua lá.",
    );
    fireEvent.click(warningAction("confirm")!);

    await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
    expect(bulkSpy).toHaveBeenCalledWith({
      captureIds: ["used-1"],
      action: "delete",
    });
  });

  it("cancels bulk private visibility warning without mutating", async () => {
    const bulkSpy = await renderGallery([usedCapture, plainCapture]);

    selectGalleryCapture("Used shot");
    fireEvent.click(screen.getByRole("button", { name: "Visibilidade" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Só eu" }));

    await expectWarningCopy(
      "Deixar estas capturas privadas?",
      "Elas deixam de aparecer nas suas avaliações. Se você publicar a avaliação de novo com elas no texto, elas voltam a ser públicas.",
    );
    expect(bulkSpy).not.toHaveBeenCalled();

    fireEvent.click(warningAction("cancel")!);
    expect(bulkSpy).not.toHaveBeenCalled();
    await expectNoWarning();
  });

  it("confirms bulk private visibility with the exact mutation", async () => {
    const bulkSpy = await renderGallery([usedCapture, plainCapture]);

    selectGalleryCapture("Used shot");
    fireEvent.click(screen.getByRole("button", { name: "Visibilidade" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Só eu" }));

    await expectWarningCopy(
      "Deixar estas capturas privadas?",
      "Elas deixam de aparecer nas suas avaliações. Se você publicar a avaliação de novo com elas no texto, elas voltam a ser públicas.",
    );
    expect(warningAction("confirm")?.textContent).toBe("Deixar privadas");
    fireEvent.click(warningAction("confirm")!);

    await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
    expect(bulkSpy).toHaveBeenCalledWith({
      captureIds: ["used-1"],
      action: "set_visibility",
      visibility: "private",
    });
  });

  it("warns on bulk followers visibility for used captures and confirms exact mutation", async () => {
    const bulkSpy = await renderGallery([usedCapture]);

    selectGalleryCapture("Used shot");
    fireEvent.click(screen.getByRole("button", { name: "Visibilidade" }));
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "Seguidores" }),
    );

    await expectWarningCopy(
      "Deixar estas capturas visíveis só para seguidores?",
      "Elas deixam de aparecer nas suas avaliações para quem não te segue. Se você publicar a avaliação de novo com elas no texto, elas voltam a ser públicas.",
    );
    expect(warningAction("confirm")?.textContent).toBe(
      "Deixar para seguidores",
    );
    expect(bulkSpy).not.toHaveBeenCalled();

    fireEvent.click(warningAction("confirm")!);

    await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
    expect(bulkSpy).toHaveBeenCalledWith({
      captureIds: ["used-1"],
      action: "set_visibility",
      visibility: "followers",
    });
  });

  it("runs public bulk visibility immediately without warning even with usage", async () => {
    const bulkSpy = await renderGallery([usedCapture]);

    selectGalleryCapture("Used shot");
    fireEvent.click(screen.getByRole("button", { name: "Visibilidade" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Todos" }));

    await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
    expect(warningSlot("capture-usage-warning-card")).toBeNull();
    expect(bulkSpy).toHaveBeenCalledWith({
      captureIds: ["used-1"],
      action: "set_visibility",
      visibility: "public",
    });
  });

  it("warns on mixed selection and passes every selected id to the delete mutation", async () => {
    const bulkSpy = await renderGallery([usedCapture, plainCapture]);

    selectGalleryCapture("Used shot");
    selectGalleryCapture("Plain shot");
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    await expectWarningCopy(
      "Apagar capturas usadas em avaliações?",
      "Elas também somem das suas avaliações. O texto continua lá.",
    );
    const thumbnails = document.querySelectorAll(
      '[data-slot="capture-usage-warning-thumbnail"]',
    );
    expect(thumbnails).toHaveLength(1);
    expect(thumbnails[0]).toHaveAttribute("src", usedCapture.imageUrl);

    fireEvent.click(warningAction("confirm")!);

    await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
    expect(bulkSpy).toHaveBeenCalledWith({
      captureIds: ["used-1", "plain-1"],
      action: "delete",
    });
  });

  it("keeps the existing confirmation flow for delete when no selected capture is used", async () => {
    const bulkSpy = await renderGallery([plainCapture]);

    selectGalleryCapture("Plain shot");
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    expect(
      await screen.findByText("Tem certeza de que deseja fazer isso?"),
    ).toBeTruthy();
    expect(warningSlot("capture-usage-warning-card")).toBeNull();
    expect(bulkSpy).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
    expect(bulkSpy).toHaveBeenCalledWith({
      captureIds: ["plain-1"],
      action: "delete",
    });
  });

  it("runs visibility immediately when no selected capture is used", async () => {
    const bulkSpy = await renderGallery([plainCapture]);

    selectGalleryCapture("Plain shot");
    fireEvent.click(screen.getByRole("button", { name: "Visibilidade" }));
    fireEvent.click(await screen.findByRole("menuitem", { name: "Só eu" }));

    await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
    expect(warningSlot("capture-usage-warning-card")).toBeNull();
    expect(bulkSpy).toHaveBeenCalledWith({
      captureIds: ["plain-1"],
      action: "set_visibility",
      visibility: "private",
    });
  });
});

describe("Post usage warnings", () => {
  const postUsage = [{ postId: "post-1", gameId: 1, gameName: "Outer Wilds" }];

  it("warns before deleting a capture used in a post", async () => {
    signIn("u1");
    const capture = makeCapture({
      profileUserId: "u1",
      postUsages: postUsage,
    });
    mockViewerServices(capture);
    const deleteSpy = vi
      .spyOn(CapturesService, "capturesControllerRemoveV1")
      .mockResolvedValue(undefined);

    renderWithProviders(
      <CaptureViewerModal opened onClose={vi.fn()} captures={[capture]} />,
    );

    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "Mostrar mais" }).length,
      ).toBeGreaterThan(0),
    );
    await openViewerDeleteModal();

    await expectWarningCopy(
      "Apagar captura usada em um post?",
      "Ela também sai do seu post sobre Outer Wilds.",
    );
    expect(deleteSpy).not.toHaveBeenCalled();
    fireEvent.click(warningAction("confirm")!);
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledTimes(1));
  });

  it("warns before making a post-used capture private or followers-only", async () => {
    const capture = makeCapture({
      id: "capture-1",
      profileUserId: "u1",
      caption: "Minha legenda",
      postUsages: postUsage,
    });
    const updateSpy = vi
      .spyOn(CapturesService, "capturesControllerUpdateV1")
      .mockResolvedValue({ ...capture, visibility: "private" as never });

    renderWithProviders(
      <CaptureEditModal opened onClose={vi.fn()} capture={capture} />,
    );

    fireEvent.click(screen.getByRole("radio", { name: "Só eu" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await expectWarningCopy(
      "Deixar esta captura privada?",
      "Ela sai do seu post sobre Outer Wilds até voltar a ser pública.",
    );
    expect(updateSpy).not.toHaveBeenCalled();
    fireEvent.click(warningAction("cancel")!);

    fireEvent.click(screen.getByRole("radio", { name: "Seguidores" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await expectWarningCopy(
      "Deixar esta captura visível só para seguidores?",
      "Só seus seguidores ainda vão vê-la no seu post sobre Outer Wilds.",
    );
    expect(updateSpy).not.toHaveBeenCalled();
    fireEvent.click(warningAction("confirm")!);
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(1));
    expect(updateSpy).toHaveBeenCalledWith("capture-1", {
      caption: "Minha legenda",
      moments: [],
      isSpoiler: false,
      spoilerThresholdMinutes: null,
      visibility: "followers",
    });
  });

  it("warns on bulk delete when captures are used in posts", async () => {
    signIn("u1");
    const usedInPost = makeCapture({
      id: "post-used",
      caption: "Post shot",
      postUsages: postUsage,
    });
    const plain = makeCapture({
      id: "plain-1",
      caption: "Plain shot",
      imageUrl: "https://cdn.test/captures/plain.png",
    });
    const bulkSpy = mockGalleryServices([usedInPost, plain]);

    renderWithProviders(
      <ProfileCapturesGalleryView userId="u1" onOpenViewer={vi.fn()} />,
    );
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", { name: "selecionadas" }).length,
      ).toBeGreaterThan(0),
    );

    selectGalleryCapture("Post shot");
    selectGalleryCapture("Plain shot");
    fireEvent.click(screen.getByRole("button", { name: "Excluir" }));

    await expectWarningCopy(
      "Apagar capturas usadas em posts?",
      "Elas também saem dos seus posts.",
    );
    expect(
      document.querySelectorAll(
        '[data-slot="capture-usage-warning-thumbnail"]',
      ),
    ).toHaveLength(1);
    expect(bulkSpy).not.toHaveBeenCalled();
    fireEvent.click(warningAction("confirm")!);
    await waitFor(() => expect(bulkSpy).toHaveBeenCalledTimes(1));
    expect(bulkSpy).toHaveBeenCalledWith({
      captureIds: ["post-used", "plain-1"],
      action: "delete",
    });
  });
});
