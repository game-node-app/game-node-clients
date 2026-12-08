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
  banner: null as { filename: string; extension: string } | null,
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
  "../../../../../packages/ui/src/components/profile/hooks/useUserProfile",
  () => ({
    useUserProfile: () => ({
      data: { banner: mocks.banner, bannerVideo: null },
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
  mocks.banner = null;
  mocks.captures = [
    makeCapture("c1", "DragonSword"),
    makeCapture("c2", "Stellar Blade"),
    makeCapture("c3", "Elden Ring"),
  ];
  mocks.showcase = {
    profileUserId: "u1",
    layout: "mosaic" as CaptureShowcaseResponseDto["layout"],
    slots: [
      { position: 0, capture: mocks.captures[0], crop: null },
      { position: 1, capture: mocks.captures[1], crop: null },
    ],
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

const coverMode = (mode: string) =>
  screen.getByRole("radio", {
    name: `captures.showcase.cover.modes.${mode}`,
  }) as HTMLInputElement;

const slotCoverButtons = () =>
  screen.getAllByRole("button", { name: "captures.cover.setAsCover" });

const editCaption = (value: string) =>
  fireEvent.change(screen.getByLabelText("captures.showcase.featuredCaption"), {
    target: { value },
  });

const save = () =>
  fireEvent.click(
    screen.getByRole("button", { name: "captures.showcase.saveShowcase" }),
  );

describe("showcase editor profile cover", () => {
  it("starts on the featured source and marks slot #1 as the cover", () => {
    renderEditor();

    expect(coverMode("featured").checked).toBe(true);
    const slotButtons = slotCoverButtons();
    expect(slotButtons).toHaveLength(2);
    expect(slotButtons[0].getAttribute("aria-pressed")).toBe("true");
    expect(slotButtons[1].getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByTestId("showcase-editor-cover-strip")).not.toBeNull();
  });

  it("makes a slot the chosen cover from its own control", () => {
    renderEditor();

    fireEvent.click(slotCoverButtons()[1]);

    expect(coverMode("capture").checked).toBe(true);
    expect(slotCoverButtons()[1].getAttribute("aria-pressed")).toBe("true");
    expect(slotCoverButtons()[0].getAttribute("aria-pressed")).toBe("false");

    save();

    expect(savedPayload()).toMatchObject({
      coverCaptureId: "c2",
      heroUsesAsCover: false,
    });
  });

  it("opens the picker for a chosen cover and saves the pick", async () => {
    renderEditor();

    fireEvent.click(coverMode("capture"));

    const dialog = await screen.findByRole("dialog", {
      name: "captures.showcase.cover.pickerTitle",
    });
    // Nothing is chosen yet, so the source waits for the pick.
    expect(coverMode("featured").checked).toBe(true);

    fireEvent.click(within(dialog).getByRole("button", { name: "Elden Ring" }));

    expect(coverMode("capture").checked).toBe(true);

    save();

    expect(savedPayload()).toMatchObject({
      coverCaptureId: "c3",
      heroUsesAsCover: false,
    });
  });

  it("clears the cover with the none source", () => {
    renderEditor();

    fireEvent.click(coverMode("none"));
    save();

    expect(savedPayload()).toMatchObject({
      coverCaptureId: null,
      heroUsesAsCover: false,
    });
  });

  it("names the third source after the uploaded banner", () => {
    mocks.banner = { filename: "banner", extension: "png" };

    renderEditor();

    expect(coverMode("banner")).not.toBeNull();
    expect(
      screen.queryByRole("radio", {
        name: "captures.showcase.cover.modes.none",
      }),
    ).toBeNull();
  });

  it("keeps an explicit cover that disagrees with the stale featured flag", () => {
    mocks.showcase = {
      ...mocks.showcase!,
      coverCapture: mocks.captures[2],
      heroUsesAsCover: true,
    };

    renderEditor();

    expect(coverMode("capture").checked).toBe(true);
    expect(screen.getByText("Elden Ring", { selector: "p" })).not.toBeNull();

    save();

    // Untouched drafts keep the save disabled; nothing is sent.
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("writes the cover with any save while the featured flag is stale", () => {
    mocks.showcase = {
      ...mocks.showcase!,
      coverCapture: mocks.captures[2],
      heroUsesAsCover: true,
    };

    renderEditor();
    editCaption("New caption");
    save();

    // Left out, the server would hand the cover back to slot #1.
    expect(savedPayload()).toMatchObject({
      coverCaptureId: "c3",
      heroUsesAsCover: false,
    });
  });

  it("follows the featured capture when the flag has no explicit cover", () => {
    mocks.showcase = { ...mocks.showcase!, coverCapture: null };

    renderEditor();

    expect(coverMode("featured").checked).toBe(true);
  });

  it("leaves the cover out of a save that did not change it", () => {
    renderEditor();

    editCaption("New caption");
    save();

    const payload = savedPayload();
    expect(payload).toMatchObject({ heroCaptionOverride: "New caption" });
    // A cover changed elsewhere while the editor was open stays as it is.
    expect(payload).not.toHaveProperty("coverCaptureId");
    expect(payload).not.toHaveProperty("heroUsesAsCover");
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
