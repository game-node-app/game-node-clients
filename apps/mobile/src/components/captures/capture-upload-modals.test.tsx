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
import type {
  CaptureProcessingStatusResponseDto,
  CaptureUploadAcceptedDto,
  CancelablePromise,
  DetectedCaptureFileDto,
  DetectCaptureContextResponseDto,
  SteamImportPreviewResponseDto,
} from "@repo/wrapper/server";
import {
  CaptureProcessingItemDto,
  CaptureUploadAcceptedDto as AcceptedDtoClass,
  CapturesService,
  DetectedCaptureFileDto as DetectedFileClass,
} from "@repo/wrapper/server";
import type { CaptureUploadModalProps } from "../../../../../packages/ui/src/components/captures/upload/captureUploadTypes";
import {
  CaptureDraftComposer,
  CaptureUploadModal,
} from "../../../../../packages/ui/src/components/captures/upload/CaptureUploadModal";
import { useMobileCaptureUpload } from "./useMobileCaptureUpload";
import { capturesKeys } from "../../../../../packages/ui/src/components/captures/hooks/captureQueryKeys";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";

const { useSession } = vi.hoisted(() => ({
  useSession: vi.fn(),
}));

const notificationsShow = vi.hoisted(() => vi.fn());

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession },
}));

vi.mock("@mantine/notifications", () => ({
  notifications: { show: notificationsShow },
}));

