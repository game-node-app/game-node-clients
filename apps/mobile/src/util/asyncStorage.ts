import type {
  AsyncStorage,
  PersistedClient,
  Persister,
} from "@tanstack/react-query-persist-client";
import type { Query } from "@tanstack/react-query";
import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Preferences } from "@capacitor/preferences";
import { QueryCacheStorage } from "@/plugins/queryCacheStorage";
import { whenSplashDone } from "@/components/general/splash/appReady";

const toName = (key: string) => `${encodeURIComponent(key)}.json`;

/**
 * Storage that can also take a value in pieces, so a large write never has to be one string sent
 * through the plugin bridge in a single task.
 */
export interface ChunkedAsyncStorage extends AsyncStorage<string> {
  writeChunks?: (key: string, chunks: AsyncIterable<string>) => Promise<void>;
}

/**
 * Writes the pieces to a temporary file and moves it over the cache file once complete, so an
 * interrupted write never leaves a truncated cache. Each piece is its own small Filesystem call
 * (the plugin does the file work off the UI thread).
 */
async function writeFileInChunks(name: string, chunks: AsyncIterable<string>) {
  const path = `query-cache/${name}`;
  const tmp = `${path}.tmp`;
  let first = true;
  for await (const data of chunks) {
    const options = {
      directory: Directory.Data,
      path: tmp,
      data,
      encoding: Encoding.UTF8,
    };
    if (first) {
      await Filesystem.writeFile({ ...options, recursive: true });
      first = false;
    } else {
      await Filesystem.appendFile(options);
    }
  }
  if (first) return;
  await Filesystem.rename({
    directory: Directory.Data,
    toDirectory: Directory.Data,
    from: tmp,
    to: path,
  });
}

/**
 * Reads a cache file through the WebView's local file server instead of the plugin bridge.
 *
 * A bridge reply is a string handed to `evaluateJavascript` on the UI thread: a 1 MB cache took
 * 180-600 ms there, during which the first screen stayed empty. The local server streams the file
 * on a WebView worker thread (~30 ms for the same file). Resolves `undefined` when this path is
 * unavailable so the caller falls back to the bridge; `null` when the file does not exist.
 */
async function readThroughLocalServer(
  name: string,
): Promise<string | null | undefined> {
  if (!Capacitor.isNativePlatform()) return undefined;
  try {
    const { uri } = await Filesystem.getUri({
      directory: Directory.Data,
      path: `query-cache/${name}`,
    });
    const response = await fetch(Capacitor.convertFileSrc(uri), {
      cache: "no-store",
    });
    if (response.status === 404) return null;
    if (!response.ok) return undefined;
    return await response.text();
  } catch {
    return undefined;
  }
}

/**
 * Persister storage for the React Query cache, kept in a file by a native plugin.
 *
 * It used to live in `@capacitor/preferences`, i.e. an Android SharedPreferences XML file. Android
 * parses that whole file before the app's first frame and rewrites all of it on every save, and
 * the cache grows to megabytes: a 2.4 MB cache held each launch for ~800 ms. A value left there by
 * an older version is moved over on its first read. `@capacitor/filesystem` does not read it: it
 * encodes its replies on the UI thread, which froze the entry splash while the cache loaded. Its
 * small write calls are fine, so large writes go through it in pieces (`writeChunks`).
 */
export function createCapacitorAsyncStorage(): ChunkedAsyncStorage {
  const setItem = async (key: string, value: string) => {
    await QueryCacheStorage.set({ name: toName(key), value });
  };

  return {
    async getItem(key: string) {
      const name = toName(key);
      let stored = await readThroughLocalServer(name);
      if (stored === undefined) {
        stored = (await QueryCacheStorage.get({ name })).value;
      }
      if (stored !== null) return stored;

      const { value } = await Preferences.get({ key });
      if (value !== null) {
        await setItem(key, value);
        await Preferences.remove({ key });
      }
      return value;
    },

    async removeItem(key: string) {
      await QueryCacheStorage.remove({ name: toName(key) });
    },

    setItem,

    ...(Capacitor.isNativePlatform() && {
      writeChunks: (key: string, chunks: AsyncIterable<string>) =>
        writeFileInChunks(toName(key), chunks),
    }),
  };
}

/**
 * Delays writes until the entry splash is gone. The first save (the cache refreshed at launch, often
 * megabytes) would otherwise land during the splash's reveal: Capacitor decodes plugin calls on the
 * UI thread, which froze the animation for a few hundred milliseconds.
 */
export function holdWritesUntilSplashDone(
  storage: ChunkedAsyncStorage,
): ChunkedAsyncStorage {
  const { writeChunks } = storage;
  return {
    ...storage,
    async setItem(key, value) {
      await whenSplashDone();
      await storage.setItem(key, value);
    },
    ...(writeChunks && {
      async writeChunks(key: string, chunks: AsyncIterable<string>) {
        await whenSplashDone();
        await writeChunks(key, chunks);
      },
    }),
  };
}

/** Resolves in the next idle period, or right away while the app is in the background. */
function nextIdlePeriod() {
  if (
    typeof requestIdleCallback !== "function" ||
    document.visibilityState === "hidden"
  ) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve) =>
    requestIdleCallback(() => resolve(), { timeout: 1000 }),
  );
}

/** About how much JSON each slice of a sliced write carries. */
const SLICE_CHARS = 256 * 1024;

/**
 * `JSON.stringify(client)`, a few queries per slice, each slice computed in its own idle period.
 * The cache is megabytes: as one string it was a single ~250 ms task (stringify, then the bridge
 * encoding the plugin call), which held back whatever the user did right then.
 */
