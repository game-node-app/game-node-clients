// @vitest-environment jsdom
/* global IntersectionObserverCallback, IntersectionObserverInit */
import type { ReactElement, ReactNode } from "react";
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
  ApiError,
  CapturesService,
  ProfileService,
  type CaptureFeedGroupDto,
  type CaptureResponseDto,
  type ShowcaseSlotResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptureFeedCard } from "../../../../../packages/ui/src/components/captures/feed/CaptureFeedCard";
import { CaptureFeedView } from "../../../../../packages/ui/src/components/captures/feed/CaptureFeedView";
import { HomeCapturesShowcase } from "../../../../../packages/ui/src/components/captures/feed/HomeCapturesShowcase";
import {
  CaptureEmptyState,
  CapturePartialFailureCard,
  CaptureQuotaFullCard,
} from "../../../../../packages/ui/src/components/captures/primitives/CaptureEdgeStates";
import { CaptureTile } from "../../../../../packages/ui/src/components/captures/primitives/CaptureTile";
import {
  isCaptureDailyLimitError,
  isCaptureQuotaExceededError,
} from "../../../../../packages/ui/src/components/captures/hooks/useCaptureMutations";
import { CaptureShowcaseGrid } from "../../../../../packages/ui/src/components/captures/showcase/CaptureShowcaseGrid";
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
    "captures.common.upload": "Enviar capturas",
    "captures.common.uploadShort": "Enviar",
    "captures.common.unknownGame": "Nenhum jogo vinculado",
    "captures.common.hoursPlayed": "{{hours}} h jogadas",
    "captures.common.atHours": "às {{hours}} h",
    "captures.viewer.spoilerLabel": "Spoiler",
    "captures.viewer.spoilerClickReveal": "Clique para revelar",
    "captures.viewer.ownerSpoilerPill": "Spoiler · visível só para você",
    "captures.viewer.position": "{{current}} de {{total}}",
    "captures.viewer.galleryOf": "Capturas de {{username}}",
    "captures.showcase.featured": "Destaque",
    "captures.showcase.pinned": "No showcase",
    "captures.showcase.pin": "Fixar no showcase",
    "captures.edge.emptyTitle": "Nenhuma captura ainda",
    "captures.edge.emptyDescription":
      "Suas capturas de PC, console ou celular viram um showcase.",
    "captures.edge.emptyAction": "Enviar primeira captura",
    "captures.edge.emptyVisitor": "{{username}} ainda não publicou capturas.",
    "captures.edge.failedTitle":
      "Falha ao enviar {{failed}} de {{total}} capturas",
    "captures.edge.failedDescription":
      "A conexão caiu durante o envio. Suas legendas foram mantidas.",
    "captures.edge.itemTimedOut": "Tempo esgotado",
    "captures.edge.itemPublished": "Publicada",
    "captures.edge.retryFailed": "Tentar novamente ({{count}})",
    "captures.edge.quotaFullTitle": "Seu {{limit}} está cheio",
    "captures.edge.quotaFullDescription":
      "Suas {{count}} capturas publicadas continuam online.",
    "captures.edge.quotaFullSummary":
      "{{used}} de {{limit}} usados · {{count}} capturas",
    "captures.edge.manageCaptures": "Gerenciar e remover capturas",
    "captures.edge.supporterUpsellTitle": "Precisa de 50 GB e 4K?",
    "captures.edge.supporterUpsellDesc":
      "Supporters mantêm os servidores do GameNode no ar.",
    "captures.edge.supporterUpsellCta": "Conhecer o GameNode Supporter →",
    "captures.feed.title": "Feed de capturas",
    "captures.feed.followingTab": "Seguindo",
    "captures.feed.allTab": "Comunidade",
    "captures.feed.publishedMultiple": "publicou {{count}} capturas",
    "captures.feed.publishedOne": "publicou uma captura",
    "captures.feed.spoilerTitle": "Spoiler de {{game}}",
    "captures.feed.spoilerSubtitle":
      "Depois das {{threshold}} h · você está com {{viewerHours}} h · Toque para revelar",
    "captures.feed.spoilerSubtitleNoHours":
      "Marcado como spoiler · Toque para revelar",
    "captures.feed.seeAll": "Ver feed de capturas",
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