vi.mock("@repo/locales", () => {
  const messages: Record<string, string> = {
    "captures.upload.editPhoto": "Edit {{name}}",
    "captures.upload.selectCapture": "Select {{name}}",
    "captures.upload.captionLabel":
      "Caption · photo {{index}} of {{total}} ({{count}} / 280)",
    "captures.upload.applyToSelected": "Apply details to {{count}} selected",
    "captures.upload.publishReady": "Publish {{count}} ready",
    "captures.upload.mobileUnreadyHint_one":
      "{{count}} photo needs a game to be published",
    "captures.upload.mobileUnreadyHint_other":
      "{{count}} photos need a game to be published",
    "captures.upload.publishedSuccess_one": "{{count}} capture published!",
    "captures.upload.publishedSuccess_other": "{{count}} captures published!",
    "captures.upload.summaryPublished": "{{count}} published",
    "captures.upload.send": "Upload {{count}}",
    "captures.upload.sent": "{{count}} uploaded",
    "captures.upload.forPostPrivacy": "Private until the post is published",
    "captures.upload.mobilePublishedTitle": "Captures published",
    "captures.upload.needsGameBadge": "Needs a game",
    "captures.upload.mobileNext": "Next ({{count}})",
    "captures.upload.mobilePublishTitle": "Publish {{count}} captures",
    "captures.upload.mobilePickerTitle": "Add captures",
    "captures.upload.mobilePrivacyNote": "Privacy note",
    "captures.upload.mobileSelectPhotos": "Select photos from device",
    "captures.upload.mobileTakePhoto": "Take photo",
    "captures.upload.addMore": "Add more",
    "captures.upload.quotaPending": "{{count}} pending in queue",
    "captures.upload.supporterUpsellShort": "Supporter offers 50 GB and 4K",
    "captures.upload.done": "Done",
    "captures.upload.footerPublishing": "Uploading captures…",
    "captures.upload.statusWaiting": "Waiting for processing to catch up",
    "captures.edge.itemPublished": "Published",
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

class FakeXMLHttpRequest {
  static instances: FakeXMLHttpRequest[] = [];

  upload = { onprogress: null as ((event: unknown) => void) | null };
  status = 0;
  statusText = "";
  responseText = "";
  withCredentials = false;
  filename = "";
  fields: Record<string, unknown> = {};
  settled = false;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onabort: (() => void) | null = null;
  ontimeout: (() => void) | null = null;

  open = vi.fn();
  setRequestHeader = vi.fn();
  abort = vi.fn();
  send = vi.fn((formData: FormData) => {
    const file = formData.get("file");

    this.filename = file instanceof File ? file.name : "";
    this.fields = Object.fromEntries(formData.entries());
    FakeXMLHttpRequest.instances.push(this);
  });

  static reset() {
    FakeXMLHttpRequest.instances = [];
  }
}

let modalPropsLog: ModalComponentProps[] = [];

const MockModal = ({ opened, children, ...rest }: ModalComponentProps) => {
  modalPropsLog.push({ opened, children, ...rest });

  return opened ? <div>{children}</div> : null;
};

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
}

interface DetectionConfig {
  gameId: number | null;
  gameName: string | null;
  gameCoverUrl?: string | null;
  detectionMethod?: DetectedCaptureFileDto["detectionMethod"];
}

let detectionByFilename: Record<string, DetectionConfig> = {};
let quickSuggestions: DetectCaptureContextResponseDto["quickSuggestions"] = [];
let quotaResponse = {
  usedBytes: 0,
  limitBytes: 100 * 1024 * 1024 * 1024,
  totalCaptures: 3,
  isSupporter: false,
};
let processingResponseValue: CaptureProcessingStatusResponseDto =
  processingResponse();

function processingResponse(
  overrides: Partial<CaptureProcessingStatusResponseDto> = {},
): CaptureProcessingStatusResponseDto {
  return {
    processing: [],
    failed: [],
    processingCount: 0,
    failedCount: 0,
    maxProcessing: 30,
    ...overrides,
  };
}

function acceptedDto(id: string): CaptureUploadAcceptedDto {
  return {
    id,
    processingStatus: AcceptedDtoClass.processingStatus.PROCESSING,
    originalFilename: null,
    sizeBytes: 8,
  };
}

function createInputFiles(names: string[]): File[] {
  return names.map((name) => new File([name], name, { type: "image/png" }));
}

async function completeUpload(
  xhr: FakeXMLHttpRequest,
  body: unknown,
  status = 202,
) {
  await act(async () => {
    xhr.settled = true;
    xhr.status = status;
    xhr.statusText = status === 202 ? "Accepted" : "Error";
    xhr.responseText = JSON.stringify(body);
    xhr.onload?.();
    await Promise.resolve();
  });
}

async function acceptUpload(xhr: FakeXMLHttpRequest, id: string) {
  await completeUpload(xhr, acceptedDto(id));
}

function renderModal(
  variant: "desktop" | "mobile",
  props: Partial<CaptureUploadModalProps> = {},
) {
  const client = createClient();
  const onClose = vi.fn();
  const onPublished = vi.fn();

  const utils = render(
    <QueryClientProvider client={client}>
      <MantineProvider>
        <UIProvider
          presenters={{ Modal: MockModal }}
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
          <CaptureUploadModal
            variant={variant}
            opened
            onClose={onClose}
            onPublished={onPublished}
            {...props}
          />
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );

  return { ...utils, client, onClose, onPublished };
}

function renderComposer(props: Partial<CaptureUploadModalProps> = {}) {
  const client = createClient();
  const onClose = vi.fn();
  const onPublished = vi.fn();

  const utils = render(
    <QueryClientProvider client={client}>
      <MantineProvider>
        <UIProvider
          presenters={{ Modal: MockModal }}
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
          <CaptureDraftComposer
            onClose={onClose}
            onPublished={onPublished}
            {...props}
          />
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );

  return { ...utils, client, onClose, onPublished };
}

function addFiles(container: HTMLElement, files: File[]) {
  const input = container.querySelector(
    'input[type="file"]',
  ) as HTMLInputElement;

  Object.defineProperty(input, "files", {
    value: files,
    configurable: true,
  });
  fireEvent.change(input);
}

function addFilesToInput(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, "files", {
    value: files,
    configurable: true,
  });
  fireEvent.change(input);
}

function renderMobileUploadHook() {
  const client = createClient();

  const Harness = () => {
    const { openUpload, modals } = useMobileCaptureUpload({ userId: USER_ID });

    return (
      <>
        {modals}
        <button type="button" onClick={openUpload}>
          Open upload
        </button>
      </>
    );
  };

  return render(
    <QueryClientProvider client={client}>
      <MantineProvider>
        <UIProvider
          presenters={{ Modal: MockModal }}
          hooks={
            {
              useRouter: () => ({
                pathname: "/home",
                back: () => {},
                push: async () => {},
                query: new URLSearchParams(),
              }),
            } as never
          }
        >
          <Harness />
        </UIProvider>
      </MantineProvider>
    </QueryClientProvider>,
  );
}

function rowElement(filename: string): HTMLElement {
  const element = screen
    .getByText(filename)
    .closest("[data-status]") as HTMLElement;

  return element;
}

async function addAndWaitForReady(
  container: HTMLElement,
  names: string[],
  expectedStatuses?: Record<string, string>,
) {
  addFiles(container, createInputFiles(names));

  const expected = names.map((name) => expectedStatuses?.[name] ?? "ready");

  await waitFor(() => {
    const statuses = Array.from(
      container.querySelectorAll("[data-status]"),
    ).map((element) => element.getAttribute("data-status"));

    expect(statuses).toHaveLength(names.length);
    for (const status of new Set(expected)) {
      expect(statuses.filter((entry) => entry === status)).toHaveLength(
        expected.filter((entry) => entry === status).length,
      );
    }
  });
}

async function openGamePickerAndChoose(
  currentGame: string | RegExp,
  nextGame: string,
) {
  const trigger = screen.getByRole("button", { name: currentGame });

  fireEvent.click(trigger);
  const option = await screen.findByRole("option", {
    name: new RegExp(nextGame),
  });

  fireEvent.click(option);
}

async function settleProcessing(
  client: QueryClient,
  waitForPublished: () => void,
) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10));
    await client.invalidateQueries({
      queryKey: capturesKeys.processing(USER_ID),
    });
  });

  await waitFor(waitForPublished);
}

