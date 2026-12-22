// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  CapturesService,
  type CaptureProcessingStatusResponseDto,
  CaptureResponseDto,
  type PaginatedCapturesResponseDto,
  type UserCapturesSummaryResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import { PostCapturePicker } from "../../../../../packages/ui/src/components/feed/composer/PostCapturePicker";
import { MantineModalWrapper } from "../../../../../packages/ui/src/components/general/MantineModalWrapper";
import { setupDom } from "../mcp/testUtils";

const authState = vi.hoisted(() => ({ userId: "user-1" as string | undefined }));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => authState.userId }),
);

function TestModal(props: ModalComponentProps) {
  if (!props.opened) return null;
  return (
    <div data-slot="test-modal" role="dialog" aria-label={props.dialogLabel}>
      {props.children}
    </div>
  );
}

function makeCapture(
  id: string,
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id,
    profileUserId: "user-1",
    gameId: 42,
    storageKey: `captures/${id}.webp`,
    imageUrl: `https://cdn.example.com/${id}.webp`,
    originalFormat: "png",
    mimeType: "image/webp",
    sizeBytes: 1000,
    width: 1920,
    height: 1080,
    moments: [],
    palette: [],
    isSpoiler: false,
    communitySpoilerFlags: 0,
    visibility: CaptureResponseDto.visibility.PUBLIC,
    source: CaptureResponseDto.source.UPLOAD,
    likesCount: 0,
    commentsCount: 0,
    savesCount: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    game: { id: 42, name: "Dishonored 2", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    caption: `Captura ${id}`,
    ...overrides,
  };
}

let captures: CaptureResponseDto[] = [];
let processing: CaptureProcessingStatusResponseDto["processing"] = [];

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  });
}

function renderPicker(
  props: Partial<React.ComponentProps<typeof PostCapturePicker>> = {},
  Modal: React.ComponentType<ModalComponentProps> = TestModal,
) {
  const onConfirm = props.onConfirm ?? vi.fn();
  const onUploadFiles = props.onUploadFiles ?? vi.fn();
  const onCancel = props.onCancel ?? vi.fn();
  const onClose = props.onClose ?? vi.fn();
  const utils = render(
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <QueryClientProvider client={createClient()}>
          <UIProvider
            presenters={{ Modal }}
            hooks={{
              useRouter: () => ({
                pathname: "/explore",
                asPath: "/explore",
                back: vi.fn(),
                push: vi.fn(async () => {}),
                query: new URLSearchParams(),
              }),
            }}
          >
            <PostCapturePicker
              opened
              layout="web"
              gameId={42}
              gameName="Dishonored 2"
              initialCaptureIds={props.initialCaptureIds ?? []}
              knownCaptures={props.knownCaptures ?? []}
              uploadDisabled={props.uploadDisabled}
              onCancel={onCancel}
              onClose={onClose}
              onConfirm={onConfirm}
              onUploadFiles={onUploadFiles}
              {...props}
            />
          </UIProvider>
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );

  return { ...utils, onConfirm, onUploadFiles, onCancel, onClose };
}

function tile(container: HTMLElement, id: string) {
  return container.querySelector<HTMLButtonElement>(
    `[data-slot="post-capture-picker-tile"][data-capture-id="${id}"]`,
  );
}

