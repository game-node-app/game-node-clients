// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor } from "@testing-library/react";
import { CapturesService } from "@repo/wrapper/server";
import { renderDaily, stubMatchMedia } from "../daily/dailyTestUtils";
import { HomeV5Captures } from "../../../../../packages/ui/src/components/home/v5/main/HomeV5Captures";

vi.mock(
  "../../../../../packages/ui/src/components/auth/hooks/useUserId",
  () => ({ useUserId: () => undefined }),
);
vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
}));
vi.mock(
  "../../../../../packages/ui/src/components/captures/upload/CaptureUploadModal",
  () => ({ CaptureUploadModal: () => null }),
);
vi.mock(
  "../../../../../packages/ui/src/components/captures/viewer/CaptureViewerModal",
  () => ({ CaptureViewerModal: () => null }),
);
vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}:${Object.values(options).join(",")}` : key,
    i18n: { language: "en" },
  }),
}));

stubMatchMedia();

beforeEach(() => {
  vi.spyOn(CapturesService, "capturesControllerGetFeedV1").mockResolvedValue({
    data: [
      {
        id: "group-1",
        author: { id: "user-1", username: "user1" },
        game: { id: 1, name: "Game 1" },
        createdAt: "2026-12-14T12:00:00.000Z",
        captures: [
          {
            id: "capture-1",
            imageUrl: "https://images.example/capture1.jpg",
            storageKey: "capture-1",
            caption: "A nice view",
            viewerShouldBlur: false,
            game: { id: 1, name: "Game 1" },
            author: { id: "user-1", username: "user1" },
            createdAt: "2026-12-14T12:00:00.000Z",
          },
        ],
      },
    ],
    hasNextPage: false,
    nextCursor: null,
  } as never);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("HomeV5Captures", () => {
  it("links the see-all action directly to the /explore feed", async () => {
    renderDaily(<HomeV5Captures layout={"web"} />);

    const action = await screen.findByText("home.v5.main.captures.viewGallery");
    await waitFor(() => expect(action.closest("a")).toBeTruthy());
    expect(action.closest("a")?.getAttribute("href")).toBe("/explore");
  });
});