beforeEach(() => {
  modalPropsLog = [];
  useSession.mockReturnValue({
    data: { user: { id: USER_ID } },
    isPending: false,
  });

  notificationsShow.mockReset();
  FakeXMLHttpRequest.reset();
  vi.stubGlobal("XMLHttpRequest", FakeXMLHttpRequest);

  detectionByFilename = {};
  quickSuggestions = [];
  quotaResponse = {
    usedBytes: 0,
    limitBytes: 100 * 1024 * 1024 * 1024,
    totalCaptures: 3,
    isSupporter: false,
  };
  processingResponseValue = processingResponse();

  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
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

  vi.spyOn(
    CapturesService,
    "capturesControllerDetectContextV1",
  ).mockImplementation((body) => {
    const files = body.filenames.map((filename): DetectedCaptureFileDto => {
      const config = detectionByFilename[filename] ?? {
        gameId: 1,
        gameName: "Portal 2",
      };
      const detectionMethod =
        config.detectionMethod ??
        (config.gameId != null
          ? DetectedFileClass.detectionMethod.TITLE_MATCH
          : DetectedFileClass.detectionMethod.UNRECOGNIZED);

      return {
        filename,
        gameId: config.gameId,
        gameName: config.gameName,
        gameCoverUrl: config.gameCoverUrl ?? null,
        platformLabel: null,
        capturedAt: null,
        playtimeMinutes: null,
        achievementName: null,
        detectionMethod,
      };
    });

    return Promise.resolve({
      files,
      quickSuggestions,
    } satisfies DetectCaptureContextResponseDto) as unknown as CancelablePromise<DetectCaptureContextResponseDto>;
  });

  vi.spyOn(CapturesService, "capturesControllerGetQuotaV1").mockImplementation(
    () =>
      Promise.resolve(quotaResponse) as unknown as CancelablePromise<
        typeof quotaResponse
      > as never,
  );

  vi.spyOn(
    CapturesService,
    "capturesControllerGetProcessingStatusV1",
  ).mockImplementation(
    () =>
      Promise.resolve(
        processingResponseValue,
      ) as unknown as CancelablePromise<CaptureProcessingStatusResponseDto>,
  );

  vi.spyOn(
    CapturesService,
    "capturesControllerGetSteamImportPreviewV1",
  ).mockResolvedValue({
    items: [],
    page: 1,
    hasNextPage: false,
    message: null,
  } as unknown as SteamImportPreviewResponseDto);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("CaptureUploadModal desktop onboarding", () => {
  it("shows a single drop surface, secondary triggers and no batch panel or upsell", async () => {
    quotaResponse = { ...quotaResponse, isSupporter: false };
    const { container } = renderModal("desktop");

    await waitFor(() =>
      expect(
        screen.queryByRole("button", {
          name: "captures.upload.dropzoneBrowse",
        }),
      ).not.toBeNull(),
    );

    expect(
      screen.getAllByRole("button", {
        name: "captures.upload.dropzoneBrowse",
      }),
    ).toHaveLength(1);
    expect(
      screen.getByRole("button", { name: /captures\.upload\.steamTitle/ }),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: /captures\.upload\.consoleTitle/ }),
    ).not.toBeNull();

    expect(screen.queryByText("captures.upload.queueTitle")).toBeNull();
    expect(screen.queryByText("captures.upload.photoDetailsTitle")).toBeNull();
    expect(screen.queryByText("captures.upload.batchDetailsTitle")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "captures.upload.selectAll" }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "captures.upload.addMore" }),
    ).toBeNull();
    expect(screen.queryByText("captures.upload.quotaPending")).toBeNull();
    expect(screen.queryByText("Supporter offers 50 GB and 4K")).toBeNull();

    const previewSpy = vi.spyOn(
      CapturesService,
      "capturesControllerGetSteamImportPreviewV1",
    );
    fireEvent.click(
      screen.getByRole("button", { name: /captures\.upload\.steamTitle/ }),
    );
    await waitFor(() => expect(previewSpy).toHaveBeenCalledWith(1));

    const inputClickSpy = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => {});
    fireEvent.click(
      screen.getByRole("button", { name: /captures\.upload\.consoleTitle/ }),
    );
    expect(inputClickSpy).toHaveBeenCalledTimes(1);

    expect(container.querySelectorAll('input[type="file"]')).toHaveLength(3);
  });

  it("shows pending count and the upsell for non-supporters with a queue", async () => {
    quotaResponse = { ...quotaResponse, isSupporter: false };
    const { container } = renderModal("desktop");

    await addAndWaitForReady(container, ["capture-0.png"]);

    expect(screen.getByText("1 pending in queue")).not.toBeNull();
    expect(screen.getByText("Supporter offers 50 GB and 4K")).not.toBeNull();
  });
});

