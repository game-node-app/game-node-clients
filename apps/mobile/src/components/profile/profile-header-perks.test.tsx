// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileUserInfoWithBanner } from "../../../../../packages/ui/src/components/profile/view/ProfileUserInfoWithBanner";
import { DEFAULT_SUPPORTER_PREFERENCES } from "../../../../../packages/ui/src/components/supporter/perks/supporterPerks";
import type { SupporterPreferencesResponseDto } from "../../../../../packages/wrapper/src/server";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";

const mocks = vi.hoisted(() => ({
  profile: undefined as Record<string, unknown> | undefined,
  viewerId: undefined as string | undefined,
  push: vi.fn(),
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      (
        (
          ({
            "supporter.badge.label": "Supporter",
            "supporter.titles.night_owl": "Night Owl",
            "userRoles.badge.ariaLabel": "{{role}}. View role details.",
            "userRoles.admin.label": "Administrator",
            "userRoles.editor.label": "Editor",
          }) as Record<string, string>
        )[key] ?? key
      ).replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
        String(values?.[name] ?? ""),
      ),
  }),
  useI18nContext: () => ({ language: "en" }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/profile/hooks/useUserProfile",
  () => ({
    useUserProfile: () => ({
      data: mocks.profile,
      isLoading: false,
      queryKey: ["userProfile", "u1"],
      invalidate: () => {},
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => mocks.viewerId }),
);

vi.mock(
  "../../../../../packages/ui/src/components/follow/hooks/useInfiniteFollowInfo",
  () => ({
    useInfiniteFollowInfo: () => ({
      isSuccess: true,
      data: { pages: [{ pagination: { totalItems: 10 } }] },
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/user-level/hooks/useUserLevel",
  () => ({ useUserLevel: () => ({ data: { currentLevel: 3 } }) }),
);

vi.mock(
  "../../../../../packages/ui/src/components/profile/view/ProfileFollowActions",
  () => ({ ProfileFollowActions: () => null }),
);

const baseProfile = {
  customCoverMode: "any",
  roles: ["user"],
  userId: "u1",
  username: "alice",
  bio: "",
  avatar: null,
  banner: null,
  avatarVideo: null,
  bannerVideo: null,
  coverCapture: null,
  usernameLastUpdatedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const COVER_CAPTURE = {
  id: "cover-1",
  imageUrl: "cover-file.png",
  previewImageUrl: null,
  crop: null,
  game: { id: 42, name: "Elden Ring" },
  playtimeMinutesAtCapture: 300,
};

function setProfile(
  preferences: SupporterPreferencesResponseDto | null,
  isSupporter = preferences != null,
  roles: Array<"admin" | "user" | "mod" | "editor"> = ["user"],
) {
  mocks.profile = {
    ...baseProfile,
    roles,
    isSupporter,
    supporterPreferences: preferences,
  };
}

function renderHeader() {
  // ProfileUserInfo reads the content translation preferences, so the shared
  // view now expects the app's query client.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <UIProvider
          hooks={{
            useRouter: () => ({
              pathname: "/profile/u1",
              asPath: "/profile/u1",
              back: () => {},
              push: mocks.push,
              query: new URLSearchParams(),
            }),
          }}
        >
          <ProfileUserInfoWithBanner userId={"u1"} />
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mocks.viewerId = undefined;
  setProjectContext({
    client: "web",
    s3BucketUrl: "",
    serverUrl: "",
    searchUrl: "",
  });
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
  setProfile(DEFAULT_SUPPORTER_PREFERENCES);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("ProfileUserInfoWithBanner cover actions", () => {
  function setCoverProfile(overrides: Record<string, unknown>) {
    mocks.profile = {
      ...baseProfile,
      isSupporter: false,
      supporterPreferences: null,
      ...overrides,
    };
  }

  it("offers Change cover when the profile carries a cover capture", () => {
    mocks.viewerId = "u1";
    setCoverProfile({ coverCapture: COVER_CAPTURE });

    renderHeader();

    expect(
      screen.getByRole("button", { name: "captures.cover.changeCover" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "profile.overview.addBanner" }),
    ).toBeNull();
  });

  it("offers Add banner when there is no cover capture, banner or video", () => {
    mocks.viewerId = "u1";
    setCoverProfile({});

    renderHeader();

    expect(
      screen.getByRole("button", { name: "profile.overview.addBanner" }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "captures.cover.changeCover" }),
    ).toBeNull();
  });

  it("offers no cover action when a banner video takes over", () => {
    mocks.viewerId = "u1";
    setCoverProfile({
      coverCapture: COVER_CAPTURE,
      bannerVideo: { filename: "banner", extension: "mp4" },
    });

    renderHeader();

    expect(
      screen.queryByRole("button", { name: "captures.cover.changeCover" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "profile.overview.addBanner" }),
    ).toBeNull();
  });
});

describe("ProfileUserInfoWithBanner supporter perks", () => {
  it("renders no badge, strip or frame for a non-supporter", () => {
    setProfile(null, false);

    renderHeader();

    expect(screen.queryByTestId("supporter-badge")).toBeNull();
    expect(screen.queryByTestId("supporter-theme-strip")).toBeNull();
    expect(screen.queryByTestId("supporter-avatar-frame")).toBeNull();
    expect(screen.getByTestId("profile-avatar-frame")).toBeTruthy();
  });

  it("keeps the avatar border and hides only the badge when showBadge is false", () => {
    setProfile({ ...DEFAULT_SUPPORTER_PREFERENCES, showBadge: false });

    renderHeader();

    expect(screen.queryByTestId("supporter-badge")).toBeNull();
    expect(screen.getByTestId("supporter-avatar-frame")).toBeTruthy();
    expect(screen.getByTestId("supporter-theme-strip")).toBeTruthy();
  });

  it("keeps the default border when showAnimatedAvatarBorder is false", () => {
    const profileWithBorderOff = {
      ...DEFAULT_SUPPORTER_PREFERENCES,
      showAnimatedAvatarBorder: false,
    };
    setProfile(profileWithBorderOff);

    renderHeader();

    expect(screen.queryByTestId("supporter-avatar-frame")).toBeNull();
    expect(screen.getByTestId("profile-avatar-frame")).toBeTruthy();
  });

  it("renders the theme strip inside the banner and keeps the username on the text token", () => {
    setProfile(DEFAULT_SUPPORTER_PREFERENCES);

    renderHeader();

    const banner = screen.getByTestId("profile-banner");
    const strip = within(banner).getByTestId("supporter-theme-strip");

    expect(banner.contains(strip)).toBe(true);
    expect(within(strip).getByText("Supporter")).toBeTruthy();

    const username = screen.getByText("alice");

    expect(username.className).toContain("text-foreground");
    expect(username.style.color).toBe("");
  });

  it("renders no strip when the theme is off", () => {
    setProfile({ ...DEFAULT_SUPPORTER_PREFERENCES, showSupporterTheme: false });

    renderHeader();

    expect(screen.queryByTestId("supporter-theme-strip")).toBeNull();
    expect(
      within(screen.getByTestId("profile-banner")).queryByTestId(
        "supporter-theme-strip",
      ),
    ).toBeNull();
    expect(screen.getByTestId("supporter-badge")).toBeTruthy();
  });

  it.each(["web", "mobile"] as const)(
    "renders the shared identity and title chip on %s",
    (client) => {
      setProjectContext({
        client,
        s3BucketUrl: "",
        serverUrl: "",
        searchUrl: "",
      });
      setProfile({ ...DEFAULT_SUPPORTER_PREFERENCES, titleKey: "night_owl" });

      renderHeader();

      expect(screen.getByRole("heading", { name: "alice" })).toBeTruthy();
      expect(screen.getByText("@alice")).toBeTruthy();
      expect(screen.getByText("Night Owl")).toBeTruthy();
      expect(
        screen.getByRole("button", { name: /10 follow.titles.followers/ }),
      ).toBeTruthy();
    },
  );

  it("opens the profile settings section for the owner", () => {
    mocks.viewerId = "u1";
    renderHeader();

    fireEvent.click(
      screen.getByRole("button", { name: "settings.tabs.profile.label" }),
    );

    expect(mocks.push).toHaveBeenCalledWith(
      "/profile/u1?settings=profile&section=images",
      expect.objectContaining({ replace: false }),
    );
  });

  it("offers the owner one banner control that opens the images settings", () => {
    mocks.viewerId = "u1";
    renderHeader();

    fireEvent.click(
      screen.getByRole("button", { name: "profile.overview.addBanner" }),
    );

    expect(mocks.push).toHaveBeenCalledWith(
      "/profile/u1?settings=profile&section=images",
      expect.objectContaining({ replace: false }),
    );
    expect(
      screen.queryByRole("button", { name: "captures.cover.changeCover" }),
    ).toBeNull();
  });

  it("names the control after the uploaded banner when there is one", () => {
    mocks.viewerId = "u1";
    setProfile(DEFAULT_SUPPORTER_PREFERENCES);
    mocks.profile = {
      ...mocks.profile,
      banner: { id: 1, filename: "banner", extension: "jpg" },
    } as never;
    renderHeader();

    expect(
      screen.getByRole("button", {
        name: "settings.profile.images.changeBanner",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "profile.overview.addBanner" }),
    ).toBeNull();
  });

  it("keeps the banner control away from visitors", () => {
    mocks.viewerId = "viewer-2";
    renderHeader();

    for (const name of [
      "profile.overview.addBanner",
      "settings.profile.images.changeBanner",
      "captures.cover.changeCover",
    ]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });

  it.each(["admin", "editor"] as const)(
    "shows the %s role badge in the header",
    (role) => {
      setProfile(DEFAULT_SUPPORTER_PREFERENCES, true, [role]);

      renderHeader();

      expect(screen.getByTestId("user-role-badge").getAttribute("data-role")).toBe(
        role,
      );
    },
  );

  it("hides the role badge for a user-only profile", () => {
    setProfile(DEFAULT_SUPPORTER_PREFERENCES, true, ["user"]);

    renderHeader();

    expect(screen.queryByTestId("user-role-badge")).toBeNull();
  });

  it("puts the accent CSS variables on the root only for active perks", () => {
    setProfile({
      ...DEFAULT_SUPPORTER_PREFERENCES,
      accentColor: "#FF8800",
    });

    renderHeader();

    const root = document.getElementById("profile-user-info-banner");

    expect(root).toBeTruthy();
    expect(root!.style.getPropertyValue("--profile-accent")).toBe("#FF8800");
    expect(root!.style.getPropertyValue("--profile-accent-text")).toContain(
      "var(--gn-ink-max-l, 1)",
    );
    expect(root!.style.getPropertyValue("--profile-accent-soft")).not.toBe("");
  });
});
