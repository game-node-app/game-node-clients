// @vitest-environment jsdom
import React from "react";
import { MantineProvider } from "@mantine/core";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MobileSidebarMenu } from "@/components/sidebar/MobileSidebarMenu";
import type { SeasonEvents } from "../../../../../packages/ui/src/components/events/hooks/useSeasonEvents";
import { App } from "@capacitor/app";
import { version as buildVersion } from "../../../package.json";
import ptBR from "../../../../../packages/locales/src/translations/json/pt-BR.json";

const state = vi.hoisted(() => ({
  season: null as unknown as SeasonEvents,
  userId: "user-1" as string | undefined,
  recapVisited: false,
  profile: undefined as Record<string, unknown> | undefined,
}));

vi.mock("@repo/ui", () => ({
  useUserId: () => state.userId,
  useSeasonEvents: () => state.season,
  useRecapVisited: () => state.recapVisited,
  useGuildAccess: () => ({ data: undefined }),
  useUserProfile: () => ({ data: state.profile }),
  getS3StoredUpload: (name: string) => `/uploads/${name}`,
  getCaptureImageUrl: (value?: string | null) =>
    value ? `/uploads/${value}` : undefined,
  getCaptureCropStyle: (crop?: Record<string, number> | null) =>
    crop
      ? {
          objectFit: "cover" as const,
          objectPosition: `${crop.x + crop.width / 2}% ${crop.y + crop.height / 2}%`,
        }
      : { objectFit: "cover" as const },
  signOut: vi.fn(async () => {}),
  cn: (...values: Array<string | false | null | undefined>) =>
    values.filter(Boolean).join(" "),
  UserButton: () => null,
  GameNodeLogo: () => <img alt={""} data-testid={"sidebar-logo"} />,
  Link: ({
    href,
    children,
    onClick,
  }: {
    href: string;
    children?: React.ReactNode;
    onClick?: () => void;
  }) => (
    <a href={href} onClick={onClick}>
      {children}
    </a>
  ),
}));

vi.mock("@capacitor/app", () => ({
  App: { getInfo: vi.fn(async () => ({ version: "1.8.12" })) },
}));

vi.mock("@ionic/react", () => ({
  IonContent: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  IonHeader: ({
    children,
    className,
    style,
  }: {
    children?: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
  }) => (
    // jsdom drops `var()`/gradient values from `style`, so the raw prop values
    // go through data attributes for the assertions.
    <div
      data-testid={"sidebar-header"}
      className={className}
      style={style}
      data-bg-color={style?.backgroundColor}
      data-bg-image={style?.backgroundImage}
    >
      {children}
    </div>
  ),
  IonRippleEffect: () => null,
}));

vi.mock("@ionic/core/components", () => ({
  menuController: { close: vi.fn(async () => {}) },
}));

function lookup(path: string): unknown {
  let value: unknown = ptBR;
  for (const part of path.split(".")) {
    value =
      typeof value === "object" && value !== null
        ? (value as Record<string, unknown>)[part]
        : undefined;
  }
  return value;
}

function translate(key: string, options?: Record<string, unknown>): string {
  const value = lookup(key);
  if (typeof value !== "string") return key;

  return value.replace(/\{\{(\w+)\}\}/g, (_, name) =>
    String(options?.[name] ?? ""),
  );
}

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: translate,
    i18n: { language: "pt-BR", resolvedLanguage: "pt-BR" },
  }),
}));

function season(overrides: Partial<SeasonEvents> = {}): SeasonEvents {
  return {
    userId: "user-1",
    awardsEvent: null,
    awardsEntry: null,
    awardsBallot: undefined,
    awardsCategories: undefined,
    recapWindow: undefined,
    recapStatus: null,
    recapEntry: null,
    recapYear: null,
    recapHref: null,
    isLoading: false,
    ...overrides,
  };
}

function renderMenu() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <MantineProvider>
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <MobileSidebarMenu />
        </MemoryRouter>
      </QueryClientProvider>
    </MantineProvider>,
  );
}

function menuHref(label: string): string | null {
  return screen.getByText(label).closest("a")?.getAttribute("href") ?? null;
}

