// @vitest-environment jsdom
import React from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { UIProvider } from "../../../../../../packages/ui/src/context/UIProvider";
import { useLibraryQueryState } from "../../../../../../packages/ui/src/components/library/hooks/useLibraryQueryState";
import { createLibraryQuery } from "../../../../../../packages/ui/src/components/library/state/libraryQuery";

const push = vi.fn(
  async (
    _url: string,
    _options?: { replace?: boolean; shallow?: boolean; scroll?: boolean },
  ) => {},
);

function createRouter(query: string, pathname = "/library/owner-1") {
  return {
    pathname,
    asPath: `${pathname}${query.length > 0 ? `?${query}` : ""}`,
    query: new URLSearchParams(query),
    back: vi.fn(),
    push,
  };
}

function createWrapper(router: ReturnType<typeof createRouter>) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <UIProvider hooks={{ useRouter: () => router }}>{children}</UIProvider>
    );
  };
}

beforeEach(() => {
  push.mockClear();
});

afterEach(() => {
  cleanup();
});

it("parses the initial URL and writes patches with replace/shallow/no scroll", async () => {
  const router = createRouter("status=playing&sort=title&dir=asc");
  const { result } = renderHook(() => useLibraryQueryState(), {
    wrapper: createWrapper(router),
  });

  expect(result.current.query.status).toEqual(["playing"]);
  expect(result.current.query.sort).toBe("title");
  expect(result.current.query.dir).toBe("asc");

  act(() => {
    result.current.patchQuery({ platformIds: [6] });
  });

  expect(result.current.query.platformIds).toEqual([6]);
  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  const [url, options] = push.mock.calls[0];
  expect(url).toBe(
    "/library/owner-1?status=playing&platformIds=6&sort=title&dir=asc",
  );
  expect(options).toEqual({ replace: true, shallow: true, scroll: false });
});

it("writes the whole query and omits default values", async () => {
  const router = createRouter("");
  const { result } = renderHook(() => useLibraryQueryState(), {
    wrapper: createWrapper(router),
  });

  act(() => {
    result.current.setQuery({ ...createLibraryQuery(), layout: "table" });
  });

  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  expect(push.mock.calls[0][0]).toBe("/library/owner-1?layout=table");
});

it("clears the active saved view when a filter changes manually", async () => {
  const router = createRouter("status=playing&view=view-1");
  const { result } = renderHook(() => useLibraryQueryState(), {
    wrapper: createWrapper(router),
  });

  expect(result.current.query.view).toBe("view-1");

  act(() => {
    result.current.patchQuery({ platformIds: [6] });
  });

  expect(result.current.query.view).toBeUndefined();
  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  expect(push.mock.calls[0][0]).not.toContain("view=view-1");
});

it("keeps the active view when the patch only touches it", async () => {
  const router = createRouter("status=playing");
  const { result } = renderHook(() => useLibraryQueryState(), {
    wrapper: createWrapper(router),
  });

  act(() => {
    result.current.patchQuery({ view: "view-2" });
  });

  expect(result.current.query.view).toBe("view-2");
  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  expect(push.mock.calls[0][0]).toContain("view=view-2");
});

it("resets filters but keeps search, sort and layout", async () => {
  const router = createRouter(
    "search=elden&status=playing&minRating=4&sort=title&dir=asc&layout=table",
  );
  const { result } = renderHook(() => useLibraryQueryState(), {
    wrapper: createWrapper(router),
  });

  act(() => {
    result.current.resetFilters();
  });

  expect(result.current.query.status).toEqual([]);
  expect(result.current.query.minRating).toBeUndefined();

  await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
  const url = push.mock.calls[0][0] as string;
  expect(url).toContain("search=elden");
  expect(url).toContain("sort=title");
  expect(url).toContain("dir=asc");
  expect(url).toContain("layout=table");
  expect(url).not.toContain("status=");
  expect(url).not.toContain("minRating=");
});

it("follows external URL changes", async () => {
  const router = createRouter("status=playing");
  const { result, rerender } = renderHook(() => useLibraryQueryState(), {
    wrapper: createWrapper(router),
  });

  expect(result.current.query.status).toEqual(["playing"]);

  router.query = new URLSearchParams("status=finished");
  rerender();

  await waitFor(() =>
    expect(result.current.query.status).toEqual(["finished"]),
  );
});
