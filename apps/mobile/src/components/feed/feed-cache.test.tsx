// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import type { FeedItemDto } from "@repo/wrapper/server";
import {
  patchFeedCaptureComments,
  patchFeedPostStatistics,
  removeCaptureFromFeedQueries,
  type FeedInfiniteData,
} from "../../../../../packages/ui/src/components/feed/hooks/feedCache";
import {
  makeCapture,
  makeCaptureItem,
  makeGroup,
  makePostItem,
} from "./feed-test-helpers";

function feedWith(items: FeedItemDto[]): FeedInfiniteData {
  return {
    pages: [{ data: items, nextCursor: null, hasNextPage: false }],
    pageParams: [null],
  };
}

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const items = [
    makePostItem({
      id: "post-1",
      content: "<p>Postagem</p>",
      likesCount: 2,
      commentsCount: 1,
      captures: [makeCapture({ id: "cap-in-post" })],
    }),
    makeCaptureItem(
      makeGroup([makeCapture({ id: "cap-group", commentsCount: 1 })], {
        id: "group-1",
      }),
    ),
  ];
  client.setQueryData(["feed", "all", "viewer-1", null], feedWith(items));
  client.setQueryData(["feed", "all", null, null], feedWith(items));
  return client;
}

describe("feed cache viewer scoping", () => {
  it("patches post statistics only for the current viewer", () => {
    const client = setup();

    patchFeedPostStatistics(
      client,
      "post-1",
      { likesCount: 9, isLiked: true, commentsCount: 4 },
      "viewer-1",
    );

    const viewerPost = client.getQueryData<FeedInfiniteData>([
      "feed",
      "all",
      "viewer-1",
      null,
    ])!.pages[0]!.data[0]!.post!;
    const anonymousPost = client.getQueryData<FeedInfiniteData>([
      "feed",
      "all",
      null,
      null,
    ])!.pages[0]!.data[0]!.post!;
    expect(viewerPost).toMatchObject({
      likesCount: 9,
      isLiked: true,
      commentsCount: 4,
    });
    expect(anonymousPost).toMatchObject({
      likesCount: 2,
      isLiked: false,
      commentsCount: 1,
    });
  });

  it("patches capture comments and removals only for the current viewer", () => {
    const client = setup();

    patchFeedCaptureComments(client, "cap-group", 5, "viewer-1");
    removeCaptureFromFeedQueries(client, "cap-group", "viewer-1");

    const viewerItems = client.getQueryData<FeedInfiniteData>([
      "feed",
      "all",
      "viewer-1",
      null,
    ])!.pages[0]!.data;
    const anonymousItems = client.getQueryData<FeedInfiniteData>([
      "feed",
      "all",
      null,
      null,
    ])!.pages[0]!.data;

    expect(viewerItems).toHaveLength(1);
    expect(viewerItems[0]?.type).toBe("post");
    expect(anonymousItems).toHaveLength(2);
    expect(anonymousItems[1]?.captureGroup?.captures[0]?.commentsCount).toBe(1);
  });
});
