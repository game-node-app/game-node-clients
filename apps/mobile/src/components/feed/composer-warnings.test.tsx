// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { MantineProvider } from "@mantine/core";
import { I18nProvider } from "@repo/locales";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CaptureResponseDto } from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { ModalComponentProps } from "../../../../../packages/ui/src/util/modal";
import { CaptureUsageWarningModal } from "../../../../../packages/ui/src/components/captures/warnings/CaptureUsageWarningModal";
import { setupDom } from "../mcp/testUtils";

function TestModal(props: ModalComponentProps) {
  if (!props.opened) return null;
  return <div role="dialog">{props.children}</div>;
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

const reviewUsages = [
  { reviewId: "review-1", gameId: 42, gameName: "Dishonored 2" },
];
const postUsages = [
  { postId: "post-1", gameId: 42, gameName: "Dishonored 2" },
];

function renderWarning(props: React.ComponentProps<typeof CaptureUsageWarningModal>) {
  return render(
    <I18nProvider language="pt-BR">
      <MantineProvider>
        <UIProvider
          presenters={{ Modal: TestModal }}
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
          <CaptureUsageWarningModal {...props} />
        </UIProvider>
      </MantineProvider>
    </I18nProvider>,
  );
}

function warningText(slot: string) {
  return document.querySelector(`[data-slot="${slot}"]`)?.textContent;
}

beforeEach(() => {
  setupDom();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CaptureUsageWarningModal post usages", () => {
  it("uses the post-only delete copy for single and bulk", () => {
    const capture = makeCapture("p1", { postUsages });
    const view = renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "delete",
      captures: [capture],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Apagar captura usada em um post?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "Ela também sai do seu post sobre Dishonored 2.",
    );
    expect(warningText("capture-usage-warning-confirm")).toBe("Apagar");
    view.unmount();

    renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "delete",
      bulk: true,
      captures: [capture, makeCapture("p2", { postUsages })],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Apagar capturas usadas em posts?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "Elas também saem dos seus posts.",
    );
    expect(
      document.querySelectorAll('[data-slot="capture-usage-warning-thumbnail"]'),
    ).toHaveLength(2);
  });

  it("uses post-only private and followers copy", () => {
    const capture = makeCapture("p1", { postUsages });
    const view = renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "private",
      captures: [capture],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Deixar esta captura privada?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "Ela sai do seu post sobre Dishonored 2 até voltar a ser pública.",
    );
    expect(warningText("capture-usage-warning-confirm")).toBe("Deixar privada");
    view.unmount();

    const bulkView = renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "private",
      bulk: true,
      captures: [
        capture,
        makeCapture("p2", { postUsages }),
      ],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Deixar estas capturas privadas?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "Elas saem dos seus posts até voltarem a ser públicas.",
    );
    bulkView.unmount();

    renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "followers",
      captures: [capture],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Deixar esta captura visível só para seguidores?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "Só seus seguidores ainda vão vê-la no seu post sobre Dishonored 2.",
    );
    expect(warningText("capture-usage-warning-confirm")).toBe(
      "Deixar para seguidores",
    );
    cleanup();

    renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "followers",
      bulk: true,
      captures: [capture, makeCapture("p2", { postUsages })],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Deixar estas capturas visíveis só para seguidores?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "Só seus seguidores ainda vão vê-las nos seus posts.",
    );
  });

  it("uses mixed copy when captures have review and post usages", () => {
    const mixed = makeCapture("mixed", {
      reviewUsages,
      postUsages,
    });
    const view = renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "delete",
      captures: [mixed],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Apagar capturas em uso?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "Capturas apagadas também saem das suas avaliações e posts.",
    );
    view.unmount();

    renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "private",
      bulk: true,
      captures: [mixed, makeCapture("post-only", { postUsages })],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Deixar estas capturas privadas?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "O mesmo vale nas suas avaliações e posts.",
    );

    fireEvent.click(
      document.querySelector(
        '[data-slot="capture-usage-warning-cancel"]',
      ) as HTMLElement,
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("keeps the mixed followers copy for captures used in reviews and posts", () => {
    const mixed = makeCapture("mixed-followers", {
      reviewUsages,
      postUsages,
    });
    renderWarning({
      opened: true,
      onClose: vi.fn(),
      onConfirm: vi.fn(),
      action: "followers",
      captures: [mixed],
    });
    expect(warningText("capture-usage-warning-title")).toBe(
      "Deixar esta captura visível só para seguidores?",
    );
    expect(warningText("capture-usage-warning-body")).toBe(
      "O mesmo vale nas suas avaliações e posts.",
    );
  });
});
