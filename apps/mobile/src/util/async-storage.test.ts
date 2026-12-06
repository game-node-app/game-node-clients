// @vitest-environment jsdom
import type { PersistedClient } from "@tanstack/react-query-persist-client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const files = new Map<string, string>();
const prefs = new Map<string, string>();

vi.mock("@/plugins/queryCacheStorage", () => ({
  QueryCacheStorage: {
    get: vi.fn(async ({ name }: { name: string }) => ({
      value: files.get(name) ?? null,
    })),
    set: vi.fn(async ({ name, value }: { name: string; value: string }) => {
      files.set(name, value);
    }),
    remove: vi.fn(async ({ name }: { name: string }) => {
      files.delete(name);
    }),
  },
}));

vi.mock("@capacitor/preferences", () => ({
  Preferences: {
    get: vi.fn(async ({ key }: { key: string }) => ({
      value: prefs.get(key) ?? null,
    })),
    remove: vi.fn(async ({ key }: { key: string }) => {
      prefs.delete(key);
    }),
  },
}));

const baseName = (path: string) => path.split("/").pop()!;

vi.mock("@capacitor/filesystem", () => ({
  Directory: { Data: "DATA" },
  Encoding: { UTF8: "utf8" },
  Filesystem: {
    getUri: vi.fn(async ({ path }: { path: string }) => ({
      uri: `file:///data/${path}`,
    })),
    writeFile: vi.fn(async ({ path, data }: { path: string; data: string }) => {
      files.set(baseName(path), data);
    }),
    appendFile: vi.fn(
      async ({ path, data }: { path: string; data: string }) => {
        files.set(baseName(path), (files.get(baseName(path)) ?? "") + data);
      },
    ),
    rename: vi.fn(async ({ from, to }: { from: string; to: string }) => {
      files.set(baseName(to), files.get(baseName(from))!);
      files.delete(baseName(from));
    }),
  },
}));

const { Capacitor } = await import("@capacitor/core");
const { Filesystem } = await import("@capacitor/filesystem");
const { QueryCacheStorage } = await import("@/plugins/queryCacheStorage");
const {
  createCapacitorAsyncStorage,
  shouldPersistQuery,
  UNUSED_QUERY_PERSIST_MS,
  createDeferredPersister,
  holdWritesUntilSplashDone,
  serializeInSlices,
} = await import("./asyncStorage");
const { markSplashDone } = await import("@/components/general/splash/appReady");

describe("createCapacitorAsyncStorage", () => {
  beforeEach(() => {
    files.clear();
    prefs.clear();
  });

  it("stores the cache in a file, not in Preferences", async () => {
    const storage = createCapacitorAsyncStorage();
    await storage.setItem("CACHE", "value");

    expect(await storage.getItem("CACHE")).toBe("value");
    expect([...files.keys()]).toEqual(["CACHE.json"]);
    expect(prefs.size).toBe(0);

    await storage.removeItem("CACHE");
    expect(await storage.getItem("CACHE")).toBeNull();
  });

  it("moves a cache left in Preferences by an older version into the file", async () => {
    prefs.set("CACHE", "legacy");
    const storage = createCapacitorAsyncStorage();

    expect(await storage.getItem("CACHE")).toBe("legacy");
    expect(prefs.has("CACHE")).toBe(false);
    expect(files.get("CACHE.json")).toBe("legacy");
  });

  it("returns null when nothing was stored", async () => {
    const storage = createCapacitorAsyncStorage();
    expect(await storage.getItem("CACHE")).toBeNull();
    await expect(storage.removeItem("CACHE")).resolves.toBeUndefined();
  });

  it("holds writes until the entry splash is done", async () => {
    const storage = holdWritesUntilSplashDone(createCapacitorAsyncStorage());
    const write = storage.setItem("CACHE", "value");

    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(files.size).toBe(0);

    markSplashDone();
    await write;
    expect(files.get("CACHE.json")).toBe("value");
  });
});

