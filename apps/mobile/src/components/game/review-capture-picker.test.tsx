// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CapturesService,
  CaptureResponseDto,
  type CaptureProcessingStatusResponseDto,
  type PaginatedCapturesResponseDto,
  type UserCapturesSummaryResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReviewCapturePicker } from "../../../../../packages/ui/src/components/game/info/review/editor/captures/ReviewCapturePicker";

const authState = vi.hoisted(() => ({
  userId: "user-1" as string | undefined,
}));

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => authState.userId }),
);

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
    game: { gameId: 42, name: "Dishonored 2", count: 10 } as never,
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    caption: `Captura ${id}`,
    ...overrides,
  };
}

const DEFAULT_STATUS: CaptureProcessingStatusResponseDto = {
  processing: [],
  failed: [],
  processingCount: 0,
  failedCount: 0,
  maxProcessing: 30,
};

function summaryFor(count: number): UserCapturesSummaryResponseDto {
  return {
    totalCaptures: count,
    totalGames: 1,
    totalLikes: 0,
    showcaseCount: 0,
    palette: [],
    topMoments: [],
    gamesBreakdown: [{ gameId: 42, name: "Dishonored 2", count }],
  } as UserCapturesSummaryResponseDto;
}

function createClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, retryDelay: 0 } },
  });
}

function renderPicker(
  props: Partial<React.ComponentProps<typeof ReviewCapturePicker>> = {},
  client = createClient(),
) {
  const onCancel = props.onCancel ?? vi.fn();
  const onClose = props.onClose ?? vi.fn();
  const onConfirm = props.onConfirm ?? vi.fn();
  const onUploadFiles = props.onUploadFiles ?? vi.fn();
  const utils = render(
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <QueryClientProvider client={client}>
          <ReviewCapturePicker
            layout="web"
            gameId={42}
            gameName="Dishonored 2"
            knownCaptures={props.knownCaptures ?? []}
            otherReferencesCount={props.otherReferencesCount ?? 0}
            existingCaptureIds={props.existingCaptureIds ?? []}
            onCancel={onCancel}
            onClose={onClose}
            onConfirm={onConfirm}
            onUploadFiles={onUploadFiles}
            {...props}
          />
        </QueryClientProvider>
      </MantineProvider>
    </I18nProvider>,
  );

  return { ...utils, onCancel, onClose, onConfirm, onUploadFiles };
}

function tile(container: HTMLElement, id: string) {
  return container.querySelector<HTMLButtonElement>(
    `[data-slot="review-capture-picker-tile"][data-capture-id="${id}"]`,
  );
}

let captures: CaptureResponseDto[] = [];