export async function* serializeInSlices(
  client: PersistedClient,
  sliceChars = SLICE_CHARS,
): AsyncGenerator<string> {
  const marker = "__gn_queries__";
  const [head, tail] = JSON.stringify({
    ...client,
    clientState: { ...client.clientState, queries: marker },
  }).split(`"${marker}"`);
  let slice = `${head}[`;
  const { queries } = client.clientState;
  for (let i = 0; i < queries.length; i++) {
    if (slice.length >= sliceChars) {
      yield slice;
      slice = "";
      await nextIdlePeriod();
    }
    slice += (i === 0 ? "" : ",") + JSON.stringify(queries[i]);
  }
  yield `${slice}]${tail}`;
}

interface DeferredPersisterOptions {
  /** Storage key of the cache. */
  key?: string;
  /** Write once the cache has been quiet this long. */
  quietMs?: number;
  /** Never hold a snapshot longer than this while the cache keeps changing. */
  maxWaitMs?: number;
  /**
   * Builds the cache snapshot when it is written. React Query dehydrates the whole cache on every
   * cache event before calling `persistClient` (dozens of times while a page loads), so with this
   * set its own dehydration should keep nothing ({@link SKIP_DEHYDRATION}) and the real snapshot is
   * taken here, once per write and off the navigation.
   */
  dehydrate?: () => PersistedClient["clientState"];
}

/** `dehydrateOptions` for React Query's subscription when the persister dehydrates on write. */
export const SKIP_DEHYDRATION = {
  shouldDehydrateQuery: () => false,
  shouldDehydrateMutation: () => false,
};

/**
 * React Query persister that serializes and writes only the latest snapshot, once the cache
 * settles or the app goes to the background, instead of on every throttle tick.
 *
 * Every navigation updates a handful of queries. With `createAsyncStoragePersister`'s 1 s throttle
 * the whole cache (often megabytes) was `JSON.stringify`'d on the JS thread and handed to a native
 * plugin, which decodes it on the UI thread, while the page transition was still running.
 *
 * React Query never mutates query data in place, so a snapshot can be serialized later. If the app
 * is killed before a write, only the last few seconds of cache are lost.
 */
export function createDeferredPersister(
  storage: ChunkedAsyncStorage,
  {
    key = "REACT_QUERY_OFFLINE_CACHE",
    quietMs = 4000,
    maxWaitMs = 30000,
    dehydrate,
  }: DeferredPersisterOptions = {},
): Persister & { flush: () => Promise<void> } {
  let pending: PersistedClient | undefined;
  let quietTimer: ReturnType<typeof setTimeout> | undefined;
  let maxWaitTimer: ReturnType<typeof setTimeout> | undefined;
  let writing: Promise<void> = Promise.resolve();

  const clearTimers = () => {
    clearTimeout(quietTimer);
    clearTimeout(maxWaitTimer);
    quietTimer = undefined;
    maxWaitTimer = undefined;
  };

  const flush = () => {
    clearTimers();
    const snapshot = pending;
    pending = undefined;
    if (snapshot) {
      const client = dehydrate
        ? { ...snapshot, timestamp: Date.now(), clientState: dehydrate() }
        : snapshot;
      const { writeChunks } = storage;
      writing = writing
        .then(() =>
          writeChunks
            ? writeChunks(key, serializeInSlices(client))
            : storage.setItem(key, JSON.stringify(client)),
        )
        .then(
          () => undefined,
          (error) => console.error(error),
        );
    }
    return writing;
  };

  const flushWhenIdle = () => {
    clearTimers();
    if (typeof requestIdleCallback === "function") {
      requestIdleCallback(() => void flush(), { timeout: 2000 });
    } else {
      void flush();
    }
  };

  if (typeof document !== "undefined") {
    // Android pauses the WebView in the background and may kill it afterwards.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") void flush();
    });
  }

  return {
    persistClient(client) {
      pending = client;
      clearTimeout(quietTimer);
      quietTimer = setTimeout(flushWhenIdle, quietMs);
      maxWaitTimer ??= setTimeout(flushWhenIdle, maxWaitMs);
    },
    async restoreClient() {
      await writing;
      const stored = await storage.getItem(key);
      return stored ? (JSON.parse(stored) as PersistedClient) : undefined;
    },
    async removeClient() {
      clearTimers();
      pending = undefined;
      await writing;
      await storage.removeItem(key);
    },
    flush,
  };
}

/** Queries nothing is showing are kept on disk this long after their last fetch. */
export const UNUSED_QUERY_PERSIST_MS = 1000 * 60 * 60 * 24;

/**
 * Whether a query belongs in the persisted cache: one a screen is showing, or one fetched within
 * the last day. The in-memory cache never drops queries (`gcTime: Infinity`), so without this every
 * key ever used (each library page, every game opened) stayed on disk, and the cache restored before
 * the first screen grew by megabytes.
 *
 * A query with `meta: { persist: "while-observed" }` is kept only while a screen shows it: one keyed
 * by today's date (the release calendar, ~600 KB) is never shown again once the day changes.
 */
export function shouldPersistQuery(
  query: Pick<Query, "getObserversCount" | "state" | "meta">,
  now = Date.now(),
) {
  if (query.getObserversCount() > 0) return true;
  return (
    query.meta?.persist !== "while-observed" &&
    now - query.state.dataUpdatedAt < UNUSED_QUERY_PERSIST_MS
  );
}
