// @vitest-environment jsdom
import React from "react";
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
import * as imageUtils from "../../../../../packages/ui/src/util/imageUtils";
import { getCroppedImg } from "../../../../../packages/ui/src/util/imageUtils";
import type { Area } from "react-easy-crop";
import type { FileWithPath } from "@mantine/dropzone";
import { UIProvider, type UIHookRegistry } from "@repo/ui";
import {
  CapturesService,
  ProfileService,
  UploadProfileVideoResponseDto,
} from "@repo/wrapper/server";
import { ProfileEditAvatarUploader } from "../../../../../packages/ui/src/components/profile/edit/ProfileEditAvatarUploader";
import { ProfileBannerPreview } from "../../../../../packages/ui/src/components/profile/edit/ProfileBannerPreview";
import { DEFAULT_SUPPORTER_PREFERENCES } from "../../../../../packages/ui/src/components/supporter/perks/supporterPerks";
import { ProfileEditBannerUploader } from "../../../../../packages/ui/src/components/profile/edit/ProfileEditBannerUploader";

const mocks = vi.hoisted(() => ({
  /** `null` reproduces the "status still loading" state. */
  isSupporter: true as boolean | null,
  /** A failed status read keeps the image-only dropzone. */
  statusError: false,
  profileInvalidate: vi.fn(),
  profileData: undefined as Record<string, unknown> | undefined,
  dropzoneProps: undefined as Record<string, unknown> | undefined,
  cropperProps: undefined as Record<string, unknown> | undefined,
  captures: [] as Record<string, unknown>[],
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${JSON.stringify(options)}` : key,
  }),
  useI18nContext: () => ({ language: "en" }),
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => "user-1" }),
);

vi.mock(
  "../../../../../packages/ui/src/components/profile/hooks/useUserProfile",
  () => ({
    useUserProfile: () => ({
      data: mocks.profileData,
      isLoading: false,
      invalidate: mocks.profileInvalidate,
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
      isError: false,
      isFetching: false,
      hasNextPage: false,
      isFetchingNextPage: false,
      fetchNextPage: vi.fn(),
      refetch: vi.fn(),
    }),
  }),
);

vi.mock(
  "../../../../../packages/ui/src/components/supporter/hooks/useSupporterStatus",
  () => ({
    useSupporterStatus: () => {
      if (mocks.statusError) {
        return {
          data: undefined,
          isLoading: false,
          isPending: false,
          isError: true,
          error: new Error("supporter status failed"),
        };
      }

      if (mocks.isSupporter === null) {
        return {
          data: undefined,
          isLoading: true,
          isPending: true,
          isError: false,
        };
      }

      return {
        data: { isSupporter: mocks.isSupporter },
        isLoading: false,
        isPending: false,
        isError: false,
      };
    },
  }),
);

vi.mock(
  "../../../../../packages/ui/src/util/imageUtils",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../../../../packages/ui/src/util/imageUtils")
      >();

    return {
      ...actual,
      getCroppedImg: vi.fn(async () => "data:image/jpeg;base64,cropped"),
    };
  },
);

vi.mock("@mantine/dropzone", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@mantine/dropzone")>();

  const MockStatus = ({ children }: { children?: React.ReactNode }) =>
    React.createElement(React.Fragment, null, children);

  const MockDropzone = (props: Record<string, unknown>) => {
    mocks.dropzoneProps = props;
    return React.createElement(
      "div",
      { "data-testid": "dropzone" },
      props.children as React.ReactNode,
    );
  };

  return {
    ...actual,
    Dropzone: Object.assign(MockDropzone, {
      Accept: MockStatus,
      Reject: MockStatus,
      Idle: MockStatus,
    }),
  };
});

vi.mock("react-easy-crop", () => {
  const MockCropper = (props: Record<string, unknown>) => {
    mocks.cropperProps = props;
    return React.createElement("div", { "data-testid": "cropper" });
  };

  return { default: MockCropper };
});

type CapturedDropzoneProps = {
  accept: Record<string, string[]>;
  onDrop: (files: FileWithPath[]) => void;
};

type CapturedCropperProps = {
  image?: string;
  video?: string;
  aspect: number;
  minZoom: number;
  onCropComplete: (percentages: Area, pixels?: Area) => void;
  onCropAreaChange: (area: Area, pixels: Area) => void;
  onZoomChange: (zoom: number) => void;
  onCropChange: (crop: { x: number; y: number }) => void;
};

const MockLink = ({ children, ...props }: React.ComponentProps<"a">) =>
  React.createElement("a", props, children);

const testQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

/**
 * One provider tree per test, reused by `rerender`, so a test can simulate the
 * supporter status resolving after the uploader first mounted.
 */
const Providers = ({
  queryClient,
  children,
}: {
  queryClient: QueryClient;
  children: React.ReactNode;
}) => (
  <MantineProvider>
    <UIProvider presenters={{ Link: MockLink }} hooks={{} as UIHookRegistry}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </UIProvider>
  </MantineProvider>
);

const wrapUploader = (ui: React.ReactElement, queryClient: QueryClient) => (
  <Providers queryClient={queryClient}>{ui}</Providers>
);

function renderUploader(ui: React.ReactElement) {
  return render(wrapUploader(ui, testQueryClient()));
}

const dropzoneProps = () =>
  mocks.dropzoneProps as unknown as CapturedDropzoneProps;
const cropperProps = () =>
  mocks.cropperProps as unknown as CapturedCropperProps | undefined;

const dropFile = (file: File) => {
  act(() => {
    dropzoneProps().onDrop([file as FileWithPath]);
  });
};

const mp4File = () => new File(["video"], "clip.mp4", { type: "video/mp4" });
const gifFile = (name = "avatar.gif") =>
  new File(["gif"], name, { type: "image/gif" });

const rejectGifTooLarge = () => {
  const file = gifFile();
  Object.defineProperty(file, "size", { value: 15 * 1024 ** 2 + 1 });
  return file;
};

function makeCapture() {
  return {
    id: "capture-1",
    profileUserId: "user-1",
    storageKey: "capture.webp",
    imageUrl: "https://cdn.test/capture.webp",
    originalFilename: "capture.webp",
    originalFormat: "WEBP",
    mimeType: "image/webp",
    sizeBytes: 1024,
    width: 1920,
    height: 1080,
    moments: [],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: "public",
    source: "upload",
    likesCount: 0,
    commentsCount: 0,
    savesCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 1, name: "DragonSword: Awakening", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    caption: "Golden hour",
  };
}

const mockUploadAccepted = () =>
  vi
    .spyOn(ProfileService, "profileVideoControllerUploadV1")
    .mockResolvedValue({} as UploadProfileVideoResponseDto);

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  mocks.isSupporter = true;
  mocks.statusError = false;
  mocks.dropzoneProps = undefined;
  mocks.cropperProps = undefined;
  mocks.profileInvalidate.mockReset();
  mocks.profileData = undefined;
  mocks.captures = [];

  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });

  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    writable: true,
    value: vi.fn(() => "blob:preview"),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** The media is scaled and shifted so only the selected crop fills the frame. */
const expectPreviewFraming = (
  framing: Record<"width" | "height" | "left" | "top", string>,
) => {
  const { width, height, left, top } = screen.getByTestId(
    "profile-video-preview",
  ).style;
  expect({ width, height, left, top }).toEqual(framing);
};

/** Without a crop the server centres the frame, and so does the preview. */
const expectCenteredPreview = () => {
  const preview = screen.getByTestId("profile-video-preview");
  expect(preview.className).toContain("object-cover");
  expect(preview.style.left).toBe("");
  expect(preview.style.width).toBe("");
};

describe("ProfileEditAvatarUploader", () => {
  it("sends a supporter's GIF through the video flow and keeps the original", async () => {
    const upload = mockUploadAccepted();
    const updateImage = vi
      .spyOn(ProfileService, "profileControllerUpdateImageV1")
      .mockResolvedValue(undefined);
    const file = gifFile();
    vi.mocked(getCroppedImg).mockClear();

    renderUploader(<ProfileEditAvatarUploader />);

    expect(mocks.isSupporter).toBe(true);
    expect(dropzoneProps().accept).toHaveProperty("image/gif");
    expect(dropzoneProps().accept["image/gif"]).toEqual([".gif"]);

    dropFile(file);

    const probe = screen.getByTestId("profile-video-probe");
    expect(probe.tagName).toBe("IMG");
    fireEvent.load(probe);

    expect(cropperProps()?.image).toBe("blob:preview");
    expect(cropperProps()).not.toHaveProperty("video");
    expect(cropperProps()?.aspect).toBe(1);

    act(() => {
      cropperProps()?.onCropComplete({
        x: 10,
        y: 20,
        width: 50,
        height: 25,
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));

    expect(screen.getByTestId("profile-video-preview").tagName).toBe("IMG");
    expectPreviewFraming({
      width: "200%",
      height: "400%",
      left: "-20%",
      top: "-80%",
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    const payload = upload.mock.calls[0][0];
    expect(payload.file).toBe(file);
    expect(upload).toHaveBeenCalledWith({
      file,
      type: "avatar",
      cropX: 0.1,
      cropY: 0.2,
      cropWidth: 0.5,
      cropHeight: 0.25,
    });
    expect(getCroppedImg).not.toHaveBeenCalled();
    expect(updateImage).not.toHaveBeenCalled();
  });

  it("detects a GIF by extension when the MIME type is empty", () => {
    renderUploader(<ProfileEditAvatarUploader />);

    dropFile(new File(["gif"], "avatar.GIF", { type: "" }));

    const probe = screen.getByTestId("profile-video-probe");
    expect(probe.tagName).toBe("IMG");
    fireEvent.load(probe);
    expect(cropperProps()?.image).toBe("blob:preview");
    expect(cropperProps()).not.toHaveProperty("video");
  });

  it("rejects a GIF above 15 MiB before probing", () => {
    renderUploader(<ProfileEditAvatarUploader />);

    dropFile(rejectGifTooLarge());

    expect(screen.getByTestId("profile-upload-error").textContent).toBe(
      'upload.messages.rejectedTooLarge:{"size":"15"}',
    );
    expect(screen.queryByTestId("profile-video-probe")).toBeNull();
    expect(cropperProps()).toBeUndefined();
  });

  it("rejects a non-supporter's GIF with the forbidden message", () => {
    mocks.isSupporter = false;

    renderUploader(<ProfileEditAvatarUploader />);

    expect(dropzoneProps().accept).not.toHaveProperty("image/gif");
    dropFile(gifFile());

    expect(screen.getByTestId("profile-upload-error").textContent).toBe(
      "profileVideo.upload.messages.forbidden",
    );
    expect(screen.queryByTestId("profile-video-probe")).toBeNull();
    expect(cropperProps()).toBeUndefined();
  });

  it("skips cropping when a GIF cannot be previewed", async () => {
    const upload = mockUploadAccepted();
    const file = gifFile();

    renderUploader(<ProfileEditAvatarUploader />);

    dropFile(file);

    fireEvent.error(screen.getByTestId("profile-video-probe"));

    expect(screen.getByTestId("profile-video-center-crop-notice")).toBeTruthy();
    expectCenteredPreview();
    expect(cropperProps()).toBeUndefined();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    const payload = upload.mock.calls[0][0];
    expect(payload.file).toBe(file);
    expect(upload).toHaveBeenCalledWith({
      file,
      type: "avatar",
      cropX: undefined,
      cropY: undefined,
      cropWidth: undefined,
      cropHeight: undefined,
    });
  });

  it("lets a supporter select a video and uploads the normalized crop", async () => {
    const upload = mockUploadAccepted();
    const file = mp4File();

    renderUploader(<ProfileEditAvatarUploader />);

    expect(dropzoneProps().accept).toHaveProperty("video/mp4");
    expect(dropzoneProps().accept).toHaveProperty("image/gif");

    dropFile(file);

    const probe = screen.getByTestId("profile-video-probe");
    fireEvent.loadedMetadata(probe);

    expect(cropperProps()?.video).toBe("blob:preview");
    expect(cropperProps()?.aspect).toBe(1);
    expect(cropperProps()?.minZoom).toBe(1);

    act(() => {
      cropperProps()?.onCropComplete({
        x: 10,
        y: 20,
        width: 50,
        height: 25,
      });
    });

    fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));

    expect(screen.getByTestId("profile-video-preview").tagName).toBe("VIDEO");
    expectPreviewFraming({
      width: "200%",
      height: "400%",
      left: "-20%",
      top: "-80%",
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(upload).toHaveBeenCalledWith({
      file,
      type: "avatar",
      cropX: 0.1,
      cropY: 0.2,
      cropWidth: 0.5,
      cropHeight: 0.25,
    });
  });

  it("does not offer video to a non-supporter and links the supporter screen", () => {
    mocks.isSupporter = false;

    renderUploader(<ProfileEditAvatarUploader />);

    expect(dropzoneProps().accept).not.toHaveProperty("video/mp4");
    expect(dropzoneProps().accept).not.toHaveProperty("image/gif");
    expect(dropzoneProps().accept).toHaveProperty("image/png");
    expect(dropzoneProps().accept).toHaveProperty("image/jpeg");

    const notice = screen.getByTestId("profile-video-supporter-notice");
    expect(notice.textContent).toContain("profileVideo.supporter.title");
    expect(notice.querySelector("a")?.getAttribute("href")).toBe(
      "/home?settings=premium",
    );

    dropFile(mp4File());

    expect(screen.getByTestId("profile-upload-error").textContent).toBe(
      "profileVideo.upload.messages.forbidden",
    );
    expect(screen.queryByTestId("profile-video-probe")).toBeNull();
    expect(cropperProps()).toBeUndefined();
  });

  it("waits for the supporter status before rendering the dropzone", () => {
    mocks.isSupporter = null;

    const queryClient = testQueryClient();
    const { rerender } = render(
      wrapUploader(<ProfileEditAvatarUploader />, queryClient),
    );

    expect(screen.queryByTestId("dropzone")).toBeNull();
    expect(mocks.dropzoneProps).toBeUndefined();
    expect(screen.queryByTestId("profile-video-supporter-notice")).toBeNull();

    mocks.isSupporter = true;
    rerender(wrapUploader(<ProfileEditAvatarUploader />, queryClient));

    const accept = dropzoneProps().accept;
    expect(accept).toHaveProperty("video/mp4");
    expect(accept).toHaveProperty("video/webm");
    expect(accept).toHaveProperty("image/png");
    expect(screen.queryByTestId("profile-video-supporter-notice")).toBeNull();
  });

  it("keeps the image-only dropzone when the supporter status read fails", () => {
    mocks.statusError = true;

    renderUploader(<ProfileEditAvatarUploader />);

    const accept = dropzoneProps().accept;
    expect(accept).toHaveProperty("image/png");
    expect(accept).toHaveProperty("image/jpeg");
    expect(accept).not.toHaveProperty("video/mp4");
    expect(screen.queryByTestId("profile-video-supporter-notice")).toBeNull();
  });
});

describe("ProfileEditBannerUploader", () => {
  it("uses a capture as the banner from the captures source", async () => {
    mocks.profileData = {
      username: "alice",
      banner: null,
      bannerVideo: null,
    };
    mocks.captures = [makeCapture()];
    const setCover = vi
      .spyOn(CapturesService, "capturesShowcaseControllerSetCoverCaptureV1")
      .mockResolvedValue({} as never);
    const onClose = vi.fn();

    renderUploader(<ProfileEditBannerUploader onClose={onClose} />);

    fireEvent.click(screen.getByText("profile.bannerEditor.sourceCaptures"));
    expect(screen.getByText("profile.bannerEditor.capturesHelp")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Golden hour" }));

    expect(screen.getByText("profile.bannerEditor.web")).toBeTruthy();

    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: "captures.cover.setAsCover" }),
      );
    });

    await waitFor(() => expect(setCover).toHaveBeenCalledWith("capture-1"));
    expect(onClose).toHaveBeenCalled();
  });

  it("previews the saved framing on both devices and blocks stale crops", async () => {
    const blob = new Blob(["cropped"], { type: "image/jpeg" });
    const convert = vi
      .spyOn(imageUtils, "base64ToBlob")
      .mockResolvedValue(blob);
    const upload = vi
      .spyOn(ProfileService, "profileControllerUpdateImageV1")
      .mockResolvedValue(undefined);
    renderUploader(<ProfileEditBannerUploader />);
    dropFile(new File(["image"], "banner.jpg", { type: "image/jpeg" }));
    expect(cropperProps()?.aspect).toBe(1144 / 400);
    expect(cropperProps()?.minZoom).toBe(1);
    expect(
      (
        screen.getByRole("button", {
          name: "actions.confirm",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    const pixels = { x: 0, y: 60, width: 1144, height: 400 };
    act(() => {
      cropperProps()?.onCropAreaChange(pixels, pixels);
    });
    await waitFor(() =>
      expect(screen.getByText("profile.bannerEditor.web")).toBeTruthy(),
    );
    expect(getCroppedImg).toHaveBeenCalledWith("blob:preview", pixels);
    expect(screen.getByText("profile.bannerEditor.web")).toBeTruthy();
    expect(screen.getByText("profile.bannerEditor.mobile")).toBeTruthy();

    // Cropper can report its existing values when a user clicks a slider
    // thumb or pans against a boundary. No fresh crop event follows.
    act(() => {
      cropperProps()?.onCropChange({ x: 0, y: 0 });
      cropperProps()?.onZoomChange(1);
    });
    expect(
      (
        screen.getByRole("button", {
          name: "actions.confirm",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);

    let resolveCrop!: (value: string) => void;
    vi.mocked(getCroppedImg).mockImplementationOnce(
      () =>
        new Promise<string | null>((resolve) => {
          resolveCrop = resolve;
        }),
    );
    act(() => {
      cropperProps()?.onCropChange({ x: 0, y: 20 });
    });
    act(() => {
      cropperProps()?.onCropComplete(pixels, pixels);
    });
    act(() => {
      cropperProps()?.onCropChange({ x: 0, y: 40 });
    });
    await act(async () => {
      resolveCrop("data:image/jpeg;base64,stale");
    });
    expect(
      (
        screen.getByRole("button", {
          name: "actions.confirm",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    await act(async () => {
      cropperProps()?.onCropComplete(pixels, pixels);
    });
    fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    expect(screen.getByText("profile.bannerEditor.web")).toBeTruthy();
    expect(screen.getByText("profile.bannerEditor.mobile")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    await waitFor(() =>
      expect(upload).toHaveBeenCalledWith({ file: blob, type: "banner" }),
    );
    expect(convert).toHaveBeenCalledWith("data:image/jpeg;base64,cropped");
  });

  it("uses the same avatar poster for both supporter previews", () => {
    mocks.profileData = {
      username: "sectional-endowment4",
      avatar: { filename: "avatar-poster", extension: "jpg" },
      avatarVideo: { filename: "animated-avatar", extension: "mp4" },
      isSupporter: true,
      supporterPreferences: DEFAULT_SUPPORTER_PREFERENCES,
    };
    const { container } = renderUploader(
      <ProfileBannerPreview
        userId="user-1"
        src="data:image/jpeg;base64,banner"
      />,
    );
    const avatars = [...container.querySelectorAll(".mantine-Avatar-image")];
    expect(avatars).toHaveLength(2);
    expect(
      avatars.every((avatar) =>
        avatar.getAttribute("src")?.endsWith("avatar-poster.jpg"),
      ),
    ).toBe(true);
    expect(container.querySelectorAll("video")).toHaveLength(0);
    expect(screen.getAllByTestId("supporter-avatar-frame")).toHaveLength(2);
    expect(screen.getAllByText("sectional-endowment4")).toHaveLength(2);
  });

  it("sends the normalized crop fields at the banner aspect", async () => {
    const upload = mockUploadAccepted();
    const file = mp4File();

    renderUploader(<ProfileEditBannerUploader />);

    dropFile(file);

    fireEvent.loadedMetadata(screen.getByTestId("profile-video-probe"));

    expect(cropperProps()?.video).toBe("blob:preview");
    expect(cropperProps()?.aspect).toBe(1280 / 548);
    expect(cropperProps()?.minZoom).toBe(1);

    act(() => {
      cropperProps()?.onCropComplete({ x: 0, y: 0, width: 100, height: 50 });
    });

    fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(upload).toHaveBeenCalledWith({
      file,
      type: "banner",
      cropX: 0,
      cropY: 0,
      cropWidth: 1,
      cropHeight: 0.5,
    });
  });

  it("sends a supporter's GIF through the video flow and keeps the original", async () => {
    const upload = mockUploadAccepted();
    const updateImage = vi
      .spyOn(ProfileService, "profileControllerUpdateImageV1")
      .mockResolvedValue(undefined);
    const file = gifFile("banner.gif");
    vi.mocked(getCroppedImg).mockClear();

    renderUploader(<ProfileEditBannerUploader />);

    expect(dropzoneProps().accept).toHaveProperty("image/gif");
    expect(dropzoneProps().accept["image/gif"]).toEqual([".gif"]);

    dropFile(file);

    const probe = screen.getByTestId("profile-video-probe");
    expect(probe.tagName).toBe("IMG");
    fireEvent.load(probe);

    expect(cropperProps()?.image).toBe("blob:preview");
    expect(cropperProps()).not.toHaveProperty("video");
    expect(cropperProps()?.aspect).toBe(1280 / 548);

    act(() => {
      cropperProps()?.onCropComplete({ x: 30, y: 40, width: 50, height: 50 });
    });

    fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));

    expect(screen.getByTestId("profile-video-preview").tagName).toBe("IMG");
    expectPreviewFraming({
      width: "200%",
      height: "200%",
      left: "-60%",
      top: "-80%",
    });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    const payload = upload.mock.calls[0][0];
    expect(payload.file).toBe(file);
    expect(upload).toHaveBeenCalledWith({
      file,
      type: "banner",
      cropX: 0.3,
      cropY: 0.4,
      cropWidth: 0.5,
      cropHeight: 0.5,
    });
    expect(getCroppedImg).not.toHaveBeenCalled();
    expect(updateImage).not.toHaveBeenCalled();
  });

  it("detects a GIF by extension when the MIME type is empty", () => {
    renderUploader(<ProfileEditBannerUploader />);

    dropFile(new File(["gif"], "banner.GIF", { type: "" }));

    const probe = screen.getByTestId("profile-video-probe");
    expect(probe.tagName).toBe("IMG");
    fireEvent.load(probe);
    expect(cropperProps()?.image).toBe("blob:preview");
    expect(cropperProps()).not.toHaveProperty("video");
  });

  it("rejects a GIF above 15 MiB before probing", () => {
    renderUploader(<ProfileEditBannerUploader />);

    dropFile(rejectGifTooLarge());

    expect(screen.getByTestId("profile-upload-error").textContent).toBe(
      'upload.messages.rejectedTooLarge:{"size":"15"}',
    );
    expect(screen.queryByTestId("profile-video-probe")).toBeNull();
    expect(cropperProps()).toBeUndefined();
  });

  it("rejects a non-supporter's GIF with the forbidden message", () => {
    mocks.isSupporter = false;

    renderUploader(<ProfileEditBannerUploader />);

    expect(dropzoneProps().accept).not.toHaveProperty("image/gif");
    dropFile(gifFile("banner.gif"));

    expect(screen.getByTestId("profile-upload-error").textContent).toBe(
      "profileVideo.upload.messages.forbidden",
    );
    expect(screen.queryByTestId("profile-video-probe")).toBeNull();
    expect(cropperProps()).toBeUndefined();
  });

  it("skips cropping when a GIF cannot be previewed", async () => {
    const upload = mockUploadAccepted();
    const file = gifFile("banner.gif");

    renderUploader(<ProfileEditBannerUploader />);

    dropFile(file);

    fireEvent.error(screen.getByTestId("profile-video-probe"));

    expect(screen.getByTestId("profile-video-center-crop-notice")).toBeTruthy();
    expectCenteredPreview();
    expect(cropperProps()).toBeUndefined();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    const payload = upload.mock.calls[0][0];
    expect(payload.file).toBe(file);
    expect(upload).toHaveBeenCalledWith({
      file,
      type: "banner",
      cropX: undefined,
      cropY: undefined,
      cropWidth: undefined,
      cropHeight: undefined,
    });
  });

  it("keeps accepting non-GIF image formats", () => {
    mocks.isSupporter = false;

    renderUploader(<ProfileEditBannerUploader />);

    const accept = dropzoneProps().accept;
    expect(accept).not.toHaveProperty("image/gif");
    expect(accept).not.toHaveProperty("video/mp4");

    for (const mimeType of [
      "image/png",
      "image/jpeg",
      "image/svg+xml",
      "image/webp",
      "image/avif",
      "image/heic",
      "image/heif",
    ]) {
      expect(accept[mimeType]).toBeTruthy();
    }

    const notice = screen.getByTestId("profile-video-supporter-notice");
    expect(notice.textContent).toContain("profileVideo.supporter.title");

    dropFile(new File(["image"], "banner.webp", { type: "image/webp" }));

    expect(cropperProps()?.image).toBe("blob:preview");
    expect(cropperProps()?.video).toBeUndefined();
  });

  it("waits for the supporter status before rendering the dropzone", () => {
    mocks.isSupporter = null;

    const queryClient = testQueryClient();
    const { rerender } = render(
      wrapUploader(<ProfileEditBannerUploader />, queryClient),
    );

    expect(screen.queryByTestId("dropzone")).toBeNull();
    expect(mocks.dropzoneProps).toBeUndefined();
    expect(screen.queryByTestId("profile-video-supporter-notice")).toBeNull();

    mocks.isSupporter = true;
    rerender(wrapUploader(<ProfileEditBannerUploader />, queryClient));

    const accept = dropzoneProps().accept;
    expect(accept).toHaveProperty("video/mp4");
    expect(accept).toHaveProperty("video/webm");
    expect(accept).toHaveProperty("image/webp");
  });

  it("keeps the image-only dropzone when the supporter status read fails", () => {
    mocks.statusError = true;

    renderUploader(<ProfileEditBannerUploader />);

    const accept = dropzoneProps().accept;
    expect(accept).toHaveProperty("image/png");
    expect(accept).not.toHaveProperty("video/mp4");
    expect(screen.queryByTestId("profile-video-supporter-notice")).toBeNull();
  });

  it("skips cropping when the video cannot be previewed", async () => {
    const upload = mockUploadAccepted();
    const file = new File(["video"], "clip.mov", {
      type: "video/quicktime",
    });

    renderUploader(<ProfileEditBannerUploader />);

    dropFile(file);

    fireEvent.error(screen.getByTestId("profile-video-probe"));

    expect(screen.getByTestId("profile-video-center-crop-notice")).toBeTruthy();
    expect(cropperProps()).toBeUndefined();

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "actions.confirm" }));
    });

    await waitFor(() => expect(upload).toHaveBeenCalledTimes(1));
    expect(upload).toHaveBeenCalledWith({
      file,
      type: "banner",
      cropX: undefined,
      cropY: undefined,
      cropWidth: undefined,
      cropHeight: undefined,
    });
  });
});
