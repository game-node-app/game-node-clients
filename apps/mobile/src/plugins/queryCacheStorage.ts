import { registerPlugin } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";

/**
 * File storage for the persisted React Query cache (Android `QueryCacheStoragePlugin`).
 * `name` is a plain file name. The Android plugin does all work off the UI thread.
 */
export interface QueryCacheStoragePlugin {
  get(options: { name: string }): Promise<{ value: string | null }>;
  set(options: { name: string; value: string }): Promise<void>;
  remove(options: { name: string }): Promise<void>;
}

const file = (name: string) => ({
  directory: Directory.Data,
  path: `query-cache/${name}`,
});

/** `@capacitor/filesystem`'s iOS code for a path that does not exist. */
const NOT_FOUND = "OS-PLUG-FILE-0008";

/** A missing file is an expected case; any other failure must reach the caller. */
const rethrowUnlessMissing = (error: unknown) => {
  if ((error as { code?: string }).code !== NOT_FOUND) throw error;
};

/** iOS has no native plugin yet: the same files, through `@capacitor/filesystem`. */
const iosStorage: QueryCacheStoragePlugin = {
  async get({ name }) {
    try {
      const { data } = await Filesystem.readFile({
        ...file(name),
        encoding: Encoding.UTF8,
      });
      return { value: data as string };
    } catch (error) {
      rethrowUnlessMissing(error);
      return { value: null };
    }
  },
  async set({ name, value }) {
    await Filesystem.writeFile({
      ...file(name),
      data: value,
      encoding: Encoding.UTF8,
      recursive: true,
    });
  },
  async remove({ name }) {
    await Filesystem.deleteFile(file(name)).catch(rethrowUnlessMissing);
  },
};

export const QueryCacheStorage = registerPlugin<QueryCacheStoragePlugin>(
  "QueryCacheStorage",
  { ios: iosStorage },
);
