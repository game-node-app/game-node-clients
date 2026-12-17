// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReviewFeedToolbar } from "../../../../../packages/ui/src/components/review/feed/ReviewFeedToolbar";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

afterEach(() => {
  cleanup();
});

describe("ReviewFeedToolbar", () => {
  it.each(["web", "mobile"] as const)(
    "renders as non-sticky in the %s layout",
    (layout) => {
      const { container } = render(
        <ReviewFeedToolbar
          layout={layout}
          tab={"recent"}
          onTabChange={() => {}}
          withContent={false}
          onWithContentChange={() => {}}
          isSignedIn={false}
        />,
      );
      const toolbar = container.querySelector(
        '[data-slot="review-feed-toolbar"]',
      );
      expect(toolbar).not.toBeNull();
      expect(toolbar?.getAttribute("data-scrolled")).toBeNull();
      expect(toolbar?.getAttribute("data-sticky")).toBeNull();
    },
  );
});
