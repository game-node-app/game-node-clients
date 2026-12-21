// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CapturesService, ProfileService } from "@repo/wrapper/server";
import { CapturesFeedPageView } from "../../../../../packages/ui/src/components/captures/CapturesViews";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";

const { useSession } = vi.hoisted(() => ({
  useSession: vi.fn(),
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@mantine/notifications", () => ({
  notifications: { show: vi.fn() },
}));

vi.mock("../../../../../packages/ui/src/theme/AppThemeProvider", () => ({
  useAppExperience: () => "default",
}));

vi.mock("@repo/locales", () => {
  const messages: Record<string, string> = {
    "actions.close": "Close",
    "actions.cancel": "Cancel",
    "captures.common.upload": "Upload captures",
    "captures.upload.title": "Upload captures",
    "captures.upload.subtitle": "Upload captures from your computer",
    "captures.upload.composerTitle": "New post",
    "captures.upload.composerSubtitle": "Build your post",
    "captures.upload.mobilePickerTitle": "Add captures",
    "captures.upload.mobileSelectPhotos": "Select photos from device",
    "captures.upload.mobileTakePhoto": "Take photo",
    "captures.upload.dropzoneHint": "PNG, JPG up to 25 MB",
    "captures.upload.mobilePrivacyNote": "Only the photos you pick are read.",
    "captures.upload.publishedSuccess_one": "{{count}} capture published!",
    "captures.upload.publishedSuccess_other": "{{count}} captures published!",
    "captures.upload.summaryPublished": "{{count}} published",
    "captures.feed.title": "Capture feed",
    "captures.feed.allTab": "For you",
    "captures.feed.followingTab": "Following",
    "captures.feed.seeAll": "See all",
  };

  const translate = (key: string, values?: Record<string, unknown>): string => {
    let resolvedKey = key;

    if (values && typeof values.count === "number") {
      const pluralSuffix = values.count === 1 ? "one" : "other";
      const pluralKey = `${key}_${pluralSuffix}`;

      if (messages[pluralKey] != null) resolvedKey = pluralKey;
    }

    const template = messages[resolvedKey] ?? resolvedKey;

    return template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => {
      const value = values?.[name];

      return typeof value === "string" || typeof value === "number"
        ? String(value)
        : "";
    });
  };

  return {
    useI18nContext: () => ({ language: "en" }),
    useTranslation: () => ({ t: translate }),
  };
});

const USER_ID = "user-1";
const MOBILE_VIEWPORT_QUERY = "(max-width: 48em)";

const MockModal = ({ opened, children }: ModalComponentProps) =>
  opened ? <div data-testid="capture-modal">{children}</div> : null;

const MockLink = ({ href, children, ...rest }: LinkComponentProps) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

const scrollTo = vi.fn();

type MediaQueryListener = (event: { matches: boolean; media: string }) => void;

let mobileViewport = false;
let viewportListeners = new Map<string, Set<MediaQueryListener>>();

function stubViewport(isMobile: boolean) {
  mobileViewport = isMobile;
  viewportListeners = new Map();
  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    const addListener = (listener: MediaQueryListener) => {
      const listeners = viewportListeners.get(query) ?? new Set();
      listeners.add(listener);
      viewportListeners.set(query, listeners);
    };
    const removeListener = (listener: MediaQueryListener) => {
      viewportListeners.get(query)?.delete(listener);
    };

    return {
      get matches() {
        return query === MOBILE_VIEWPORT_QUERY ? mobileViewport : false;
      },
      media: query,
      onchange: null,
      addEventListener: (
        _event: string,
        listener: MediaQueryListener,
      ) => addListener(listener),
      removeEventListener: (
        _event: string,
        listener: MediaQueryListener,
      ) => removeListener(listener),
      addListener,
      removeListener,
      dispatchEvent: vi.fn(() => true),
    };
  });
}

function setViewport(isMobile: boolean) {
  mobileViewport = isMobile;

  for (const [query, listeners] of viewportListeners) {
    if (query !== MOBILE_VIEWPORT_QUERY) continue;

    for (const listener of Array.from(listeners)) {
      listener({ matches: isMobile, media: query });
    }
  }
}

function renderFeed() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={client}>
      <MantineProvider>
        <UIProvider
          presenters={{ Modal: MockModal, Link: MockLink }}
          hooks={
            {
              useRouter: () => ({
                pathname: "/captures",
                back: () => {},
                push: async () => {},
                query: new URLSearchParams(),
              }),
            } as never
          }
        >
          <CapturesFeedPageView withSidebar inlineComposer />
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

function floatingUploadButton(): HTMLElement {
  const buttons = screen.getAllByRole("button", { name: "Upload captures" });
  const floating = buttons.find(
    (button) => !button.closest("header") && !button.closest("aside"),
  );

  expect(floating).toBeDefined();

  return floating!;
}