beforeEach(() => {
  vi.clearAllMocks();
  // `getTabAwareHref` reads `window.location`; single-process suite runs reuse
  // it, so this file declares the home tab it asserts against.
  window.history.replaceState({}, "", "/");
  state.userId = "user-1";
  state.recapVisited = false;
  state.profile = undefined;
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("MobileSidebarMenu · seasonal entries", () => {
  it("shows Awards with the Ao vivo badge and the ballot destination during voting", () => {
    state.season = season({
      awardsEvent: { year: 2026 } as SeasonEvents["awardsEvent"],
      awardsEntry: {
        kind: "voting",
        showHomeCard: true,
        dockBadge: "live",
        href: "/awards/2026/vote",
      },
    });

    renderMenu();

    expect(screen.getByText("Awards 2026")).toBeTruthy();
    expect(screen.getByText("Ao vivo")).toBeTruthy();
    expect(menuHref("Awards 2026")).toBe("/home/awards/2026/vote");
    expect(screen.getByText("Wrapped")).toBeTruthy();
  });

  it("keeps the normal menu outside the season", () => {
    state.season = season();

    renderMenu();

    expect(screen.queryByText("Awards 2026")).toBeNull();
    expect(screen.queryByText("Ao vivo")).toBeNull();
    expect(screen.getByText("Wrapped")).toBeTruthy();
  });

  it("opens the combined feed from the Posts entry", () => {
    state.season = season();

    renderMenu();

    expect(menuHref("Postagens")).toBe("/explore");
  });

  it("shows the personal Retrospectiva with the Nova badge next to Wrapped", () => {
    state.season = season({
      recapEntry: { kind: "live", year: 2026 },
      recapYear: 2026,
      recapHref: "/recap/2026/user-1",
    });

    renderMenu();

    expect(screen.getByText("Wrapped")).toBeTruthy();
    expect(menuHref("Wrapped")).toBe("/wrapped");
    // Wrapped, Daily and GameNode + AI always carry the translated badge.
    expect(screen.getAllByText("Novo")).toHaveLength(3);
    expect(screen.getByText("Retrospectiva")).toBeTruthy();
    expect(screen.getByText("Nova")).toBeTruthy();
    expect(menuHref("Retrospectiva")).toBe("/home/recap/2026/user-1");
  });

  it("drops the Nova badge after the Retrospectiva was opened", () => {
    state.recapVisited = true;
    state.season = season({
      recapEntry: { kind: "live", year: 2026 },
      recapYear: 2026,
      recapHref: "/recap/2026/user-1",
    });

    renderMenu();

    expect(screen.getByText("Retrospectiva")).toBeTruthy();
    expect(screen.queryByText("Nova")).toBeNull();
  });

  it("shows the Awards result destination with the Novo badge", () => {
    state.season = season({
      awardsEvent: { year: 2026 } as SeasonEvents["awardsEvent"],
      awardsEntry: {
        kind: "results",
        showHomeCard: true,
        dockBadge: "new",
        href: "/awards/2026/result",
      },
    });

    renderMenu();

    // Wrapped, Daily and GameNode + AI carry their own "Novo" badge, next to the Awards one.
    expect(screen.getAllByText("Novo")).toHaveLength(4);
    expect(menuHref("Awards 2026")).toBe("/home/awards/2026/result");
  });
});

describe("MobileSidebarMenu · profile header", () => {
  const COVER_CAPTURE = {
    id: "cover-1",
    imageUrl: "cover-file.png",
    previewImageUrl: null,
    crop: { x: 10, y: 20, width: 60, height: 40, zoom: 1 },
    game: { id: 42, name: "Elden Ring" },
    playtimeMinutesAtCapture: 300,
  };
  const BANNER = { filename: "banner", extension: "png" };
  const BANNER_VIDEO = { filename: "banner-video", extension: "mp4" };

  it("paints the cover capture with its crop and no banner gradient", () => {
    state.profile = {
      banner: BANNER,
      bannerVideo: null,
      coverCapture: COVER_CAPTURE,
    };

    renderMenu();

    const cover = screen.getByTestId("mobile-sidebar-cover-capture");
    expect(cover.getAttribute("src")).toBe("/uploads/cover-file.png");
    expect(cover.style.objectFit).toBe("cover");
    expect(cover.style.objectPosition).toBe("40% 40%");

    const header = screen.getByTestId("sidebar-header");
    expect(header.getAttribute("data-bg-image")).toBeNull();
    expect(header.getAttribute("data-bg-color")).toBe("var(--gn-media-fade)");
    expect(header.className).toContain("overflow-hidden");
    expect(header.className).toContain("media-ink");
  });

  it("falls back to the stored banner when there is no cover capture", () => {
    state.profile = {
      banner: BANNER,
      bannerVideo: null,
      coverCapture: null,
    };

    renderMenu();

    expect(screen.queryByTestId("mobile-sidebar-cover-capture")).toBeNull();
    const header = screen.getByTestId("sidebar-header");
    expect(header.getAttribute("data-bg-image")).toContain(
      "/uploads/banner.png",
    );
    expect(header.className).toContain("media-ink");
  });

  it("falls back to the stored banner when a banner video is published", () => {
    state.profile = {
      banner: BANNER,
      bannerVideo: BANNER_VIDEO,
      coverCapture: COVER_CAPTURE,
    };

    renderMenu();

    expect(screen.queryByTestId("mobile-sidebar-cover-capture")).toBeNull();
    expect(
      screen.getByTestId("sidebar-header").getAttribute("data-bg-image"),
    ).toContain("/uploads/banner.png");
  });

  it("keeps the surface background with no banner media at all", () => {
    state.profile = {
      banner: null,
      bannerVideo: null,
      coverCapture: null,
    };

    renderMenu();

    const header = screen.getByTestId("sidebar-header");
    expect(header.getAttribute("data-bg-color")).toBe("var(--gn-surface)");
    expect(header.getAttribute("data-bg-image")).toBeNull();
    expect(header.className).not.toContain("media-ink");
  });
});

describe("MobileSidebarMenu · footer", () => {
  it("keeps Logout with the account actions and ends the menu with the logo and version", async () => {
    state.season = season();

    renderMenu();

    const settings = screen.getByText("Configurações");
    const logout = screen.getByText("Sair");
    const logo = screen.getByTestId("sidebar-logo");

    // Settings and Logout share the account section; the logo is outside it.
    expect(settings.closest("section")).toBe(logout.closest("section"));
    expect(logo.closest("section")).toBeNull();
    expect(
      logout.compareDocumentPosition(logo) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(await screen.findByText("Versão 1.8.12")).toBeTruthy();
    const version = screen.getByText("Versão 1.8.12");
    expect(
      logo.compareDocumentPosition(version) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("falls back to the bundled version where App.getInfo is unavailable (web)", async () => {
    state.season = season();
    vi.mocked(App.getInfo).mockRejectedValueOnce(new Error("not implemented"));

    renderMenu();

    await waitFor(() => {
      expect(screen.getByText(`Versão ${buildVersion}`)).toBeTruthy();
    });
  });
});