describe("createCapacitorAsyncStorage on a device", () => {
  beforeEach(() => {
    files.clear();
    prefs.clear();
    vi.mocked(QueryCacheStorage.get).mockClear();
    vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(true);
    vi.spyOn(Capacitor, "convertFileSrc").mockImplementation((uri) =>
      uri.replace("file://", "https://localhost/_capacitor_file_"),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const serveFiles = (status?: number) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const name = url.split("/").pop()!;
        if (status) return new Response(null, { status });
        const value = files.get(name);
        return value === undefined
          ? new Response(null, { status: 404 })
          : new Response(value);
      }),
    );

  it("reads the cache through the WebView's file server, not the bridge", async () => {
    serveFiles();
    files.set("CACHE.json", "value");

    expect(await createCapacitorAsyncStorage().getItem("CACHE")).toBe("value");
    expect(fetch).toHaveBeenCalledWith(
      "https://localhost/_capacitor_file_/data/query-cache/CACHE.json",
      { cache: "no-store" },
    );
    expect(QueryCacheStorage.get).not.toHaveBeenCalled();
  });

  it("treats a missing file as no cache and still migrates Preferences", async () => {
    serveFiles();
    prefs.set("CACHE", "legacy");

    expect(await createCapacitorAsyncStorage().getItem("CACHE")).toBe("legacy");
    expect(QueryCacheStorage.get).not.toHaveBeenCalled();
    expect(files.get("CACHE.json")).toBe("legacy");
  });

  it("writes in pieces to a temporary file, then moves it over the cache", async () => {
    files.set("CACHE.json", "old");
    const storage = createCapacitorAsyncStorage();
    async function* pieces() {
      yield "a";
      yield "b";
      yield "c";
    }

    await storage.writeChunks!("CACHE", pieces());

    expect(files.get("CACHE.json")).toBe("abc");
    expect(files.has("CACHE.json.tmp")).toBe(false);
    expect(Filesystem.writeFile).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: "query-cache/CACHE.json.tmp" }),
    );
    expect(Filesystem.appendFile).toHaveBeenCalledTimes(2);
  });

  it("falls back to the bridge when the file server fails", async () => {
    serveFiles(500);
    files.set("CACHE.json", "value");

    expect(await createCapacitorAsyncStorage().getItem("CACHE")).toBe("value");
    expect(QueryCacheStorage.get).toHaveBeenCalledOnce();
  });
});

describe("serializeInSlices", () => {
  it("produces the same JSON as one stringify, a few queries per slice", async () => {
    const client = {
      buster: "b",
      timestamp: 1,
      clientState: {
        mutations: [],
        queries: Array.from({ length: 6 }, (_, i) => ({
          queryKey: ["q", i, '\u2713 "quoted"'],
          queryHash: `q${i}`,
          state: { data: "x".repeat(40) },
        })),
      },
    } as unknown as PersistedClient;

    const slices: string[] = [];
    for await (const slice of serializeInSlices(client, 100))
      slices.push(slice);

    expect(slices.length).toBeGreaterThan(2);
    expect(slices.join("")).toBe(JSON.stringify(client));
  });

  it("handles a cache without queries", async () => {
    const client: PersistedClient = {
      buster: "",
      timestamp: 1,
      clientState: { queries: [], mutations: [] },
    };
    const slices: string[] = [];
    for await (const slice of serializeInSlices(client)) slices.push(slice);
    expect(slices.join("")).toBe(JSON.stringify(client));
  });
});

describe("shouldPersistQuery", () => {
  const query = (
    observers: number,
    dataUpdatedAt: number,
    meta?: Record<string, unknown>,
  ) =>
    ({
      getObserversCount: () => observers,
      state: { dataUpdatedAt },
      meta,
    }) as Parameters<typeof shouldPersistQuery>[0];
  const now = 10 * UNUSED_QUERY_PERSIST_MS;

  it("keeps what a screen shows, however old", () => {
    expect(shouldPersistQuery(query(1, 0), now)).toBe(true);
  });

  it("keeps a while-observed query only while a screen shows it", () => {
    const meta = { persist: "while-observed" };
    expect(shouldPersistQuery(query(1, 0, meta), now)).toBe(true);
    expect(shouldPersistQuery(query(0, now - 1000, meta), now)).toBe(false);
  });

  it("keeps unused queries for a day after their last fetch", () => {
    expect(shouldPersistQuery(query(0, now - 1000), now)).toBe(true);
    expect(
      shouldPersistQuery(query(0, now - UNUSED_QUERY_PERSIST_MS), now),
    ).toBe(false);
  });
});

