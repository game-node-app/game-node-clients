// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "@testing-library/react";
import { LikedByLine } from "../../../../../packages/ui/src/components/feed/cards/LikedByLine";
import { renderFeed, stubBrowserEnvironment } from "./feed-test-helpers";

vi.mock(
  "../../../../../packages/ui/src/components/profile/hooks/useUserProfile",
  () => ({
    useUserProfile: (userId: string) => ({ data: { username: userId } }),
  }),
);
vi.mock(
  "../../../../../packages/ui/src/components/general/avatar/UserAvatar",
  () => ({ UserAvatar: () => null }),
);

const line = () => document.querySelector('[data-slot="liked-by"]');
const likers = [{ userId: "Ana" }, { userId: "Beto" }];

beforeEach(() => stubBrowserEnvironment());
afterEach(cleanup);

describe("LikedByLine", () => {
  it("stays hidden while the API does not send who liked", () => {
    renderFeed(<LikedByLine item={{}} likesCount={4} />);
    expect(line()).toBeNull();
  });

  it("names the followed people and counts the rest", () => {
    renderFeed(
      <LikedByLine item={{ likedByFollowing: likers }} likesCount={5} />,
    );
    expect(line()?.textContent).toBe(
      "Curtido por Ana, Beto e outras 3 pessoas",
    );
  });

  it("joins two names when nobody else liked", () => {
    renderFeed(
      <LikedByLine item={{ likedByFollowing: likers }} likesCount={2} />,
    );
    expect(line()?.textContent).toBe("Curtido por Ana e Beto");
  });
});