beforeEach(() => {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  });
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as never;
  HTMLElement.prototype.scrollIntoView = vi.fn();
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    writable: true,
    value: vi.fn(() => "blob:preview"),
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
  captures = [
    makeCapture("c1", { caption: "Vista da cidade" }),
    makeCapture("c2", {
      caption: "Chefe final",
      visibility: CaptureResponseDto.visibility.PRIVATE,
    }),
    makeCapture("c3", {
      caption: "Torre",
      visibility: CaptureResponseDto.visibility.FOLLOWERS,
    }),
    makeCapture("c4", { caption: "Paisagem", isSpoiler: true }),
    makeCapture("c5", {
      caption: "Outro jogo",
      gameId: 99,
      game: { gameId: 99, name: "Outro", count: 1 } as never,
    }),
  ];
  const findSpy = vi.spyOn(
    CapturesService,
    "capturesControllerFindAllForUserV1",
  );
  findSpy.mockImplementation((async (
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
  ).mockResolvedValue(DEFAULT_STATUS as never);
  vi.spyOn(
    CapturesService,
    "capturesControllerGetUserSummaryV1",
  ).mockResolvedValue(summaryFor(10) as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ReviewCapturePicker", () => {
  it("shows filters, visibility badges, ordered selection, footer warning and cancel without mutations", async () => {
    const updateSpy = vi.spyOn(CapturesService, "capturesControllerUpdateV1");
    const view = renderPicker({ otherReferencesCount: 1 });
    const root = view.container.querySelector(
      '[data-slot="review-capture-picker"]',
    ) as HTMLElement;
    expect(root).not.toBeNull();
    expect(within(root).getByText("Adicionar capturas")).toBeInTheDocument();
    expect(
      within(root).getByText("Cabem mais 9 nesta avaliação"),
    ).toBeInTheDocument();

    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-filter-game"]',
      )?.textContent,
    ).toContain("Dishonored 2 · 10");
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-filter-all"]',
      )?.textContent,
    ).toContain("Todos os jogos");

    const c1 = tile(view.container, "c1")!;
    const c2 = tile(view.container, "c2")!;
    const c3 = tile(view.container, "c3")!;
    const c4 = tile(view.container, "c4")!;
    expect(within(c2).getByText("Privada")).toBeInTheDocument();
    expect(within(c3).getByText("Seguidores")).toBeInTheDocument();
    expect(within(c4).getByText("Spoiler")).toBeInTheDocument();
    expect(within(c1).queryByText("Privada")).toBeNull();

    fireEvent.click(c1);
    fireEvent.click(c2);
    expect(tile(view.container, "c1")).toHaveAttribute("data-order", "1");
    expect(tile(view.container, "c2")).toHaveAttribute("data-order", "2");
    expect(within(c1).getByText("1")).toBeInTheDocument();
    expect(within(c2).getByText("2")).toBeInTheDocument();
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-warning"]',
      )?.textContent,
    ).toContain(
      "1 das selecionadas é privada. Ela fica pública quando você publicar a avaliação.",
    );
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toContain("Adicionar 2 capturas");

    // Deselecting the first capture renumbers the remaining selection.
    fireEvent.click(tile(view.container, "c1")!);
    expect(tile(view.container, "c2")).toHaveAttribute("data-order", "1");
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toContain("Adicionar 1 captura");

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-cancel"]',
      ) as HTMLButtonElement,
    );
    expect(view.onCancel).toHaveBeenCalledTimes(1);
    expect(view.onConfirm).not.toHaveBeenCalled();
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("filters by all games and searches by caption", async () => {
    const findSpy = vi.spyOn(
      CapturesService,
      "capturesControllerFindAllForUserV1",
    );
    const view = renderPicker();
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    expect(tile(view.container, "c5")).toBeNull();

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-filter-all"]',
      ) as HTMLButtonElement,
    );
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
        '[data-slot="review-capture-picker-search"]',
      ) as HTMLInputElement,
      { target: { value: "paisagem" } },
    );
    await waitFor(() => {
      expect(tile(view.container, "c4")).not.toBeNull();
      expect(tile(view.container, "c1")).toBeNull();
    });
  });

  it("shows the limit copy and disables unselected tiles and uploading at 10", async () => {
    const view = renderPicker({ otherReferencesCount: 9 });
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    expect(
      screen.getByText("Cabem mais 1 nesta avaliação"),
    ).toBeInTheDocument();

    fireEvent.click(tile(view.container, "c1")!);
    expect(
      screen.getByText("Limite de 10 capturas atingido"),
    ).toBeInTheDocument();
    expect(tile(view.container, "c2")).toBeDisabled();
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-upload"]',
      ),
    ).toBeDisabled();
    fireEvent.click(tile(view.container, "c2")!);
    expect(tile(view.container, "c2")).toHaveAttribute(
      "data-selected",
      "false",
    );

    // Selected tiles stay toggleable so the user can free a slot.
    fireEvent.click(tile(view.container, "c1")!);
    expect(tile(view.container, "c1")).toHaveAttribute(
      "data-selected",
      "false",
    );
    expect(
      screen.getByText("Cabem mais 1 nesta avaliação"),
    ).toBeInTheDocument();
    expect(tile(view.container, "c2")).not.toBeDisabled();
  });

  it("shows the current-game empty state, switches to all games and opens the upload input", async () => {
    captures = [
      makeCapture("c5", {
        gameId: 99,
        game: { gameId: 99, name: "Outro", count: 1 } as never,
      }),
    ];
    vi.spyOn(
      CapturesService,
      "capturesControllerGetUserSummaryV1",
    ).mockResolvedValue(summaryFor(0) as never);
    const clickSpy = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => {});
    const view = renderPicker();

    await waitFor(() =>
      expect(
        screen.getByText("Nenhuma captura de Dishonored 2"),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText("Enviar captura")).toBeInTheDocument();
    const seeAll = screen.getByText("Ver todos os jogos");
    fireEvent.click(seeAll);
    await waitFor(() => expect(tile(view.container, "c5")).not.toBeNull());

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-filter-game"]',
      ) as HTMLButtonElement,
    );
    await waitFor(() =>
      expect(screen.getByText("Enviar captura")).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByText("Enviar captura"));
    expect(clickSpy).toHaveBeenCalled();

    const input = view.container.querySelector(
      '[data-slot="review-capture-picker-file-input"]',
    ) as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.accept).toContain("image/png");
    expect(input.accept).toContain("image/jpeg");
    expect(input.accept).toContain("image/webp");
    expect(input.accept).toContain("image/avif");
    const file = new File(["bytes"], "shot.png", { type: "image/png" });
    fireEvent.change(input, { target: { files: [file] } });
    expect(view.onUploadFiles).toHaveBeenCalledWith([file]);
  });

  it("preselects replace-mode ids, respects the total limit and blocks duplicates", async () => {
    const view = renderPicker({
      mode: "replace",
      currentBlockIds: ["c1", "c2"],
      existingCaptureIds: ["c3"],
      otherReferencesCount: 8,
      knownCaptures: captures.filter((capture) => capture.gameId === 42),
    });
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());

    expect(tile(view.container, "c1")).toHaveAttribute("data-selected", "true");
    expect(tile(view.container, "c1")).toHaveAttribute("data-order", "1");
    expect(tile(view.container, "c2")).toHaveAttribute("data-order", "2");
    expect(tile(view.container, "c3")).toBeDisabled();
    expect(
      screen.getByText("Limite de 10 capturas atingido"),
    ).toBeInTheDocument();

    fireEvent.click(tile(view.container, "c1")!);
    expect(
      screen.getByText("Cabem mais 1 nesta avaliação"),
    ).toBeInTheDocument();
    expect(tile(view.container, "c4")).not.toBeDisabled();
    fireEvent.click(tile(view.container, "c4")!);
    expect(tile(view.container, "c2")).toHaveAttribute("data-order", "1");
    expect(tile(view.container, "c4")).toHaveAttribute("data-order", "2");
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toContain("Adicionar 2 capturas");

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      ) as HTMLButtonElement,
    );
    expect(view.onConfirm).toHaveBeenCalledWith(
      ["c2", "c4"],
      expect.arrayContaining([
        expect.objectContaining({ id: "c2" }),
        expect.objectContaining({ id: "c4" }),
      ]),
    );
  });

  it("uses the mobile sheet subtitle and search toggle", async () => {
    const view = renderPicker({ layout: "mobile" });
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    expect(
      screen.getByText("Cabem até 10 nesta avaliação"),
    ).toBeInTheDocument();
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-search"]',
      ),
    ).toBeNull();
    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-search-toggle"]',
      ) as HTMLButtonElement,
    );
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-search"]',
      ),
    ).not.toBeNull();
    expect(
      view.container.querySelector('[data-slot="review-capture-picker-grid"]'),
    ).toHaveAttribute("data-layout", "mobile");
  });

  it("labels the zero-selection confirm as 0 captures and keeps it disabled", async () => {
    const view = renderPicker();
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    const confirm = view.container.querySelector(
      '[data-slot="review-capture-picker-confirm"]',
    ) as HTMLButtonElement;
    expect(confirm.textContent).toBe("Adicionar 0 capturas");
    expect(confirm).toBeDisabled();
  });

  it("preserves selections across search and filter changes and confirms them in order", async () => {
    const view = renderPicker();
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    fireEvent.click(tile(view.container, "c1")!);
    fireEvent.click(tile(view.container, "c2")!);
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toBe("Adicionar 2 capturas");

    fireEvent.change(
      view.container.querySelector(
        '[data-slot="review-capture-picker-search"]',
      ) as HTMLInputElement,
      { target: { value: "paisagem" } },
    );
    await waitFor(() => {
      expect(tile(view.container, "c4")).not.toBeNull();
      expect(tile(view.container, "c1")).toBeNull();
      expect(tile(view.container, "c2")).toBeNull();
    });

    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      )?.textContent,
    ).toBe("Adicionar 2 capturas");
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-warning"]',
      )?.textContent,
    ).toContain(
      "1 das selecionadas é privada. Ela fica pública quando você publicar a avaliação.",
    );
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-subtitle"]',
      )?.textContent,
    ).toBe("Cabem mais 8 nesta avaliação");

    fireEvent.click(
      view.container.querySelector(
        '[data-slot="review-capture-picker-confirm"]',
      ) as HTMLButtonElement,
    );
    expect(view.onConfirm).toHaveBeenCalledWith(
      ["c1", "c2"],
      expect.arrayContaining([
        expect.objectContaining({ id: "c1" }),
        expect.objectContaining({ id: "c2" }),
      ]),
    );
  });

  it("keeps replace-mode captures selected when search hides them", async () => {
    const view = renderPicker({
      mode: "replace",
      currentBlockIds: ["c1"],
      knownCaptures: [],
    });
    await waitFor(() =>
      expect(tile(view.container, "c1")).toHaveAttribute(
        "data-selected",
        "true",
      ),
    );
    fireEvent.change(
      view.container.querySelector(
        '[data-slot="review-capture-picker-search"]',
      ) as HTMLInputElement,
      { target: { value: "paisagem" } },
    );
    await waitFor(() => {
      expect(tile(view.container, "c4")).not.toBeNull();
      expect(tile(view.container, "c1")).toBeNull();
    });
    const confirm = view.container.querySelector(
      '[data-slot="review-capture-picker-confirm"]',
    ) as HTMLButtonElement;
    expect(confirm.textContent).toBe("Adicionar 1 captura");
    expect(confirm).not.toBeDisabled();
    fireEvent.click(confirm);
    expect(view.onConfirm).toHaveBeenCalledWith(
      ["c1"],
      [expect.objectContaining({ id: "c1" })],
    );
  });

  it("prevents Enter in the search field from submitting and closes on Escape", async () => {
    const view = renderPicker();
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    const search = view.container.querySelector(
      '[data-slot="review-capture-picker-search"]',
    ) as HTMLInputElement;
    expect(fireEvent.keyDown(search, { key: "Enter", code: "Enter" })).toBe(
      false,
    );

    const picker = view.container.querySelector(
      '[data-slot="review-capture-picker"]',
    ) as HTMLElement;
    expect(picker).toHaveAttribute("role", "dialog");
    expect(picker).toHaveAttribute("aria-modal", "true");
    expect(
      view.container.querySelector('[data-slot="review-capture-picker-scrim"]'),
    ).toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(view.onCancel).toHaveBeenCalledTimes(1);
  });

  it("renders mobile sheet content directly for the modal presenter", async () => {
    const view = renderPicker({ layout: "mobile" });
    await waitFor(() => expect(tile(view.container, "c1")).not.toBeNull());
    const picker = view.container.querySelector(
      '[data-slot="review-capture-picker"]',
    ) as HTMLElement;
    expect(picker).toHaveAttribute("data-layout", "mobile");
    expect(picker).toHaveAttribute("role", "dialog");
    expect(
      view.container.querySelector('[data-slot="review-capture-picker-layer"]'),
    ).toBeNull();
    expect(
      view.container.querySelector('[data-slot="review-capture-picker-scrim"]'),
    ).toBeNull();
    expect(
      view.container.querySelector(
        '[data-slot="review-capture-picker-handle"]',
      ),
    ).toBeNull();
  });

  it("shows processing tiles as disabled and non-selectable", async () => {
    vi.spyOn(
      CapturesService,
      "capturesControllerGetProcessingStatusV1",
    ).mockResolvedValue({
      ...DEFAULT_STATUS,
      processing: [
        {
          id: "proc-1",
          gameId: 42,
          processingStatus: "processing",
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      processingCount: 1,
    } as never);
    const view = renderPicker();
    await waitFor(() =>
      expect(
        view.container.querySelector(
          '[data-slot="review-capture-picker-processing-tile"]',
        ),
      ).not.toBeNull(),
    );
    const processing = view.container.querySelector(
      '[data-slot="review-capture-picker-processing-tile"]',
    ) as HTMLButtonElement;
    expect(processing).toBeDisabled();
    fireEvent.click(processing);
    expect(view.onConfirm).not.toHaveBeenCalled();
  });
});
