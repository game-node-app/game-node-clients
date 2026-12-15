// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  CancelablePromise,
  FindTranslationsRequestDto,
  TranslationPreferencesResponseDto,
  TranslationResponseDto,
  TranslationsService,
} from "@repo/wrapper/server";
import { useContentTranslation } from "../../../../../packages/ui/src/components/translation/hooks/useContentTranslation";
import {
  getContentTranslationPreferencesKey,
  useUpdateContentTranslationPreferences,
} from "../../../../../packages/ui/src/components/translation/hooks/useContentTranslationPreferences";

vi.mock("@repo/locales", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { resolvedLanguage: "en", language: "en" },
  }),
}));

const session = vi.hoisted(() => ({
  current: {
    data: null as { user: { id: string } } | null,
    isPending: false,
  },
}));

vi.mock("../../../../../packages/ui/src/components/auth/authClient", () => ({
  authClient: { useSession: () => session.current },
}));

vi.mock("../../../../../packages/ui/src/util", () => ({
  createErrorNotification: vi.fn(),
}));

const REVIEW = FindTranslationsRequestDto.sourceType.REVIEW;

function signIn() {
  session.current = { data: { user: { id: "viewer" } }, isPending: false };
}

function mockPreferences(preferences: TranslationPreferencesResponseDto) {
  return vi
    .spyOn(TranslationsService, "translationControllerGetPreferencesV1")
    .mockImplementation(
      () =>
        Promise.resolve(
          preferences,
        ) as unknown as CancelablePromise<TranslationPreferencesResponseDto>,
    );
}

function translationOf(sourceId: string): TranslationResponseDto {
  return {
    sourceId,
    sourceLanguage: "pt",
    targetLocale: FindTranslationsRequestDto.targetLocale.EN,
    content: `translated ${sourceId}`,
  } as TranslationResponseDto;
}

function mockTranslations() {
  return vi
    .spyOn(TranslationsService, "translationControllerFindTranslationsV1")
    .mockImplementation(
      (body) =>
        Promise.resolve(
          // Only "pt-*" ids have a stored translation into English.
          body.sourceIds
            .filter((id) => id.startsWith("pt-"))
            .map(translationOf),
        ) as unknown as CancelablePromise<TranslationResponseDto[]>,
    );
}

function createWrapper(queryClient: QueryClient) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  }
  return Wrapper;
}

function newQueryClient() {
  // No background refetch, so one test's request never joins the next one's batch.
  return new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  session.current = { data: null, isPending: false };
});

