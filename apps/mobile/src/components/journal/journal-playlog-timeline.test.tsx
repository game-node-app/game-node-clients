// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { JournalPlaylogGroupDto } from "@repo/wrapper/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JournalPlaylogTimeline } from "../../../../../packages/ui/src/components/journal/playlog/JournalPlaylogTimeline";

vi.mock("@repo/locales", () => {
  const messages: Record<string, string> = {
    "captures.common.unknownGame": "Nenhum jogo vinculado",
    "captures.viewer.position": "{{current}} de {{total}}",
    "captures.common.close": "Fechar",
    "library.entryPage.journal.captureSubtitle": "Captura de {{game}}",
    "library.entryPage.journal.captureMore": "mais {{count}} capturas",
  };

  return {
    useTranslation: () => ({
      t: (key: string, values?: Record<string, unknown>) =>
        (messages[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, name: string) =>
          String(values?.[name] ?? ""),
        ),
    }),
  };
});

function makeCapture(
  index: number,
  overrides: Partial<CaptureResponseDto> = {},
): CaptureResponseDto {
  return {
    id: `capture-${index}`,
    profileUserId: "author-1",
    storageKey: `captures/${index}.png`,
    imageUrl: `https://cdn.example.com/captures/${index}.png`,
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
    createdAt: "2022-04-26T12:00:00.000Z",
    updatedAt: "2022-04-26T12:00:00.000Z",
    game: { id: 1029, name: "Elden Ring", coverUrl: null },
    isLikedByViewer: false,
    isSavedByViewer: false,
    isPinnedInShowcase: false,
    viewerShouldBlur: false,
    hasViewerFlaggedSpoiler: false,
    ...overrides,
  };
}

function captureGroup(captures: CaptureResponseDto[]): JournalPlaylogGroupDto {
  return {
    date: "2022-04-26",
    type: JournalPlaylogGroupDto.type.CAPTURE,
    platformIds: [6],
    entries: captures.map((capture) => ({
      gameId: 1029,
      type: JournalPlaylogGroupDto.type.CAPTURE,
      capture,
      platformIds: [6],
      date: "2022-04-26",
    })),
  };
}

const groups: JournalPlaylogGroupDto[] = [
  captureGroup(
    Array.from({ length: 6 }, (_, index) =>
      makeCapture(index + 1, { viewerShouldBlur: index === 1 }),
    ),
  ),
  {
    // A future group type must not fall into the achievements branch.
    date: "2022-04-27",
    type: "future_group" as never,
    platformIds: [6],
    entries: [
      {
        gameId: 1029,
        type: JournalPlaylogGroupDto.type.OBTAINED_ACHIEVEMENT,
        obtainedAchievement: { name: "Conquista fantasma" } as never,
        platformIds: [6],
        date: "2022-04-27",
      },
    ],
  },
];

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
});

afterEach(cleanup);

describe("JournalPlaylogTimeline captures", () => {
  it("renders a capture group as thumbnails and ignores unknown group types", () => {
    render(
      <MantineProvider>
        <JournalPlaylogTimeline targetPlatformId={6} itens={groups} />
      </MantineProvider>,
    );

    expect(screen.getAllByRole("button", { name: /de 6$/ })).toHaveLength(3);
    expect(screen.queryByAltText("Conquista fantasma")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "mais 3 capturas" }),
    ).toHaveTextContent("+3");

    const firstThumbnail = screen.getByRole("button", {
      name: "Captura de Elden Ring · 1 de 6",
    });
    expect(
      within(firstThumbnail).getByAltText("Captura de Elden Ring"),
    ).toHaveAttribute("src", "https://cdn.example.com/captures/1.png");

    expect(
      screen.getByRole("button", { name: "Captura de Elden Ring · 2 de 6" }),
    ).toHaveAttribute("data-spoiler-hidden", "true");
  });
});
