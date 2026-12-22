// @vitest-environment jsdom
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createMemoryHistory } from "history";
import { Router, Route } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const feedViewProps = vi.hoisted(() => ({
  current: null as { layout?: string; postId?: string } | null,
}));
const appPageProps = vi.hoisted(() => ({
  current: null as { title?: string; withMenuButton?: boolean } | null,
}));
const completed = vi.hoisted(() => vi.fn());

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => (key === "feed.title" ? "Explore" : key),
  }),
}));

vi.mock("@repo/ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@repo/ui")>();
  return {
    ...actual,
    FeedPageView: (props: { layout?: string; postId?: string }) => {
      feedViewProps.current = props;
      return (
        <div
          data-slot="feed-page-view"
          data-layout={props.layout}
          data-post-id={props.postId ?? ""}
        />
      );
    },
  };
});

vi.mock("@/components/general/AppPage.tsx", async () => {
  const ReactModule = await import("react");
  return {
    AppPage: ({
      title,
      withMenuButton,
      children,
    }: {
      title?: string;
      withMenuButton?: boolean;
      children?: React.ReactNode;
    }) => {
      appPageProps.current = { title, withMenuButton };
      return ReactModule.createElement(
        "div",
        { "data-slot": "app-page" },
        children,
      );
    },
  };
});

vi.mock("@ionic/react", async () => {
  const ReactModule = await import("react");
  return {
    IonRefresher: ({
      children,
      onIonRefresh,
    }: {
      children?: React.ReactNode;
      onIonRefresh: (event: { detail: { complete: () => void } }) => void;
    }) =>
      ReactModule.createElement(
        "button",
        {
          type: "button",
          onClick: () => onIonRefresh({ detail: { complete: completed } }),
        },
        children,
        "Refresh",
      ),
    IonRefresherContent: () => null,
  };
});

import ExplorePage from "../../pages/explore";

const POST_ONE = "11111111-1111-4111-8111-111111111111";
const POST_TWO = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  feedViewProps.current = null;
  appPageProps.current = null;
  completed.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderExplore(initialEntry: string, client = new QueryClient()) {
  const history = createMemoryHistory({ initialEntries: [initialEntry] });
  const view = render(
    <QueryClientProvider client={client}>
      <Router history={history}>
        <Route path="/explore" render={() => <ExplorePage />} />
      </Router>
    </QueryClientProvider>,
  );
  return { ...view, history, client };
}

describe("mobile Explore feed page", () => {
  it("renders the shared feed in mobile layout with the postId from the query", () => {
    const { container } = renderExplore(`/explore?postId=${POST_ONE}`);

    expect(
      container.querySelector('[data-slot="feed-page-view"]'),
    ).not.toBeNull();
    expect(feedViewProps.current).toMatchObject({
      layout: "mobile",
      postId: POST_ONE,
    });
    expect(appPageProps.current).toMatchObject({ withMenuButton: true });
  });

  it.each(["", "post-abc", "   "])(
    "ignores a non-UUID postId %o",
    (postId) => {
      renderExplore(`/explore?postId=${encodeURIComponent(postId)}`);

      expect(feedViewProps.current?.postId).toBeUndefined();
    },
  );

  it("updates the feed when postId changes while the page stays mounted", async () => {
    const { history } = renderExplore(`/explore?postId=${POST_ONE}`);
    expect(feedViewProps.current?.postId).toBe(POST_ONE);

    act(() => {
      history.push(`/explore?postId=${POST_TWO}`);
    });

    await waitFor(() =>
      expect(feedViewProps.current?.postId).toBe(POST_TWO),
    );
    expect(document.querySelector('[data-slot="feed-page-view"]')).not.toBeNull();

    act(() => {
      history.push("/explore");
    });
    await waitFor(() => expect(feedViewProps.current?.postId).toBeUndefined());
  });

  it("resets the feed queries on pull to refresh", async () => {
    const client = new QueryClient();
    const resetSpy = vi.spyOn(client, "resetQueries");
    renderExplore("/explore", client);

    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));

    await waitFor(() =>
      expect(resetSpy).toHaveBeenCalledWith({
        queryKey: ["feed"],
        type: "active",
      }),
    );
    expect(completed).toHaveBeenCalledTimes(1);
  });
});