describe("useContentTranslation", () => {
  it("shows the stored translation by default and switches back to the original", async () => {
    mockTranslations();
    const { result } = renderHook(
      () =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "pt-1",
          content: "original",
        }),
      { wrapper: createWrapper(newQueryClient()) },
    );

    // The original renders until the translation arrives, then fades in.
    expect(result.current.content).toBe("original");
    await waitFor(() => expect(result.current.content).toBe("translated pt-1"));
    expect(result.current.isShowingTranslation).toBe(true);
    expect(result.current.viewKey).toBe("translation");
    expect(result.current.animate).toBe(true);

    act(() => result.current.toggle());
    expect(result.current.content).toBe("original");
    expect(result.current.isShowingTranslation).toBe(false);
    expect(result.current.isAvailable).toBe(true);

    act(() => result.current.toggle());
    expect(result.current.content).toBe("translated pt-1");
  });

  it("starts each item from the preferences when one hook pages between items", async () => {
    mockTranslations();
    const { result, rerender } = renderHook(
      ({ sourceId }: { sourceId: string }) =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId,
          content: `original ${sourceId}`,
        }),
      {
        wrapper: createWrapper(newQueryClient()),
        initialProps: { sourceId: "pt-1" },
      },
    );

    await waitFor(() => expect(result.current.content).toBe("translated pt-1"));
    act(() => result.current.toggle());
    expect(result.current.content).toBe("original pt-1");

    // The pick on the first item does not carry over to the next one.
    rerender({ sourceId: "pt-2" });
    await waitFor(() => expect(result.current.content).toBe("translated pt-2"));
    expect(result.current.isShowingTranslation).toBe(true);
  });

  it("never translates the signed-in author's own text", async () => {
    signIn();
    mockPreferences({ autoTranslate: true, keepOriginal: [] });
    const spy = mockTranslations();
    const wrapper = createWrapper(newQueryClient());

    const own = renderHook(
      () =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "pt-own",
          content: "meu texto",
          authorId: "viewer",
        }),
      { wrapper },
    );
    const other = renderHook(
      () =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "pt-other",
          content: "texto de outra pessoa",
          authorId: "someone-else",
        }),
      { wrapper },
    );

    await waitFor(() =>
      expect(other.result.current.content).toBe("translated pt-other"),
    );
    expect(own.result.current.content).toBe("meu texto");
    expect(own.result.current.isAvailable).toBe(false);
    expect(
      spy.mock.calls.some(([body]) => body.sourceIds.includes("pt-own")),
    ).toBe(false);
  });

  it("keeps the original and hides the switch when no translation exists", async () => {
    const spy = mockTranslations();
    const { result } = renderHook(
      () =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "en-1",
          content: "already english",
        }),
      { wrapper: createWrapper(newQueryClient()) },
    );

    await waitFor(() => expect(spy).toHaveBeenCalled());
    await waitFor(() => expect(result.current.isAvailable).toBe(false));
    expect(result.current.content).toBe("already english");
    expect(result.current.animate).toBe(false);
  });

  it("renders a cached translation at mount without a fade", async () => {
    mockTranslations();
    const queryClient = newQueryClient();
    const options = {
      sourceType: REVIEW,
      sourceId: "pt-2",
      content: "original",
    };
    const first = renderHook(() => useContentTranslation(options), {
      wrapper: createWrapper(queryClient),
    });
    await waitFor(() =>
      expect(first.result.current.content).toBe("translated pt-2"),
    );
    first.unmount();

    const second = renderHook(() => useContentTranslation(options), {
      wrapper: createWrapper(queryClient),
    });
    expect(second.result.current.content).toBe("translated pt-2");
    expect(second.result.current.animate).toBe(false);
  });

  it("uses a translation supplied by its list endpoint without requesting one", async () => {
    signIn();
    mockPreferences({ autoTranslate: true, keepOriginal: [] });
    const spy = mockTranslations();
    const { result } = renderHook(
      () =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "pt-7",
          content: "original",
          preloadedTranslation: {
            content: "from the feed",
            sourceLanguage: "pt",
          },
        }),
      { wrapper: createWrapper(newQueryClient()) },
    );

    await waitFor(() => expect(result.current.content).toBe("from the feed"));
    expect(result.current.isShowingTranslation).toBe(true);
    expect(spy).not.toHaveBeenCalled();
  });

  it("batches ids requested in the same tick into one request", async () => {
    const spy = mockTranslations();
    const wrapper = createWrapper(newQueryClient());
    renderHook(
      () => [
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "pt-3",
          content: "a",
        }),
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "en-3",
          content: "b",
        }),
      ],
      { wrapper },
    );

    await waitFor(() => expect(spy).toHaveBeenCalledTimes(1));
    expect(spy.mock.calls[0][0].sourceIds).toEqual(["pt-3", "en-3"]);
  });

  it("keeps the original for a language the reader reads, with the translation one switch away", async () => {
    signIn();
    mockTranslations();
    mockPreferences({ autoTranslate: true, keepOriginal: ["pt"] });
    const { result } = renderHook(
      () =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "pt-4",
          content: "original",
        }),
      { wrapper: createWrapper(newQueryClient()) },
    );

    await waitFor(() => expect(result.current.isAvailable).toBe(true));
    expect(result.current.content).toBe("original");
    expect(result.current.isShowingTranslation).toBe(false);

    act(() => result.current.toggle());
    expect(result.current.content).toBe("translated pt-4");
    expect(result.current.animate).toBe(true);
  });

  it("keeps every original when auto-translation is off", async () => {
    signIn();
    mockTranslations();
    mockPreferences({ autoTranslate: false, keepOriginal: [] });
    const { result } = renderHook(
      () =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "pt-5",
          content: "original",
        }),
      { wrapper: createWrapper(newQueryClient()) },
    );

    await waitFor(() => expect(result.current.isAvailable).toBe(true));
    expect(result.current.content).toBe("original");
  });

  it("waits for a signed-in reader's preferences before showing a translation", async () => {
    signIn();
    mockTranslations();
    let resolvePreferences: (
      value: TranslationPreferencesResponseDto,
    ) => void = () => {};
    vi.spyOn(
      TranslationsService,
      "translationControllerGetPreferencesV1",
    ).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvePreferences = resolve;
        }) as unknown as CancelablePromise<TranslationPreferencesResponseDto>,
    );
    const { result } = renderHook(
      () =>
        useContentTranslation({
          sourceType: REVIEW,
          sourceId: "pt-6",
          content: "original",
        }),
      { wrapper: createWrapper(newQueryClient()) },
    );

    await waitFor(() => expect(result.current.isAvailable).toBe(true));
    expect(result.current.content).toBe("original");

    await act(async () =>
      resolvePreferences({ autoTranslate: true, keepOriginal: [] }),
    );
    await waitFor(() => expect(result.current.content).toBe("translated pt-6"));
  });
});

describe("useUpdateContentTranslationPreferences", () => {
  it("saves the whole object, normalized, and applies it optimistically", async () => {
    signIn();
    const queryClient = newQueryClient();
    const key = getContentTranslationPreferencesKey("viewer");
    queryClient.setQueryData(key, {
      autoTranslate: true,
      keepOriginal: ["es"],
    });
    const put = vi
      .spyOn(TranslationsService, "translationControllerUpdatePreferencesV1")
      .mockImplementation(
        (body) =>
          Promise.resolve(
            body,
          ) as unknown as CancelablePromise<TranslationPreferencesResponseDto>,
      );
    mockPreferences({ autoTranslate: true, keepOriginal: ["es", "pt"] });

    const { result } = renderHook(
      () => useUpdateContentTranslationPreferences(),
      { wrapper: createWrapper(queryClient) },
    );
    act(() => result.current.update({ keepOriginal: ["es", "pt-BR", "PT"] }));

    await waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect(put.mock.calls[0][0]).toEqual({
      autoTranslate: true,
      keepOriginal: ["es", "pt"],
    });
    expect(queryClient.getQueryData(key)).toEqual({
      autoTranslate: true,
      keepOriginal: ["es", "pt"],
    });
  });
});