function makeSlot(
  capture: CaptureResponseDto,
  position: number,
): ShowcaseSlotResponseDto {
  return { position, capture, crop: null };
}

function makeGroup(
  captures: CaptureResponseDto[],
  overrides: Partial<CaptureFeedGroupDto> = {},
): CaptureFeedGroupDto {
  return {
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
    captures,
    ...overrides,
  };
}

function renderWithProviders(
  ui: ReactNode,
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
) {

  return {
    ...render(
      <QueryClientProvider client={queryClient}>
        <MantineProvider>
          <UIProvider
            presenters={{ Link: PresenterLink }}
            hooks={{
              useRouter: () => ({
                pathname: "/home",
                asPath: "/home",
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
    ),
    queryClient,
  };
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
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("capture upload errors", () => {
  const apiError = (status: number, body: unknown) =>
    new ApiError(
      { method: "POST", url: "/v1/captures/upload" },
      {
        url: "/v1/captures/upload",
        ok: false,
        status,
        statusText: "",
        body,
      },
      "failed",
    );

  it("recognizes the free daily upload limit apart from the storage quota", () => {
    const daily = apiError(429, {
      code: "CAPTURE_DAILY_LIMIT_REACHED",
      dailyLimit: 300,
    });

    expect(isCaptureDailyLimitError(daily)).toBe(true);
    expect(isCaptureQuotaExceededError(daily)).toBe(false);
    expect(
      isCaptureDailyLimitError(apiError(429, { message: "throttled" })),
    ).toBe(false);
    expect(
      isCaptureDailyLimitError(
        apiError(413, { code: "CAPTURE_QUOTA_EXCEEDED" }),
      ),
    ).toBe(false);
  });
});

describe("CaptureTile", () => {
  it("renders the default capture image from the API URL", () => {
    renderWithProviders(
      <CaptureTile capture={makeCapture({ caption: "Brittle Hollow" })} />,
    );

    const image = screen.getByAltText("Brittle Hollow");

    expect(image.getAttribute("src")).toBe(IMAGE_URL);
    expect(image.className).toContain("object-cover");
  });

  it("blurs a visitor spoiler until it is revealed", () => {
    const capture = makeCapture({
      caption: "Cena secreta",
      isSpoiler: true,
      viewerShouldBlur: true,
    });
    const onClick = vi.fn();
    const { container } = renderWithProviders(
      <CaptureTile capture={capture} onClick={onClick} />,
    );

    expect(container.querySelector(".blur-xl")).toBeTruthy();
    expect(screen.getByText("Clique para revelar")).toBeTruthy();

    fireEvent.click(screen.getByText("Clique para revelar"));

    expect(container.querySelector(".blur-xl")).toBeNull();
    expect(screen.queryByText("Clique para revelar")).toBeNull();
    expect(screen.getByAltText("Cena secreta")).toBeTruthy();
    // Revealing the spoiler must not open the viewer.
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps the owner spoiler crisp and labels it as owner-only", () => {
    const { container } = renderWithProviders(
      <CaptureTile
        capture={makeCapture({
          caption: "Cena secreta",
          isSpoiler: true,
          viewerShouldBlur: false,
        })}
        isOwner
      />,
    );

    expect(screen.getByText("Spoiler · visível só para você")).toBeTruthy();
    expect(container.querySelector(".blur-xl")).toBeNull();
    expect(screen.getByAltText("Cena secreta")).toBeTruthy();
  });

  it("renders the selected state with a checkmark badge", () => {
    const { container } = renderWithProviders(
      <CaptureTile capture={makeCapture()} selected />,
    );

    const tile = container.querySelector('[data-selected="true"]');

    expect(tile).toBeTruthy();
    expect(tile?.querySelector(".bg-brand")).toBeTruthy();
  });
});

describe("CaptureEdgeStates", () => {
  it("offers the upload CTA to the owner of an empty gallery", () => {
    const onUpload = vi.fn();
    renderWithProviders(<CaptureEmptyState isOwner onUpload={onUpload} />);

    expect(screen.getByText("Nenhuma captura ainda")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Enviar primeira captura" }),
    );

    expect(onUpload).toHaveBeenCalledTimes(1);
  });

  it("shows only the visitor message on someone else's empty gallery", () => {
    renderWithProviders(<CaptureEmptyState isOwner={false} username="alice" />);

    expect(screen.getByText("alice ainda não publicou capturas.")).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("wires retry on the partial failure card", () => {
    const onRetryFailed = vi.fn();
    renderWithProviders(
      <CapturePartialFailureCard
        publishedFiles={[{ filename: "published.png" }]}
        failedFiles={[{ filename: "failed.png" }]}
        onRetryFailed={onRetryFailed}
      />,
    );

    expect(screen.getByText("Falha ao enviar 1 de 2 capturas")).toBeTruthy();
    expect(screen.getByText("failed.png")).toBeTruthy();
    expect(screen.getByText("published.png")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Salvar rascunho" })).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: "Tentar novamente (1)" }),
    );

    expect(onRetryFailed).toHaveBeenCalledTimes(1);
  });

  it("wires the quota actions to manage captures and the Supporter upsell", () => {
    const onManageCaptures = vi.fn();
    const onExploreSupporter = vi.fn();
    renderWithProviders(
      <CaptureQuotaFullCard
        usedBytes={10 * 1024 ** 3}
        limitBytes={10 * 1024 ** 3}
        totalCaptures={12}
        onManageCaptures={onManageCaptures}
        onExploreSupporter={onExploreSupporter}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Gerenciar e remover capturas" }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Conhecer o GameNode Supporter →",
      }),
    );

    expect(onManageCaptures).toHaveBeenCalledTimes(1);
    expect(onExploreSupporter).toHaveBeenCalledTimes(1);
  });
});

describe("CaptureShowcaseGrid", () => {
  const mosaicSlots = [
    makeSlot(makeCapture({ id: "c1" }), 0),
    makeSlot(makeCapture({ id: "c2", imageUrl: IMAGE_URL }), 1),
    makeSlot(makeCapture({ id: "c3", imageUrl: IMAGE_URL }), 2),
  ];

  it("renders the mosaic layout with the hero caption and slot clicks", () => {
    const onSlotClick = vi.fn();
    const { container } = renderWithProviders(
      <CaptureShowcaseGrid
        layout="mosaic"
        slots={mosaicSlots}
        heroCaptionOverride="Explorando Brittle Hollow"
        onSlotClick={onSlotClick}
      />,
    );

    expect(container.querySelector('[data-layout="mosaic"]')).toBeTruthy();
    expect(
      screen.getAllByText("Explorando Brittle Hollow").length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Destaque").length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole("button", { name: "Outer Wilds" })[0]);

    expect(onSlotClick).toHaveBeenCalledWith(0, mosaicSlots[0].capture);
  });

  it("renders the ultrawide hero with its caption", () => {
    const { container } = renderWithProviders(
      <CaptureShowcaseGrid
        layout="ultrawide"
        slots={mosaicSlots}
        heroCaptionOverride="Panorama do espaço"
      />,
    );

    expect(container.querySelector('[data-layout="ultrawide"]')).toBeTruthy();
    expect(screen.getByText("Panorama do espaço")).toBeTruthy();
    const strip = container.querySelector('[data-layout="ultrawide"] .grid');
    expect(strip?.className).toContain("grid-cols-2");
    expect(strip?.className).toContain("sm:grid-cols-6");
  });

  it("uses two columns for panorama strips on phones", () => {
    const { container } = renderWithProviders(
      <CaptureShowcaseGrid layout="panorama" slots={mosaicSlots} />,
    );

    const strips = container.querySelectorAll('[data-layout="panorama"] .grid');
    expect(strips.length).toBeGreaterThan(0);
    for (const strip of Array.from(strips)) {
      expect(strip.className).toContain("grid-cols-2");
      expect(strip.className).toContain("sm:grid-cols-3");
    }
  });

  it("renders the grid layout and reports the clicked slot index", () => {
    const onSlotClick = vi.fn();
    const slots = [
      makeSlot(makeCapture({ id: "g1", caption: "Frame 1" }), 0),
      makeSlot(makeCapture({ id: "g2", caption: "Frame 2" }), 1),
      makeSlot(makeCapture({ id: "g3", caption: "Frame 3" }), 2),
    ];
    const { container } = renderWithProviders(
      <CaptureShowcaseGrid
        layout="grid"
        slots={slots}
        onSlotClick={onSlotClick}
      />,
    );

    expect(container.querySelector('[data-layout="grid"]')).toBeTruthy();
    expect(screen.getAllByAltText(/^Frame /)).toHaveLength(3);

    fireEvent.click(screen.getByRole("button", { name: "Frame 2" }));

    expect(onSlotClick).toHaveBeenCalledWith(1, slots[1].capture);
  });

  it("keeps cell metadata hidden until hover on touch widths", () => {
    const { container } = renderWithProviders(
      <CaptureShowcaseGrid layout="grid" slots={mosaicSlots} />,
    );

    const metas = Array.from(
      container.querySelectorAll('[data-slot="capture-tile-meta"]'),
    );

    expect(metas.length).toBeGreaterThan(0);
    for (const meta of metas) {
      expect(meta.className).toContain("opacity-0");
      expect(meta.className).not.toContain("sm:opacity-0");
    }
  });
});

describe("CaptureFeedCard", () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, "clipboard");
    vi.restoreAllMocks();
  });

  it("shares the author's public address instead of the id page", async () => {
    vi.spyOn(
      ProfileService,
      "profileControllerFindOneByIdV1",
    ).mockResolvedValue({
      userId: "u1",
      username: "alice",
      slug: "alice",
      avatar: null,
      banner: null,
    } as never);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });

    const { queryClient } = renderWithProviders(
      <CaptureFeedCard
        group={makeGroup([makeCapture()])}
        onOpenViewer={vi.fn()}
      />,
    );
    await waitFor(() =>
      expect(
        queryClient.getQueryData(["userProfile", "u1", null]),
      ).toBeTruthy(),
    );

    fireEvent.click(screen.getByRole("button", { name: "actions.share" }));

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith("https://gamenode.app/alice"),
    );
  });

  it("renders the grouped multi-capture counter and slides to the next one", () => {
    const first = makeCapture({ id: "a", caption: "Primeira" });
    const second = makeCapture({ id: "b", caption: "Segunda" });
    const onOpenViewer = vi.fn();

    renderWithProviders(
      <CaptureFeedCard
        group={makeGroup([first, second])}
        onOpenViewer={onOpenViewer}
      />,
    );

    expect(screen.getByText("1/2")).toBeTruthy();
    expect(screen.getByText("Primeira")).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "2 de 2" })[0]);

    expect(screen.getByText("2/2")).toBeTruthy();
    expect(screen.getByText("Segunda")).toBeTruthy();
    expect(screen.queryByText("Primeira")).toBeNull();
  });

  it("reveals the smart spoiler card on click", () => {
    const onOpenViewer = vi.fn();
    const { container } = renderWithProviders(
      <CaptureFeedCard
        group={makeGroup([
          makeCapture({
            id: "spoiler",
            caption: "Cena secreta",
            viewerShouldBlur: true,
            isSpoiler: true,
            spoilerThresholdMinutes: 300,
            viewerPlaytimeMinutes: 60,
          }),
        ])}
        onOpenViewer={onOpenViewer}
      />,
    );

    expect(screen.getByText("Spoiler de Outer Wilds")).toBeTruthy();
    expect(screen.getByText(/Depois das 5 h/)).toBeTruthy();
    expect(container.querySelector('img[alt="Cena secreta"]')).toBeNull();

    fireEvent.click(screen.getByText("Spoiler de Outer Wilds"));

    expect(screen.queryByText("Spoiler de Outer Wilds")).toBeNull();
    expect(screen.getByAltText("Cena secreta")).toBeTruthy();
    expect(onOpenViewer).not.toHaveBeenCalled();
  });

  it("shows a staff role badge outside the author link and hides it for plain users", async () => {
    function seededClient(roles: string[]) {
      const client = new QueryClient({
        defaultOptions: { queries: { retry: false, staleTime: Infinity } },
      });
      client.setQueryData(["userProfile", "u1", null], {
        userId: "u1",
        username: "alice",
        roles,
      });
      return client;
    }

    const staffView = renderWithProviders(
      <CaptureFeedCard group={makeGroup([makeCapture()])} onOpenViewer={vi.fn()} />,
      seededClient(["mod"]),
    );
    await waitFor(() =>
      expect(
        staffView.getByTestId("user-role-badge").getAttribute("data-role"),
      ).toBe("mod"),
    );
    const badge = staffView.getByTestId("user-role-badge");
    const authorLink = staffView.container.querySelector(
      'a[href="/profile/u1"]',
    );
    expect(authorLink?.contains(badge)).toBe(false);
    cleanup();

    const plainView = renderWithProviders(
      <CaptureFeedCard group={makeGroup([makeCapture()])} onOpenViewer={vi.fn()} />,
      seededClient(["user"]),
    );
    await waitFor(() =>
      expect(plainView.container.textContent).toContain("alice"),
    );
    expect(plainView.queryByTestId("user-role-badge")).toBeNull();
  });
});