beforeEach(() => {
  setupDom();
  processing = [];
  captures = [
    makeCapture("c1", { caption: "Vista da cidade" }),
    makeCapture("c2", {
      caption: "Chefe final",
      visibility: CaptureResponseDto.visibility.PRIVATE,
    }),
    makeCapture("c3", {
      caption: "Torre",
      visibility: CaptureResponseDto.visibility.FOLLOWERS,
      isSpoiler: true,
    }),
    makeCapture("c4", { caption: "Paisagem" }),
    makeCapture("c5", {
      caption: "Outro jogo",
      gameId: 99,
      game: { id: 99, name: "Outro", coverUrl: null },
    }),
  ];
  vi.spyOn(
    CapturesService,
    "capturesControllerFindAllForUserV1",
  ).mockImplementation((async (
    _userId: string,
    gameId?: number,
    _moment?: unknown,
    _albumId?: unknown,
    search?: string,
  ) => {
    const data = captures.filter((capture) => {
      if (gameId != null && capture.gameId !== gameId) return false;
      if (
        search &&
        !(capture.caption ?? "").toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
    return {
      data,
      nextCursor: null,
      hasNextPage: false,
    } satisfies PaginatedCapturesResponseDto;
  }) as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetProcessingStatusV1",
  ).mockImplementation((async () => ({
    processing,
    failed: [],
    processingCount: processing.length,
    failedCount: 0,
    maxProcessing: 30,
  })) as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetUserSummaryV1",
  ).mockResolvedValue({
    totalCaptures: 10,
    totalGames: 2,
    totalLikes: 0,
    showcaseCount: 0,
    palette: [],
    topMoments: [],
    gamesBreakdown: [{ gameId: 42, name: "Dishonored 2", count: 10 }],
  } satisfies UserCapturesSummaryResponseDto as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("PostCapturePicker", () => {
  it("shows title, chips, order badges, selection count and confirms in order", async () => {
    const view = renderPicker();
    expect(screen.getByText("Adicionar capturas")).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Dishonored 2 · 10" }),
      ).toBeTruthy(),
    );
    expect(
      screen.getByRole("button", { name: "Todos os jogos" }),
    ).toBeTruthy();
    expect(screen.getByText("Enviar nova")).toBeTruthy();
    expect(screen.getByText("ou arraste para cá")).toBeTruthy();

    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    expect(tile(view.container, "c5")).toBeNull();
    expect(screen.getByText("Privada")).toBeTruthy();
    expect(screen.getByText("Seguidores")).toBeTruthy();
    expect(screen.getByText("Spoiler")).toBeTruthy();

    fireEvent.click(tile(view.container, "c1")!);
    fireEvent.click(tile(view.container, "c2")!);
    expect(tile(view.container, "c1")).toHaveAttribute("data-order", "1");
    expect(tile(view.container, "c2")).toHaveAttribute("data-order", "2");
    expect(screen.getByText("2 de 10 selecionadas")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Adicionar" }),
    ).not.toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(view.onConfirm).toHaveBeenCalledWith(
      ["c1", "c2"],
      expect.arrayContaining([
        expect.objectContaining({ id: "c1" }),
        expect.objectContaining({ id: "c2" }),
      ]),
    );
  });

  it("does not mark a capture uploaded for the post as private", async () => {
    captures = [
      makeCapture("c1", {
        visibility: CaptureResponseDto.visibility.PRIVATE,
        isAwaitingPost: true,
      }),
    ];
    const view = renderPicker();

    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    expect(screen.queryByText("Privada")).toBeNull();
  });

  it("selects what was just uploaded and keeps the earlier choices", async () => {
    const known = makeCapture("c1");
    captures = [makeCapture("new"), known];
    const view = renderPicker({
      initialCaptureIds: ["c1"],
      knownCaptures: [known],
      uploadedCaptureIds: ["new"],
    });

    await waitFor(() =>
      expect(tile(view.container, "new")?.dataset.selected).toBe("true"),
    );
    expect(tile(view.container, "c1")?.dataset.selected).toBe("true");

    // The user can still take it out.
    fireEvent.click(tile(view.container, "new") as HTMLElement);
    expect(tile(view.container, "new")?.dataset.selected).toBe("false");
  });

  it("waits for an upload to be processed, then shows it selected", async () => {
    processing = [
      {
        id: "new",
        gameId: 42,
        processingStatus: "processing" as never,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    const view = renderPicker({ uploadedCaptureIds: ["new"] });
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="post-capture-picker-processing-tile"]',
        ),
      ).not.toBeNull(),
    );
    expect(tile(view.container, "new")).toBeNull();

    processing = [];
    captures = [makeCapture("new"), ...captures];
    await waitFor(
      () => expect(tile(view.container, "new")?.dataset.selected).toBe("true"),
      { timeout: 5000 },
    );
  });

  it("filters all games and searches captions", async () => {
    const findSpy = vi.spyOn(
      CapturesService,
      "capturesControllerFindAllForUserV1",
    );
    const view = renderPicker();
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Todos os jogos" }));
    await waitFor(() => expect(tile(view.container, "c5")).not.toBeNull());
    expect(findSpy).toHaveBeenCalledWith(
      "user-1",
      undefined,
      undefined,
      undefined,
      undefined,
      "newest",
      undefined,
      undefined,
      expect.any(Number),
      undefined,
    );

    fireEvent.change(
      view.container.querySelector(
        '[data-slot="post-capture-picker-search"]',
      ) as HTMLInputElement,
      { target: { value: "paisagem" } },
    );
    await waitFor(() => {
      expect(tile(view.container, "c4")).not.toBeNull();
      expect(tile(view.container, "c1")).toBeNull();
    });
  });

  it("shows the game and all-games empty states and triggers upload and drop", async () => {
    captures = [
      makeCapture("c5", {
        gameId: 99,
        game: { id: 99, name: "Outro", coverUrl: null },
      }),
    ];
    vi.spyOn(
      CapturesService,
      "capturesControllerGetUserSummaryV1",
    ).mockResolvedValue({
      totalCaptures: 0,
      totalGames: 1,
      totalLikes: 0,
      showcaseCount: 0,
      palette: [],
      topMoments: [],
      gamesBreakdown: [{ gameId: 42, name: "Dishonored 2", count: 0 }],
    } satisfies UserCapturesSummaryResponseDto as never);
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => {});
    const view = renderPicker();

    await waitFor(() =>
      expect(screen.getByText("Nenhuma captura de Dishonored 2")).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Enviar captura" }));
    expect(clickSpy).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Ver todos os jogos" }));
    await waitFor(() => expect(tile(view.container, "c5")).not.toBeNull());

    const input = view.container.querySelector(
      '[data-slot="post-capture-picker-file-input"]',
    ) as HTMLInputElement;
    const file = new File(["bytes"], "shot.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(view.onUploadFiles).toHaveBeenCalledWith([file]);

    const uploadTile = view.container.querySelector(
      '[data-slot="post-capture-picker-upload"]',
    ) as HTMLElement;
    const dropped = new File(["bytes"], "drop.png", { type: "image/png" });
    fireEvent.drop(uploadTile, {
      dataTransfer: { files: [dropped], types: ["Files"] },
    });
    expect(view.onUploadFiles).toHaveBeenCalledWith([dropped]);
  });

  it("ignores Escape in the real web modal only while the upload modal is on top", async () => {
    const active = renderPicker({}, MantineModalWrapper);
    await screen.findAllByText("Adicionar capturas");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(active.onClose).toHaveBeenCalled();
    cleanup();

    const suspended = renderPicker({ suspended: true }, MantineModalWrapper);
    await screen.findAllByText("Adicionar capturas");
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(suspended.onClose).not.toHaveBeenCalled();
    expect(suspended.onCancel).not.toHaveBeenCalled();
  });

  it("shows a loading state while the captures load", async () => {
    let finish: (value: PaginatedCapturesResponseDto) => void = () => {};
    vi.mocked(
      CapturesService.capturesControllerFindAllForUserV1,
    ).mockImplementation(
      (() =>
        new Promise((resolve) => {
          finish = resolve;
        })) as never,
    );
    const { container } = renderPicker();

    expect(
      await screen.findByRole("status", { name: "Carregando suas capturas" }),
    ).toBeInTheDocument();

    finish({ data: [captures[0]!], nextCursor: null, hasNextPage: false } as never);
    await waitFor(() => expect(tile(container, "c1")).not.toBeNull());
    expect(
      screen.queryByRole("status", { name: "Carregando suas capturas" }),
    ).toBeNull();
  });

  it("shows an error with retry, not the empty state, when the captures fail to load", async () => {
    vi.mocked(
      CapturesService.capturesControllerFindAllForUserV1,
    ).mockRejectedValueOnce(new Error("offline"));
    const { container } = renderPicker();

    expect(
      await screen.findByText("Não foi possível carregar suas capturas"),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-slot="post-capture-picker-empty"]'),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(tile(container, "c1")).not.toBeNull());
    expect(
      screen.queryByText("Não foi possível carregar suas capturas"),
    ).toBeNull();
  });

  it("says so when the next page of captures fails, and keeps the loaded ones", async () => {
    const list = vi.mocked(CapturesService.capturesControllerFindAllForUserV1);
    list.mockResolvedValueOnce({
      data: [captures[0]!],
      nextCursor: "next",
      hasNextPage: true,
    } as never);
    list.mockRejectedValueOnce(new Error("offline"));
    const { container } = renderPicker();
    await waitFor(() => expect(tile(container, "c1")).not.toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar suas capturas",
    );
    expect(tile(container, "c1")).not.toBeNull();
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();

    list.mockResolvedValueOnce({
      data: [captures[1]!],
      nextCursor: null,
      hasNextPage: false,
    } as never);
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(tile(container, "c2")).not.toBeNull());
    expect(tile(container, "c1")).not.toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders processing tiles disabled with hint and not selectable", async () => {
    processing = [
      {
        id: "processing-1",
        originalFilename: "proc.png",
        gameId: 42,
        processingStatus: "processing" as never,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    const view = renderPicker();
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="post-capture-picker-processing-tile"]',
        ),
      ).not.toBeNull(),
    );
    const processingTile = view.container.querySelector(
      '[data-slot="post-capture-picker-processing-tile"]',
    ) as HTMLButtonElement;
    expect(processingTile).toBeDisabled();
    expect(processingTile.textContent).toContain("Processando…");
    fireEvent.click(processingTile);
    expect(screen.getByText("0 de 10 selecionadas")).toBeTruthy();
  });

  it("preselects existing captures and blocks unselected tiles at the limit of 10", async () => {
    captures = Array.from({ length: 12 }, (_, index) =>
      makeCapture(`limit-${index + 1}`),
    );
    const initialCaptureIds = captures.slice(0, 10).map((c) => c.id);
    const view = renderPicker({
      initialCaptureIds,
      knownCaptures: captures.slice(0, 10),
    });
    await waitFor(() => expect(tile(view.container, "limit-1")).not.toBeNull());

    expect(tile(view.container, "limit-1")).toHaveAttribute(
      "data-order",
      "1",
    );
    expect(tile(view.container, "limit-10")).toHaveAttribute(
      "data-order",
      "10",
    );
    expect(screen.getByText("10 de 10 selecionadas")).toBeTruthy();
    expect(tile(view.container, "limit-11")).toBeDisabled();
    expect(
      view.container.querySelector('[data-slot="post-capture-picker-upload"]'),
    ).toBeDisabled();

    fireEvent.click(tile(view.container, "limit-11")!);
    expect(tile(view.container, "limit-11")).toHaveAttribute(
      "data-selected",
      "false",
    );

    fireEvent.click(tile(view.container, "limit-1")!);
    expect(screen.getByText("9 de 10 selecionadas")).toBeTruthy();
    expect(tile(view.container, "limit-11")).not.toBeDisabled();
  });

  it("calls onCancel on Escape and hides the game chip when the post has no game", async () => {
    const view = renderPicker({ gameId: null, gameName: "" });
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    expect(
      screen.queryByRole("button", { name: /Dishonored 2/ }),
    ).toBeNull();
    expect(view.container.querySelector('[data-slot="post-capture-picker"]')).toHaveAttribute(
      "role",
      "dialog",
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(view.onCancel).toHaveBeenCalledTimes(1);
  });
});