function headerUploadButton(): HTMLElement {
  const buttons = screen.getAllByRole("button", { name: "Upload captures" });
  const headerButton = buttons.find((button) => button.closest("header"));

  expect(headerButton).toBeDefined();

  return headerButton!;
}

beforeEach(() => {
  scrollTo.mockReset();
  window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
  useSession.mockReturnValue({
    data: { user: { id: USER_ID } },
    isPending: false,
  });

  vi.spyOn(CapturesService, "capturesControllerGetFeedV1").mockResolvedValue({
    data: [],
    nextCursor: null,
    hasNextPage: false,
  } as never);
  vi.spyOn(CapturesService, "capturesControllerGetQuotaV1").mockResolvedValue({
    usedBytes: 0,
    limitBytes: 100 * 1024 * 1024 * 1024,
    totalCaptures: 0,
    isSupporter: false,
  } as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerFindAllForUserV1",
  ).mockResolvedValue({
    data: [],
    nextCursor: null,
    hasNextPage: false,
  } as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetProcessingStatusV1",
  ).mockResolvedValue({
    processing: [],
    failed: [],
    processingCount: 0,
    failedCount: 0,
    maxProcessing: 30,
  } as never);
  vi.spyOn(ProfileService, "profileControllerFindOneByIdV1").mockResolvedValue({
    userId: USER_ID,
    username: "viewer",
  } as never);
  vi.spyOn(ProfileService, "profileControllerFindManyByIdsV1").mockResolvedValue(
    [
      {
        userId: USER_ID,
        username: "viewer",
      },
    ] as never,
  );

  vi.spyOn(
    HTMLCanvasElement.prototype,
    "getContext",
  ).mockReturnValue(null as never);

  Object.defineProperty(document, "fonts", {
    value: {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      ready: Promise.resolve(),
    },
    configurable: true,
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
      root = null;
      rootMargin = "";
      thresholds = [];
    },
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("CapturesFeedPageView upload on web", () => {
  it("opens the mobile upload modal on phone viewports instead of the inline composer", async () => {
    stubViewport(true);
    renderFeed();

    const uploadButton = floatingUploadButton();

    fireEvent.click(uploadButton);

    await waitFor(() => {
      expect(screen.getByText("Add captures")).not.toBeNull();
    });
    expect(screen.getByRole("button", { name: "Take photo" })).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Select photos from device" }),
    ).not.toBeNull();
    expect(screen.queryByText("New post")).toBeNull();
    expect(scrollTo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => {
      expect(screen.queryByText("Add captures")).toBeNull();
    });
    expect(screen.queryByText("New post")).toBeNull();

    fireEvent.click(floatingUploadButton());

    await waitFor(() => {
      expect(screen.getByText("Add captures")).not.toBeNull();
    });
  });

  it("keeps the inline draft composer on desktop viewports", async () => {
    stubViewport(false);
    renderFeed();

    fireEvent.click(headerUploadButton());

    await waitFor(() => {
      expect(screen.getByText("New post")).not.toBeNull();
    });
    expect(screen.queryByText("Add captures")).toBeNull();
    expect(screen.queryByRole("button", { name: "Take photo" })).toBeNull();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => {
      expect(screen.queryByText("New post")).toBeNull();
    });
  });

  it("closes the inline draft and switches to the mobile modal when the viewport becomes phone-sized", async () => {
    stubViewport(false);
    renderFeed();

    fireEvent.click(headerUploadButton());
    await waitFor(() => {
      expect(screen.getByText("New post")).not.toBeNull();
    });

    await act(async () => {
      setViewport(true);
    });

    await waitFor(() => {
      expect(screen.queryByText("New post")).toBeNull();
    });

    fireEvent.click(floatingUploadButton());

    await waitFor(() => {
      expect(screen.getByText("Add captures")).not.toBeNull();
    });
    expect(screen.queryByText("New post")).toBeNull();
  });

  it("keeps the FAB upload trigger at the 768px boundary where the mobile query matches", async () => {
    // At exactly 48rem the CSS media query still matches (mobile modal). Tailwind
    // md is 62em here, so the header button stays hidden (max-md:hidden) and
    // the FAB stays visible (md:hidden) and opens the modal.
    stubViewport(true);
    renderFeed();

    const headerButton = headerUploadButton();
    const fab = floatingUploadButton();

    expect(headerButton.className).toContain("max-md:hidden");
    expect(fab.className).toContain("md:hidden");

    fireEvent.click(fab);

    await waitFor(() => {
      expect(screen.getByText("Add captures")).not.toBeNull();
    });
    expect(screen.queryByText("New post")).toBeNull();
  });
});
