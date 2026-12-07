// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptureShowcaseEditorModal } from "../../../../../packages/ui/src/components/captures/showcase/CaptureShowcaseEditorModal";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import { setProjectContext } from "../../../../../packages/ui/src/util/projectContext";
import type {
  CaptureResponseDto,
  CaptureShowcaseResponseDto,
} from "../../../../../packages/wrapper/src/server";

const mocks = vi.hoisted(() => ({
  captures: [] as CaptureResponseDto[],
  capturesError: false,
  showcase: null as CaptureShowcaseResponseDto | null,
  update: vi.fn(),
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  useI18nContext: () => ({ language: "en" }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/captures/hooks/useCaptureShowcase",
  () => ({
    useCaptureShowcase: () => ({
      data: mocks.showcase,
      isError: false,
      refetch: vi.fn(),
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/captures/hooks/useUserCaptures",
  () => ({
    useUserCaptures: () => ({
      data: {
        pages: [
          {
            data: mocks.captures,
            nextCursor: null,
            hasNextPage: false,
          },
        ],
      },
      isPending: false,
      isError: mocks.capturesError,
      isFetching: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: vi.fn(),
      refetch: vi.fn(),
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/captures/hooks/useCaptureMutations",
  () => ({
    useUpdateShowcaseMutation: () => ({
      mutate: mocks.update,
      isPending: false,
    }),
  }),
);

function makeCapture(id: string, gameName: string): CaptureResponseDto {
  return {
    id,
    profileUserId: "u1",
    storageKey: `captures/${id}.png`,
    imageUrl: `https://cdn.test/captures/${id}.png`,
    originalFilename: `${id}.png`,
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
    likesCount: 0,
    commentsCount: 0,
    savesCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 1, name: gameName, coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    crop: null,
  };
}

function renderEditor() {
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
              push: async () => {},
              query: new URLSearchParams(),
            }),
          }}
        >
          <CaptureShowcaseEditorModal opened onClose={() => {}} userId={"u1"} />
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

const savedPayload = () => mocks.update.mock.calls[0]?.[0];

beforeEach(() => {
  mocks.showcase = null;
  mocks.capturesError = false;
  mocks.captures = [
    makeCapture("c1", "DragonSword"),
    makeCapture("c2", "Stellar Blade"),
    makeCapture("c3", "Elden Ring"),
  ];
  mocks.showcase = {
    profileUserId: "u1",
    layout: "mosaic" as CaptureShowcaseResponseDto["layout"],
    slots: [{ position: 0, capture: mocks.captures[0], crop: null }],
    coverCapture: mocks.captures[0],
    heroUsesAsCover: true,
    dailyRotation: false,
    heroCaptionOverride: null,
    isSupporter: true,
  };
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
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("showcase editor profile cover", () => {
  it("marks the featured capture as the current cover", () => {
    renderEditor();

    const stars = screen.getAllByRole("button", {
      name: /captures\.cover\.setAsCover/,
    });

    expect(stars).toHaveLength(3);
    expect(stars[0].getAttribute("aria-pressed")).toBe("true");
    expect(stars[1].getAttribute("aria-pressed")).toBe("false");
  });

  it("saves a starred capture as the profile cover and turns the feature rule off", () => {
    renderEditor();

    const stars = screen.getAllByRole("button", {
      name: /captures\.cover\.setAsCover/,
    });
    fireEvent.click(stars[1]);

    expect(stars[0].getAttribute("aria-pressed")).toBe("false");
    expect(stars[1].getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(
      screen.getByRole("button", {
        name: "captures.showcase.saveShowcase",
      }),
    );

    expect(savedPayload()).toMatchObject({
      coverCaptureId: "c2",
      heroUsesAsCover: false,
    });
  });

  it("keeps an explicit cover that disagrees with the stale featured flag", () => {
    mocks.showcase = {
      ...mocks.showcase!,
      coverCapture: mocks.captures[1],
      heroUsesAsCover: true,
    };

    renderEditor();

    const stars = screen.getAllByRole("button", {
      name: /captures\.cover\.setAsCover/,
    });

    expect(stars[0].getAttribute("aria-pressed")).toBe("false");
    expect(stars[1].getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps the cached captures when a background refresh fails", () => {
    mocks.capturesError = true;

    renderEditor();

    expect(screen.getByTitle("Elden Ring")).not.toBeNull();
    expect(
      screen.getByText("captures.showcase.pickerRefreshFailed"),
    ).not.toBeNull();
    expect(screen.queryByText("common.error")).toBeNull();
  });

  it("offers a retry when the capture picker has nothing cached", () => {
    mocks.captures = [];
    mocks.capturesError = true;

    renderEditor();

    expect(screen.getByText("common.error")).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "actions.retry" }),
    ).not.toBeNull();
  });
});
