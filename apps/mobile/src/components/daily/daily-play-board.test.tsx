// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import {
  DailyPlayResponseDto,
  GameRepositoryService,
} from "@repo/wrapper/server";
import { SearchService } from "@repo/wrapper/search";
import { DailyGuessInput } from "../../../../../packages/ui/src/components/daily/guess/DailyGuessInput";
import { DailyGuessRow } from "../../../../../packages/ui/src/components/daily/guess/DailyGuessRow";
import { DailyImageHint } from "../../../../../packages/ui/src/components/daily/hint/DailyImageHint";
import { DailyPlayBoard } from "../../../../../packages/ui/src/components/daily/view/DailyPlayBoard";
import { playResponse, renderDaily, stubMatchMedia } from "./dailyTestUtils";

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
}));

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.level != undefined ? `${key}:${options.level}` : key,
    i18n: { language: "en" },
  }),
}));

stubMatchMedia();
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

beforeEach(() => {
  vi.spyOn(
    GameRepositoryService,
    "gameRepositoryControllerFindAllByIdsV1",
  ).mockResolvedValue([] as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("DailyImageHint", () => {
  it("renders without a title-hidden mask and keeps the image mounted across levels", () => {
    const Harness = () => {
      const [tokens, setTokens] = useState(["tok-0"]);
      return (
        <>
          <DailyImageHint tokens={tokens} levels={6} />
          <button type={"button"} onClick={() => setTokens(["tok-0", "tok-1"])}>
            unlock-next
          </button>
        </>
      );
    };

    const { container } = renderDaily(<Harness />);

    const img = container.querySelector("img");
    expect(img).toBeTruthy();
    expect(img?.getAttribute("src")).toContain("/v1/daily/images/tok-0");
    expect(screen.queryByText("daily.hint.titleHidden")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "unlock-next" }));

    // Same DOM img node stays mounted (no unmount flash) and advances to the newest level.
    expect(container.querySelector("img")).toBe(img);
    expect(img?.getAttribute("src")).toContain("/v1/daily/images/tok-1");

    const firstLevelButton = screen.getByRole("button", {
      name: "daily.hint.imageLevel:1",
    });
    fireEvent.click(firstLevelButton);
    expect(img?.getAttribute("src")).toContain("/v1/daily/images/tok-0");
  });

  it("hides the level switcher when there is only one level", () => {
    renderDaily(<DailyImageHint tokens={["tok-0"]} levels={1} />);
    expect(screen.queryByText("daily.hint.level")).toBeNull();
  });
});

describe("DailyPlayBoard", () => {
  it("reveals the full artwork when an artwork puzzle finishes", () => {
    const finishedArtwork = playResponse({
      mode: DailyPlayResponseDto.mode.ARTWORK,
      status: DailyPlayResponseDto.status.WON,
      attempts: 2,
      hints: {
        imageTokens: ["art-0", "art-1", "art-full"],
        keywords: [],
      },
      answer: {
        id: 11,
        name: "Hollow Knight",
        slug: "hollow-knight",
        coverUrl: null,
        year: 2017,
      },
    });

    const { container } = renderDaily(
      <DailyPlayBoard
        play={finishedArtwork}
        onGuess={vi.fn()}
        onSkip={vi.fn()}
        onUseHint={vi.fn()}
      />,
    );

    const imgs = [...container.querySelectorAll("img")];
    const revealed = imgs.find((img) =>
      img.getAttribute("src")?.includes("/v1/daily/images/art-full"),
    );
    expect(revealed).toBeTruthy();
    expect(revealed?.getAttribute("alt")).toBe("Hollow Knight");
  });

  it("does not duplicate the cover above the result panel when a cover puzzle finishes", () => {
    const finishedCover = playResponse({
      mode: DailyPlayResponseDto.mode.COVER,
      status: DailyPlayResponseDto.status.WON,
      attempts: 1,
      hints: {
        imageTokens: ["cov-0", "cov-full"],
        keywords: [],
      },
      answer: {
        id: 11,
        name: "FTL",
        slug: "ftl",
        coverUrl: null,
        year: 2012,
      },
    });

    const { container } = renderDaily(
      <DailyPlayBoard
        play={finishedCover}
        onGuess={vi.fn()}
        onSkip={vi.fn()}
        onUseHint={vi.fn()}
      />,
    );

    const imgs = [...container.querySelectorAll("img")];
    expect(
      imgs.some((img) => img.getAttribute("src")?.includes("cov-full")),
    ).toBe(false);
  });
});

describe("DailyGuessRow", () => {
  it("labels common genres and platforms on wrong guesses", () => {
    renderDaily(
      <DailyGuessRow
        feedback={{
          gameId: 10,
          name: "Into the Breach",
          result: "wrong" as never,
          commonGenres: ["Strategy", "Indie"],
          commonPlatforms: ["PC"],
        }}
      />,
    );

    expect(screen.getByText(/daily\.guess\.commonGenres/)).toBeTruthy();
    expect(screen.getByText(/Strategy, Indie/)).toBeTruthy();
    expect(screen.getByText(/daily\.guess\.commonPlatforms/)).toBeTruthy();
    expect(screen.getByText(/PC/)).toBeTruthy();
  });

  it("omits common traits on correct guesses", () => {
    renderDaily(
      <DailyGuessRow
        feedback={{
          gameId: 11,
          name: "FTL",
          result: "correct" as never,
          commonGenres: ["Strategy"],
          commonPlatforms: ["PC"],
        }}
      />,
    );

    expect(screen.queryByText(/daily\.guess\.commonGenres/)).toBeNull();
    expect(screen.queryByText(/daily\.guess\.commonPlatforms/)).toBeNull();
  });
});

describe("DailyGuessInput", () => {
  it("searches games starting at 2 characters", async () => {
    const searchSpy = vi
      .spyOn(SearchService, "postSearchGames")
      .mockResolvedValue({ data: { items: [] } } as never);

    renderDaily(
      <DailyGuessInput guessedIds={[]} onGuess={vi.fn()} onSkip={vi.fn()} />,
    );

    const input = screen.getByPlaceholderText("daily.guess.placeholder");
    fireEvent.change(input, { target: { value: "Ys" } });

    await waitFor(
      () =>
        expect(searchSpy).toHaveBeenCalledWith(
          expect.objectContaining({ query: "Ys", limit: 10, category: [0] }),
        ),
      { timeout: 1500 },
    );
  });
});
