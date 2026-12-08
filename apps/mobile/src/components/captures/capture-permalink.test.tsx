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
  type CancelablePromise,
  type CaptureResponseDto,
  type PaginatedCaptureCommentsResponseDto,
  type TranslationResponseDto,
  TranslationsService,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CapturePermalinkView } from "../../../../../packages/ui/src/components/captures/viewer/CapturePermalinkView";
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
    "captures.common.title": "Captures",
    "captures.common.share": "Share",
    "captures.common.close": "Close",
    "captures.common.loading": "Loading captures...",
    "captures.common.linkCopied": "Link copied to clipboard",
    "captures.permalink.unavailableTitle": "This capture isn't available",
    "captures.permalink.unavailableMessage":
      "It may have been deleted, made private, or the link is wrong.",
    "captures.permalink.backToCaptures": "Browse captures",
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

const push = vi.fn();
let writeText: ReturnType<typeof vi.fn>;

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
              pathname: "/captures/capture-1",
              asPath: "/captures/capture-1",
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

function mockCapture(capture: CaptureResponseDto) {
  return vi
    .spyOn(CapturesService, "capturesControllerFindOneByIdV1")
    .mockResolvedValue(capture);
}

beforeEach(() => {
  push.mockClear();
  useSession.mockReturnValue({ data: null, isPending: false });
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  vi.spyOn(
    CapturesService,
    "capturesControllerListCommentsV1",
  ).mockResolvedValue({
    data: [],
    total: 0,
    hasNextPage: false,
  } as PaginatedCaptureCommentsResponseDto);
  vi.spyOn(
    TranslationsService,
    "translationControllerFindTranslationsV1",
  ).mockImplementation(
    () =>
      Promise.resolve([]) as unknown as CancelablePromise<
        TranslationResponseDto[]
      >,
  );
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

describe("capture permalink", () => {
  it("opens the shared capture in the viewer", async () => {
    const findCapture = mockCapture(makeCapture());

    renderWithProviders(<CapturePermalinkView captureId={"capture-1"} />);

    expect(await screen.findAllByText("Outer Wilds")).not.toHaveLength(0);
    expect(findCapture).toHaveBeenCalledWith("capture-1");
  });

  it("shares the public website link, not the app origin", async () => {
    mockCapture(makeCapture());

    renderWithProviders(<CapturePermalinkView captureId={"capture-1"} />);

    const shareButtons = await screen.findAllByRole("button", {
      name: "Share",
    });
    fireEvent.click(shareButtons[0]);

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        "https://gamenode.app/captures/capture-1",
      ),
    );
  });

  it("opens the author's captures page when the viewer is closed", async () => {
    mockCapture(makeCapture());

    renderWithProviders(<CapturePermalinkView captureId={"capture-1"} />);

    const closeButtons = await screen.findAllByRole("button", {
      name: "Close",
    });
    fireEvent.click(closeButtons[0]);

    expect(push).toHaveBeenCalledWith("/profile/u1/captures");
  });

  it("explains when the capture cannot be seen and links back to the feed", async () => {
    vi.spyOn(
      CapturesService,
      "capturesControllerFindOneByIdV1",
    ).mockRejectedValue({ status: 404 });

    renderWithProviders(<CapturePermalinkView captureId={"capture-1"} />);

    expect(
      await screen.findByText("This capture isn't available"),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Browse captures" }));

    expect(push).toHaveBeenCalledWith("/captures");
  });
});
