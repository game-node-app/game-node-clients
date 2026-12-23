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
  ReportService,
  TranslationsService,
  type CaptureCommentResponseDto,
  type CaptureResponseDto,
  type PaginatedCaptureCommentsResponseDto,
} from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptureViewerModal } from "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerModal";
import { UIProvider } from "../../../../../packages/ui/src/context/UIProvider";
import type { LinkComponentProps } from "../../../../../packages/ui/src/util/link";

const { useSession } = vi.hoisted(() => ({
  useSession: vi.fn<
    () => {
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
    "captures.common.cancel": "Cancelar",
    "captures.common.close": "Fechar",
    "captures.common.delete": "Excluir",
    "captures.common.unknownGame": "Nenhum jogo vinculado",
    "captures.viewer.commentPlaceholder": "Escreva um comentário",
    "comment.placeholders.reply": "Poste sua resposta",
    "comment.actions.reply": "Responder",
    "captures.viewer.commentsTitle": "{{count}} comentários",
    "captures.viewer.galleryOf": "Capturas de {{username}}",
    "captures.viewer.noComments": "Nenhum comentário ainda",
    "captures.viewer.position": "{{current}} de {{total}}",
    "captures.viewer.publishedAgo": "publicada {{ago}}",
    "captures.viewer.report": "Denunciar",
    "captures.viewer.reportSubmitted": "Denúncia enviada. Obrigado!",
    "captures.visibility.publicAdjective": "Pública",
    "reports.buttons.submit": "Enviar denúncia",
    "reports.categories.nudity.description": "Conteúdo sexual",
    "reports.categories.nudity.label": "Nudez",
    "reports.categories.other.description": "Qualquer coisa fora das outras",
    "reports.categories.other.label": "Outro",
    "reports.categories.personal.description": "Ataques pessoais",
    "reports.categories.personal.label": "Pessoal",
    "reports.categories.sensitive.description": "Conteúdo violento ou chocante",
    "reports.categories.sensitive.label": "Sensível",
    "reports.categories.spam.description": "Qualquer tipo de spam",
    "reports.categories.spam.label": "Spam",
    "reports.categories.spoiler.description": "Revela partes da história",
    "reports.categories.spoiler.label": "Spoiler",
    "reports.descriptions.privacy": "O usuário denunciado nunca saberá.",
    "reports.descriptions.reason": "Detalhes opcionais.",
    "reports.labels.category": "Categoria",
    "reports.labels.reason": "Motivo",
    "reports.title": "Denunciar conteúdo",
  };

  const translate = (key: string, values?: Record<string, unknown>): string => {
    const count = values?.count;
    const pluralKey =
      typeof count === "number"
        ? `${key}_${count === 1 ? "one" : "other"}`
        : null;
    const template =
      (pluralKey ? messages[pluralKey] : undefined) ?? messages[key] ?? key;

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

const IMAGE_URL = "https://cdn.test/captures/one.png";

function makeCapture(
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: "capture-1",
    profileUserId: "owner-1",
    storageKey: "captures/one.png",
    imageUrl: IMAGE_URL,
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
    commentsCount: 1,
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

function makeComment(
  overrides: Partial<CaptureCommentResponseDto> = {},
): CaptureCommentResponseDto {
  return {
    id: "comment-1",
    captureId: "capture-1",
    profileUserId: "u2",
    content: "Comentário de outra pessoa",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    author: {
      userId: "u2",
      username: "bob",
      avatarUrl: null,
      isSupporter: false,
    },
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
              pathname: "/captures",
              asPath: "/captures",
              back: () => {},
              push: async () => {},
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

function signIn(userId: string) {
  useSession.mockReturnValue({
    data: { user: { id: userId } },
    isPending: false,
  });
}

function mockViewerServices() {
  const capture = makeCapture();
  vi.spyOn(
    CapturesService,
    "capturesControllerFindOneByIdV1",
  ).mockResolvedValue(capture);
  vi.spyOn(
    CapturesService,
    "capturesControllerListCommentsV1",
  ).mockResolvedValue({
    data: [makeComment()],
    total: 1,
    hasNextPage: false,
  } as PaginatedCaptureCommentsResponseDto);
  vi.spyOn(
    TranslationsService,
    "translationControllerGetPreferencesV1",
  ).mockResolvedValue({ autoTranslate: true, keepOriginal: [] });
  vi.spyOn(
    TranslationsService,
    "translationControllerFindTranslationsV1",
  ).mockResolvedValue([]);

  return capture;
}

function renderViewer(onClose = vi.fn()) {
  const capture = mockViewerServices();

  renderWithProviders(
    <CaptureViewerModal opened onClose={onClose} captures={[capture]} />,
  );

  return onClose;
}

/**
 * The viewer also offers a report button for the capture itself with the same
 * label, so the per-comment action is picked by its slot.
 */
function findCommentReportButtons() {
  return screen
    .queryAllByRole("button", { name: "Denunciar" })
    .filter((button) => button.dataset.slot === "capture-comment-report");
}

beforeEach(() => {
  useSession.mockReturnValue({ data: null, isPending: false });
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

describe("capture comment report", () => {
  it("reports someone else's comment through the capture_comment source", async () => {
    signIn("viewer-1");
    const reportSpy = vi
      .spyOn(ReportService, "reportControllerCreateV1")
      .mockResolvedValue({} as never);

    renderViewer();

    await waitFor(() => expect(findCommentReportButtons()).toHaveLength(1));

    fireEvent.click(findCommentReportButtons()[0]!);

    expect(await screen.findByText("Denunciar conteúdo")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Enviar denúncia" }));

    await waitFor(() =>
      expect(reportSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          sourceId: "comment-1",
          sourceType: "capture_comment",
          category: "spam",
        }),
      ),
    );
  });

  it("does not offer the report action on the viewer's own comment", async () => {
    signIn("u2");

    renderViewer();

    expect(
      (await screen.findAllByText("Comentário de outra pessoa")).length,
    ).toBeGreaterThan(0);
    expect(findCommentReportButtons()).toHaveLength(0);
    expect(
      screen.getAllByRole("button", { name: "Excluir" }).length,
    ).toBeGreaterThan(0);
  });

  it("does not offer the report action without a session", async () => {
    renderViewer();

    expect(
      (await screen.findAllByText("Comentário de outra pessoa")).length,
    ).toBeGreaterThan(0);
    expect(findCommentReportButtons()).toHaveLength(0);
  });

  it("keeps the viewer open when Escape closes the report modal", async () => {
    signIn("viewer-1");
    const onClose = renderViewer();

    await waitFor(() => expect(findCommentReportButtons()).toHaveLength(1));
    fireEvent.click(findCommentReportButtons()[0]!);

    expect(await screen.findByText("Denunciar conteúdo")).toBeTruthy();

    // Escape is pressed while focus is inside the report modal, so the event
    // bubbles to the viewer's window listener too.
    fireEvent.keyDown(screen.getByRole("button", { name: "Enviar denúncia" }), {
      key: "Escape",
    });

    expect(onClose).not.toHaveBeenCalled();
  });
});

/**
 * Mantine's Modal closes on Escape from a capture-phase window listener. On a
 * real event the state update re-registers the viewer's listener before the
 * same event bubbles to it, so the state guard alone is not enough.
 */
describe("capture viewer keyboard", () => {
  it("ignores Escape aimed at a dialog outside the viewer", async () => {
    signIn("viewer-1");
    const onClose = renderViewer();

    await waitFor(() => expect(findCommentReportButtons()).toHaveLength(1));

    // Equivalent to the re-registered listener receiving the same event: every
    // viewer modal state is closed and the event target sits in another dialog.
    const nestedDialog = document.createElement("div");
    const nestedButton = document.createElement("button");

    nestedDialog.setAttribute("role", "dialog");
    nestedButton.textContent = "Modal action";
    nestedDialog.appendChild(nestedButton);
    document.body.appendChild(nestedDialog);

    fireEvent.keyDown(nestedButton, { key: "Escape" });

    expect(onClose).not.toHaveBeenCalled();

    nestedDialog.remove();
  });

  it("closes the viewer when Escape is aimed at the viewer itself", async () => {
    signIn("viewer-1");
    const onClose = renderViewer();

    await waitFor(() => expect(findCommentReportButtons()).toHaveLength(1));

    const viewer = document.querySelector("[data-gn-media-viewer]");

    expect(viewer).not.toBeNull();
    fireEvent.keyDown(viewer!, { key: "Escape" });

    expect(onClose).toHaveBeenCalled();
  });
});