describe("CaptureFeedView", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("opens on the Community feed and lets signed-in viewers opt into Following", async () => {
    useSession.mockReturnValue({
      data: { user: { id: "viewer-1" } },
      isPending: false,
    });
    const spy = vi
      .spyOn(CapturesService, "capturesControllerGetFeedV1")
      .mockResolvedValue({
        data: [],
        nextCursor: null,
        hasNextPage: false,
      });

    renderWithProviders(<CaptureFeedView onOpenViewer={vi.fn()} />);

    // Community is the default, for signed-in viewers too.
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith("all", undefined, undefined, 10),
    );
    expect(
      screen.getByRole("radio", { name: "Comunidade", checked: true }),
    ).toBeTruthy();
    // Community is the default, so it leads the tab order.
    expect(
      screen
        .getAllByRole("radio")
        .map(
          (radio) =>
            document.querySelector(`label[for="${radio.id}"]`)?.textContent,
        ),
    ).toEqual(["Comunidade", "Seguindo"]);

    fireEvent.click(screen.getByRole("radio", { name: "Seguindo" }));

    expect(
      screen.getByRole("radio", { name: "Seguindo", checked: true }),
    ).toBeTruthy();

    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith("following", undefined, undefined, 10),
    );
  });
});

describe("HomeCapturesShowcase", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("links to /captures, renders the editorial mosaic, and opens the viewer on click", async () => {
    const first = makeCapture({ id: "home-1", caption: "Luz no horizonte" });
    const second = makeCapture({ id: "home-2", caption: "Outro ângulo" });
    const group = makeGroup([first, second], { id: "grp-1" });
    const spy = vi
      .spyOn(CapturesService, "capturesControllerGetFeedV1")
      .mockResolvedValueOnce({
        data: [group],
        nextCursor: null,
        hasNextPage: false,
      });

    const onOpenViewer = vi.fn();
    renderWithProviders(<HomeCapturesShowcase onOpenViewer={onOpenViewer} />);

    // The Home mosaic follows the feed default and always shows Community.
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith("all", undefined, undefined, 5),
    );

    const feedLink = screen.getByRole("link", { name: "Ver feed de capturas" });
    expect(feedLink.getAttribute("href")).toBe("/captures");

    const tileButton = await screen.findByRole("button", {
      name: "Outer Wilds — alice",
    });
    expect(screen.getByText("Luz no horizonte")).toBeTruthy();
    expect(screen.getByText("2")).toBeTruthy();

    fireEvent.click(tileButton);
    expect(onOpenViewer).toHaveBeenCalledWith(
      [first, second],
      0,
      "Capturas de alice",
    );
  });

  it("keeps spoiler captures blurred until revealed and shows the empty state when there are no captures", async () => {
    const spoilerCapture = makeCapture({
      id: "home-spoiler",
      caption: "Final secreto",
      viewerShouldBlur: true,
      isSpoiler: true,
    });
    const spy = vi.spyOn(CapturesService, "capturesControllerGetFeedV1");
    spy.mockResolvedValueOnce({
      data: [makeGroup([spoilerCapture], { id: "grp-spoiler" })],
      nextCursor: null,
      hasNextPage: false,
    });

    const onOpenViewer = vi.fn();
    renderWithProviders(<HomeCapturesShowcase onOpenViewer={onOpenViewer} />);

    const revealButton = await screen.findByText("Spoiler de Outer Wilds");
    fireEvent.click(revealButton);
    expect(onOpenViewer).not.toHaveBeenCalled();

    const tileButton = screen.getByRole("button", {
      name: "Outer Wilds — alice",
    });
    fireEvent.click(tileButton);
    expect(onOpenViewer).toHaveBeenCalledWith(
      [spoilerCapture],
      0,
      "Capturas de alice",
    );

    cleanup();

    spy.mockResolvedValueOnce({
      data: [],
      nextCursor: null,
      hasNextPage: false,
    });
    const onOpenUpload = vi.fn();
    renderWithProviders(
      <HomeCapturesShowcase
        onOpenViewer={vi.fn()}
        onOpenUpload={onOpenUpload}
      />,
    );

    expect(await screen.findByText("Nenhuma captura ainda")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Enviar capturas" }));
    expect(onOpenUpload).toHaveBeenCalledTimes(1);
  });

  it("auto-loads the next cursor page on scroll intersection and retries cleanly on error", async () => {
    const observers: Array<{
      callback: IntersectionObserverCallback;
      target: Element | null;
      options?: IntersectionObserverInit;
    }> = [];
    class MockIntersectionObserver {
      private record: (typeof observers)[number];
      constructor(
        callback: IntersectionObserverCallback,
        options?: IntersectionObserverInit,
      ) {
        this.record = { callback, target: null, options };
        observers.push(this.record);
      }
      observe = (target: Element) => {
        this.record.target = target;
      };
      disconnect = vi.fn();
      unobserve = vi.fn();
      takeRecords = () => [];
      root = null;
      rootMargin = "";
      thresholds = [];
    }
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

    const firstGroup = makeGroup(
      [makeCapture({ id: "page1-cap", caption: "First page shot" })],
      { id: "grp-page-1" },
    );
    const secondGroup = makeGroup(
      [makeCapture({ id: "page2-cap", caption: "Second page shot" })],
      { id: "grp-page-2" },
    );
    const spy = vi.spyOn(CapturesService, "capturesControllerGetFeedV1");
    spy
      .mockResolvedValueOnce({
        data: [firstGroup],
        nextCursor: "cursor-page-2",
        hasNextPage: true,
      })
      .mockRejectedValueOnce(new Error("transient failure"))
      .mockResolvedValueOnce({
        data: [secondGroup],
        nextCursor: null,
        hasNextPage: false,
      });

    renderWithProviders(<CaptureFeedView onOpenViewer={vi.fn()} />);

    expect(await screen.findByText("First page shot")).toBeTruthy();
    expect(spy).toHaveBeenNthCalledWith(1, "all", undefined, undefined, 10);

    // Wait for the rAF-deferred SimpleInfiniteLoader to mount and observe.
    await waitFor(() => {
      expect(observers.some((o) => o.target !== null)).toBe(true);
    });
    const activeObserver = observers.find((o) => o.target !== null)!;
    expect(activeObserver.options).toEqual(
      expect.objectContaining({ rootMargin: "0px 0px 100% 0px" }),
    );

    const target = activeObserver.target!;
    vi.spyOn(target, "getBoundingClientRect").mockReturnValue({
      top: 100,
      bottom: 120,
      left: 0,
      right: 100,
      width: 100,
      height: 20,
      x: 0,
      y: 100,
      toJSON: () => ({}),
    });

    await act(async () => {
      activeObserver.callback(
        [
          {
            isIntersecting: true,
            time: 600,
            target,
            rootBounds: {
              top: 0,
              bottom: 800,
              left: 0,
              right: 1000,
              width: 1000,
              height: 800,
              x: 0,
              y: 0,
              toJSON: () => ({}),
            },
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      );
    });

    // Next-page failure keeps page 1 visible and shows inline retry.
    const retryButton = await screen.findByRole("button", {
      name: "actions.retry",
    });
    expect(screen.getByText("First page shot")).toBeTruthy();
    expect(spy).toHaveBeenNthCalledWith(
      2,
      "all",
      "cursor-page-2",
      undefined,
      10,
    );

    fireEvent.click(retryButton);

    expect(await screen.findByText("Second page shot")).toBeTruthy();
    expect(spy).toHaveBeenNthCalledWith(
      3,
      "all",
      "cursor-page-2",
      undefined,
      10,
    );
  });
});