describe("createDeferredPersister", () => {
  const snapshot = (timestamp: number): PersistedClient => ({
    buster: "",
    timestamp,
    clientState: { queries: [], mutations: [] },
  });

  beforeEach(() => {
    files.clear();
    prefs.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("writes only the latest snapshot once the cache is quiet", async () => {
    const storage = createCapacitorAsyncStorage();
    const setItem = vi.spyOn(storage, "setItem");
    const persister = createDeferredPersister(storage, {
      key: "CACHE",
      quietMs: 1000,
    });

    persister.persistClient(snapshot(1));
    await vi.advanceTimersByTimeAsync(500);
    persister.persistClient(snapshot(2));
    await vi.advanceTimersByTimeAsync(500);
    expect(setItem).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(600);
    await persister.flush();

    expect(setItem).toHaveBeenCalledTimes(1);
    expect(await persister.restoreClient()).toEqual(snapshot(2));
  });

  it("writes a busy cache after the max wait", async () => {
    const storage = createCapacitorAsyncStorage();
    const setItem = vi.spyOn(storage, "setItem");
    const persister = createDeferredPersister(storage, {
      key: "CACHE",
      quietMs: 1000,
      maxWaitMs: 3000,
    });

    for (let i = 0; i < 8; i++) {
      persister.persistClient(snapshot(i));
      await vi.advanceTimersByTimeAsync(500);
    }

    expect(setItem).toHaveBeenCalledTimes(1);
  });

  it("flushes when the app goes to the background", async () => {
    const storage = createCapacitorAsyncStorage();
    const persister = createDeferredPersister(storage, { key: "CACHE" });

    persister.persistClient(snapshot(7));
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(0);

    expect(JSON.parse(files.get("CACHE.json")!)).toEqual(snapshot(7));
  });

  it("dehydrates the cache when it writes, not on every change", async () => {
    const storage = createCapacitorAsyncStorage();
    const state = { queries: [], mutations: [] };
    const dehydrate = vi.fn(() => state);
    const persister = createDeferredPersister(storage, {
      key: "CACHE",
      quietMs: 1000,
      dehydrate,
    });

    for (let i = 0; i < 5; i++) persister.persistClient(snapshot(i));
    expect(dehydrate).not.toHaveBeenCalled();

    await persister.flush();

    expect(dehydrate).toHaveBeenCalledTimes(1);
    const written = JSON.parse(files.get("CACHE.json")!);
    expect(written.clientState).toEqual(state);
    expect(written.timestamp).toBe(Date.now());
  });

  it("writes in slices where the storage takes them", async () => {
    vi.spyOn(Capacitor, "isNativePlatform").mockReturnValue(true);
    const storage = createCapacitorAsyncStorage();
    const setItem = vi.spyOn(storage, "setItem");
    const persister = createDeferredPersister(storage, { key: "CACHE" });

    persister.persistClient(snapshot(3));
    await persister.flush();

    expect(setItem).not.toHaveBeenCalled();
    expect(JSON.parse(files.get("CACHE.json")!)).toEqual(snapshot(3));
    vi.mocked(Capacitor.isNativePlatform).mockRestore();
  });

  it("drops a pending snapshot when the cache is removed", async () => {
    const storage = createCapacitorAsyncStorage();
    const persister = createDeferredPersister(storage, { key: "CACHE" });

    persister.persistClient(snapshot(1));
    await persister.removeClient();
    await vi.runAllTimersAsync();

    expect(files.has("CACHE.json")).toBe(false);
  });
});