describe("CaptureUploadModal desktop active photo", () => {
  it("separates active photo, selection and batch apply", async () => {
    quotaResponse = { ...quotaResponse, isSupporter: true };
    detectionByFilename = {
      "capture-0.png": { gameId: 1, gameName: "Portal 2" },
      "capture-1.png": { gameId: 2, gameName: "Hollow Knight" },
    };
    quickSuggestions = [
      {
        id: 3,
        name: "Celeste",
        coverUrl: null,
      } as DetectCaptureContextResponseDto["quickSuggestions"][number],
    ];

    const { container } = renderModal("desktop");
    await addAndWaitForReady(container, ["capture-0.png", "capture-1.png"]);

    expect(
      screen.getByText("captures.upload.photoDetailsTitle"),
    ).not.toBeNull();
    expect(screen.queryByText("captures.upload.batchDetailsTitle")).toBeNull();
    expect(screen.queryByText("captures.upload.batchDetailsHint")).toBeNull();

    const captionInput = screen.getByPlaceholderText(
      "captures.upload.captionPlaceholder",
    ) as HTMLTextAreaElement;

    expect(screen.getByLabelText("Caption · photo 1 of 2 (0 / 280)")).toBe(
      captionInput,
    );
    fireEvent.change(captionInput, { target: { value: "first caption" } });

    const checkbox0 = screen.getByRole("checkbox", {
      name: "Select capture-0.png",
    }) as HTMLInputElement;
    const checkbox1 = screen.getByRole("checkbox", {
      name: "Select capture-1.png",
    }) as HTMLInputElement;

    expect(checkbox0.checked).toBe(true);
    expect(checkbox1.checked).toBe(true);

    fireEvent.click(checkbox0);
    expect(checkbox0.checked).toBe(false);

    expect(rowElement("capture-1.png").getAttribute("role")).toBeNull();
    fireEvent.click(rowElement("capture-1.png"));
    expect(captionInput.value).toBe("first caption");

    fireEvent.click(screen.getByRole("button", { name: "Edit capture-1.png" }));

    expect(checkbox0.checked).toBe(false);
    expect(checkbox1.checked).toBe(true);
    expect(
      screen.getByRole("button", { name: "Edit capture-1.png" }),
    ).not.toBeNull();

    const captionInput2 = screen.getByPlaceholderText(
      "captures.upload.captionPlaceholder",
    ) as HTMLTextAreaElement;
    expect(captionInput2.value).toBe("");
    fireEvent.change(captionInput2, { target: { value: "second caption" } });

    fireEvent.click(checkbox0);
    expect(checkbox0.checked).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Edit capture-0.png" }));
    expect(
      (
        screen.getByPlaceholderText(
          "captures.upload.captionPlaceholder",
        ) as HTMLTextAreaElement
      ).value,
    ).toBe("first caption");

    fireEvent.click(screen.getByRole("button", { name: "Edit capture-1.png" }));

    await openGamePickerAndChoose(/Hollow Knight/, "Celeste");

    fireEvent.click(
      screen.getByRole("button", { name: "captures.moments.boss" }),
    );
    fireEvent.click(
      screen.getByRole("switch", { name: "captures.upload.containsSpoiler" }),
    );
    fireEvent.change(
      screen.getByLabelText("captures.upload.spoilerThresholdHours"),
      { target: { value: "24" } },
    );
    fireEvent.click(screen.getByText("captures.visibility.private"));

    const applyButton = screen.getByRole("button", {
      name: "Apply details to 2 selected",
    });
    fireEvent.click(applyButton);

    fireEvent.click(screen.getByRole("button", { name: "Edit capture-0.png" }));

    expect(screen.getByRole("button", { name: /Celeste/ })).not.toBeNull();
    expect(
      screen
        .getByRole("button", { name: "captures.moments.boss" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      (
        screen.getByRole("switch", {
          name: "captures.upload.containsSpoiler",
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
    expect(
      (
        screen.getByLabelText(
          "captures.upload.spoilerThresholdHours",
        ) as HTMLInputElement
      ).value,
    ).toBe("24 h");
    expect(
      (
        screen.getByRole("radio", {
          name: "captures.visibility.private",
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
    expect(
      (
        screen.getByPlaceholderText(
          "captures.upload.captionPlaceholder",
        ) as HTMLTextAreaElement
      ).value,
    ).toBe("first caption");

    expect(screen.queryByText("Supporter offers 50 GB and 4K")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Edit capture-1.png" }));
    expect(
      (
        screen.getByPlaceholderText(
          "captures.upload.captionPlaceholder",
        ) as HTMLTextAreaElement
      ).value,
    ).toBe("second caption");
  });
});

describe("CaptureUploadModal for a post", () => {
  it.each(["desktop", "mobile"] as const)(
    "uploads private captures without asking who can see them (%s)",
    async (variant) => {
      detectionByFilename = {
        "portal.png": { gameId: 1, gameName: "Portal 2" },
      };
      const onClose = vi.fn();
      const { container } = renderModal(variant, { forPost: true, onClose });
      await addAndWaitForReady(container, ["portal.png"]);
      if (variant === "mobile") {
        fireEvent.click(screen.getByRole("button", { name: "Next (1)" }));
      }

      expect(
        screen.getByText("Private until the post is published"),
      ).not.toBeNull();
      expect(screen.queryByText("captures.visibility.label")).toBeNull();

      fireEvent.click(screen.getByRole("button", { name: "Upload 1" }));
      await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(1));
      expect(FakeXMLHttpRequest.instances[0]?.fields).toMatchObject({
        forPost: "true",
        visibility: "private",
      });

      await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
      await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    },
  );
});

describe("CaptureUploadModal desktop publishing", () => {
  it("publishes without toast, retires rows and keeps a success panel with Done", async () => {
    detectionByFilename = {
      "capture-0.png": { gameId: 1, gameName: "Portal 2" },
      "capture-1.png": { gameId: 2, gameName: "Hollow Knight" },
    };

    const { container, client } = renderModal("desktop");
    await addAndWaitForReady(container, ["capture-0.png", "capture-1.png"]);

    expect(screen.getByRole("status").getAttribute("aria-live")).toBe("polite");
    expect(screen.getByRole("status").getAttribute("aria-atomic")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Publish 2 ready" }));

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(2));

    const instance0 = FakeXMLHttpRequest.instances.find(
      (instance) => instance.filename === "capture-0.png",
    ) as FakeXMLHttpRequest;
    const instance1 = FakeXMLHttpRequest.instances.find(
      (instance) => instance.filename === "capture-1.png",
    ) as FakeXMLHttpRequest;

    await acceptUpload(instance0, "capture-0");
    await acceptUpload(instance1, "capture-1");

    processingResponseValue = processingResponse();
    await settleProcessing(client, () => {
      expect(rowElement("capture-0.png").getAttribute("data-status")).toBe(
        "published",
      );
      expect(rowElement("capture-1.png").getAttribute("data-status")).toBe(
        "published",
      );
    });

    expect(notificationsShow).not.toHaveBeenCalled();
    expect(
      (
        screen.getByRole("checkbox", {
          name: "Select capture-0.png",
        }) as HTMLInputElement
      ).disabled,
    ).toBe(true);
    expect(
      screen.queryByRole("button", { name: /Apply details to/ }),
    ).toBeNull();
    expect(screen.getByRole("button", { name: "Done" })).not.toBeNull();

    await waitFor(
      () => {
        expect(screen.queryByText("capture-0.png")).toBeNull();
        expect(screen.queryByText("capture-1.png")).toBeNull();
      },
      { timeout: 3000 },
    );

    expect(screen.getAllByText("2 captures published!")).toHaveLength(1);
    expect(screen.queryByText("2 published")).toBeNull();
    expect(screen.queryByText("captures.upload.dropzoneTitle")).toBeNull();
    expect(screen.getByRole("button", { name: "Done" })).not.toBeNull();
  });

  it("keeps the published footer summary on a partial publish", async () => {
    detectionByFilename = {
      "portal.png": { gameId: 1, gameName: "Portal 2" },
      "unknown.png": { gameId: null, gameName: null },
    };

    const { container, client } = renderModal("desktop");
    await addAndWaitForReady(container, ["portal.png", "unknown.png"], {
      "portal.png": "ready",
      "unknown.png": "needs_game",
    });

    fireEvent.click(screen.getByRole("button", { name: "Publish 1 ready" }));

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(1));
    expect(FakeXMLHttpRequest.instances[0]?.filename).toBe("portal.png");

    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");
    processingResponseValue = processingResponse();
    await settleProcessing(client, () => {
      expect(screen.getByText("1 published")).not.toBeNull();
    });

    expect(screen.queryByText("1 capture published!")).toBeNull();
    expect(screen.getByText("1 published")).not.toBeNull();
  });

  it("shows the published footer count when the quota card replaces the success panel", async () => {
    detectionByFilename = {
      "portal.png": { gameId: 1, gameName: "Portal 2" },
    };

    const { container, client } = renderModal("desktop");
    await addAndWaitForReady(container, ["portal.png"]);

    fireEvent.click(screen.getByRole("button", { name: "Publish 1 ready" }));
    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(1));
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");

    processingResponseValue = processingResponse();
    await settleProcessing(client, () => {
      expect(screen.queryByText("portal.png")).toBeNull();
    });

    await act(async () => {
      client.setQueryData(capturesKeys.quota(USER_ID), {
        usedBytes: 100,
        limitBytes: 100,
        totalCaptures: 1,
        isSupporter: false,
      });
    });

    await waitFor(() =>
      expect(screen.getByText("captures.edge.quotaFullTitle")).not.toBeNull(),
    );
    expect(screen.queryByText("1 capture published!")).toBeNull();
    expect(screen.getByText("1 published")).not.toBeNull();
  });
});

describe("CaptureDraftComposer inline publishing", () => {
  it("shows a single success count without the footer summary", async () => {
    detectionByFilename = {
      "portal.png": { gameId: 1, gameName: "Portal 2" },
    };

    const { container, client } = renderComposer();
    addFiles(container, createInputFiles(["portal.png"]));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "feed.composer.publish" }),
      ).not.toBeNull(),
    );

    fireEvent.click(screen.getByRole("button", { name: "feed.composer.publish" }));

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(1));
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");

    processingResponseValue = processingResponse();
    await settleProcessing(client, () => {
      expect(screen.getAllByText("1 capture published!")).toHaveLength(1);
    });

    expect(screen.queryByText("1 published")).toBeNull();
  });

  it("keeps Publish visible and says a game is missing", async () => {
    detectionByFilename = { "portal.png": { gameId: null, gameName: null } };

    const { container } = renderComposer();
    addFiles(container, createInputFiles(["portal.png"]));

    expect(
      await screen.findByText("Needs a game"),
    ).not.toBeNull();
    expect(
      screen
        .getByRole("button", { name: "feed.composer.publish" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });
});

describe("CaptureUploadModal mobile", () => {
  it("edits only the active photo and keeps other photos unchanged", async () => {
    detectionByFilename = {
      "portal.png": { gameId: 1, gameName: "Portal 2" },
      "knight.png": { gameId: 2, gameName: "Hollow Knight" },
    };
    quickSuggestions = [
      {
        id: 3,
        name: "Celeste",
        coverUrl: null,
      } as DetectCaptureContextResponseDto["quickSuggestions"][number],
    ];

    const { container } = renderModal("mobile");
    await addAndWaitForReady(container, ["portal.png", "knight.png"]);

    fireEvent.click(screen.getByRole("button", { name: "Next (2)" }));

    expect(screen.getByRole("button", { name: "portal.png" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "knight.png" })).not.toBeNull();

    expect(screen.getByText("Portal 2", { selector: "p" })).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "knight.png" }));

    expect(
      screen.getByText("Hollow Knight", { selector: "p" }),
    ).not.toBeNull();

    await openGamePickerAndChoose(
      "captures.upload.mobileChange",
      "Celeste",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "captures.moments.boss" }),
    );
    fireEvent.click(
      screen.getByRole("switch", { name: "captures.upload.containsSpoiler" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: /captures.visibility.public/ }),
    );
    fireEvent.change(
      screen.getByPlaceholderText("captures.upload.captionPlaceholder"),
      { target: { value: "photo two caption" } },
    );

    expect(screen.getByText("Celeste", { selector: "p" })).not.toBeNull();
    expect(
      screen
        .getByRole("button", { name: "captures.moments.boss" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(
      (
        screen.getByRole("switch", {
          name: "captures.upload.containsSpoiler",
        }) as HTMLInputElement
      ).checked,
    ).toBe(true);
    expect(
      screen.getByRole("button", { name: /captures.visibility.followers/ }),
    ).not.toBeNull();
    expect(
      (
        screen.getByPlaceholderText(
          "captures.upload.captionPlaceholder",
        ) as HTMLTextAreaElement
      ).value,
    ).toBe("photo two caption");

    fireEvent.click(screen.getByRole("button", { name: "portal.png" }));

    expect(screen.getByText("Portal 2", { selector: "p" })).not.toBeNull();
    expect(
      screen
        .getByRole("button", { name: "captures.moments.boss" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      (
        screen.getByRole("switch", {
          name: "captures.upload.containsSpoiler",
        }) as HTMLInputElement
      ).checked,
    ).toBe(false);
    expect(
      screen.getByRole("button", { name: /captures.visibility.public/ }),
    ).not.toBeNull();
    expect(
      (
        screen.getByPlaceholderText(
          "captures.upload.captionPlaceholder",
        ) as HTMLTextAreaElement
      ).value,
    ).toBe("");
  });

  it("publishes only the ready subset and explains unresolved photos", async () => {
    detectionByFilename = {
      "portal.png": { gameId: 1, gameName: "Portal 2" },
      "unknown.png": {
        gameId: null,
        gameName: null,
        detectionMethod: DetectedFileClass.detectionMethod.UNRECOGNIZED,
      },
    };
    processingResponseValue = processingResponse({
      processing: [
        {
          id: "capture-0",
          originalFilename: "portal.png",
          gameId: 1,
          processingStatus:
            CaptureProcessingItemDto.processingStatus.PROCESSING,
          processingError: null,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      processingCount: 1,
    });

    const { container, client } = renderModal("mobile");
    await addAndWaitForReady(container, ["portal.png", "unknown.png"], {
      "portal.png": "ready",
      "unknown.png": "needs_game",
    });

    expect(screen.getByText("Needs a game")).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next (2)" }));

    expect(
      screen.getByText("1 photo needs a game to be published"),
    ).not.toBeNull();
    const publishButton = screen.getByRole("button", {
      name: "Publish 1 ready",
    }) as HTMLButtonElement;
    expect(publishButton.disabled).toBe(false);

    fireEvent.click(publishButton);

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(1));
    expect(FakeXMLHttpRequest.instances[0]?.filename).toBe("portal.png");

    expect(
      screen.getByRole("button", { name: "Uploading captures…" }),
    ).not.toBeNull();

    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");

    await waitFor(() => {
      const done = screen.getByRole("button", {
        name: "Done",
      }) as HTMLButtonElement;

      expect(done.disabled).toBe(false);
    });

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /portal\.png/ }),
      ).not.toBeNull(),
    );

    expect(screen.getByRole("button", { name: /unknown\.png/ })).not.toBeNull();
    expect(FakeXMLHttpRequest.instances).toHaveLength(1);
    expect(notificationsShow).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /portal\.png/ }));

    expect(screen.getAllByText("Portal 2").length).toBeGreaterThan(0);

    processingResponseValue = processingResponse();
    await settleProcessing(client, () => {
      expect(
        screen.getByRole("button", { name: "Done" }).hasAttribute("disabled"),
      ).toBe(false);
    });

    expect(screen.getByRole("button", { name: /unknown\.png/ })).not.toBeNull();
    expect(screen.queryByText("1 capture published!")).toBeNull();
    // Partial success still shows the footer summary; only the success panel
    // hides it because it already announces the published count.
    expect(screen.getByText("1 published")).not.toBeNull();
  });

  it("shows a success panel and Done after published rows retire", async () => {
    detectionByFilename = {
      "portal.png": { gameId: 1, gameName: "Portal 2" },
    };

    const { container, client, onClose } = renderModal("mobile");
    await addAndWaitForReady(container, ["portal.png"]);

    fireEvent.click(screen.getByRole("button", { name: "Next (1)" }));
    fireEvent.click(screen.getByRole("button", { name: "feed.composer.publish" }));

    await waitFor(() => expect(FakeXMLHttpRequest.instances).toHaveLength(1));
    await acceptUpload(FakeXMLHttpRequest.instances[0], "capture-0");

    processingResponseValue = processingResponse();
    await settleProcessing(client, () => {
      expect(
        screen.getByRole("button", { name: "Done" }).hasAttribute("disabled"),
      ).toBe(false);
    });

    await waitFor(
      () => {
        expect(screen.getAllByText("1 capture published!")).toHaveLength(1);
      },
      { timeout: 3000 },
    );

    expect(screen.queryByText("1 published")).toBeNull();
    expect(screen.getByText("Captures published")).not.toBeNull();
    expect(notificationsShow).not.toHaveBeenCalled();

    const done = screen.getByRole("button", { name: "Done" });
    fireEvent.click(done);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("offers a native camera option that feeds captured photos into the queue", async () => {
    const { container } = renderModal("mobile");

    const takePhoto = await screen.findByRole("button", {
      name: "Take photo",
    });
    expect(
      screen.getByRole("button", { name: "Select photos from device" }),
    ).not.toBeNull();

    const inputs = Array.from(
      container.querySelectorAll('input[type="file"]'),
    ) as HTMLInputElement[];
    expect(inputs).toHaveLength(2);

    const [pickerInput, cameraInput] = inputs;
    expect(pickerInput.multiple).toBe(true);
    expect(cameraInput.multiple).toBe(false);
    expect(cameraInput.getAttribute("accept")).toBe("image/*");
    expect(cameraInput.getAttribute("capture")).toBe("environment");

    const cameraClick = vi.spyOn(cameraInput, "click");
    fireEvent.click(takePhoto);
    expect(cameraClick).toHaveBeenCalledTimes(1);

    addFilesToInput(cameraInput, createInputFiles(["camera.png"]));

    await waitFor(() =>
      expect(container.querySelectorAll("[data-status]")).toHaveLength(1),
    );
    expect(screen.getByRole("button", { name: "camera.png" })).not.toBeNull();
    expect(screen.getByRole("button", { name: "Take photo" })).not.toBeNull();
  });

  it("opens the publish step as a dismissible sheet with partial and fullscreen breakpoints", async () => {
    detectionByFilename = {
      "portal.png": { gameId: 1, gameName: "Portal 2" },
    };

    const { container } = renderModal("mobile");
    await addAndWaitForReady(container, ["portal.png"]);

    fireEvent.click(screen.getByRole("button", { name: "Next (1)" }));

    const sheetModal = [...modalPropsLog]
      .reverse()
      .find((props) => props.opened && props.breakpoints != null);

    expect(sheetModal).toBeDefined();
    expect(sheetModal?.breakpoints).toEqual([0, 0.75, 1]);
    expect(sheetModal?.initialBreakpoint).toBe(0.75);
    expect(sheetModal?.expandToScroll).toBe(false);

    // The picker stays mounted underneath, hidden from assistive tech.
    expect(screen.queryByRole("button", { name: "Next (1)" })).toBeNull();

    await act(async () => {
      sheetModal?.onClose?.();
    });

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Next (1)" })).not.toBeNull();
      expect(
        screen.queryByRole("button", { name: "feed.composer.publish" }),
      ).toBeNull();
    });
  });

  it("forces the mobile variant from useMobileCaptureUpload even on a desktop-width viewport", async () => {
    expect(window.matchMedia("(max-width: 48em)").matches).toBe(false);

    renderMobileUploadHook();

    fireEvent.click(screen.getByRole("button", { name: "Open upload" }));

    expect(
      await screen.findByRole("button", { name: "Take photo" }),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Select photos from device" }),
    ).not.toBeNull();
    expect(
      screen.queryByRole("button", {
        name: "captures.upload.dropzoneTitle",
      }),
    ).toBeNull();
  });
});
