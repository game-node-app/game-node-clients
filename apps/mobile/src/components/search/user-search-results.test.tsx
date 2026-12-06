// @vitest-environment jsdom
import { MantineProvider } from "@mantine/core";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SearchService } from "@repo/wrapper/search";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UserSearchResults } from "./UserSearchResults";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

vi.mock("@repo/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@repo/ui")>()),
  UserAvatarGroup: ({ userId }: { userId: string }) => (
    <a href={`/profile/${userId}`}>{`user-${userId}`}</a>
  ),
}));

function renderResults(query: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MantineProvider>
        <UserSearchResults query={query} />
      </MantineProvider>
    </QueryClientProvider>,
  );
}

describe("UserSearchResults", () => {
  beforeEach(() => {
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("does not search below the minimum query length", () => {
    const spy = vi.spyOn(SearchService, "postSearchUsers");
    renderResults("ab");

    expect(screen.getByText("mobile.search.startTyping")).toBeTruthy();
    expect(spy).not.toHaveBeenCalled();
  });

  it("lists the users found", async () => {
    const spy = vi.spyOn(SearchService, "postSearchUsers").mockResolvedValue({
      data: { items: [{ userId: "u1" }, { userId: "u2" }] },
    } as never);
    renderResults("ali");

    expect(await screen.findByText("user-u1")).toBeTruthy();
    expect(screen.getByText("user-u2")).toBeTruthy();
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ query: "ali", limit: 20 }),
    );
  });

  it("shows the empty state when nobody matches", async () => {
    vi.spyOn(SearchService, "postSearchUsers").mockResolvedValue({
      data: { items: [] },
    } as never);
    renderResults("nobody");

    await waitFor(() =>
      expect(screen.getByText("profile.search.noUsersFound")).toBeTruthy(),
    );
  });
});
