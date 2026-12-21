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

const exists = (name: string) =>
  Filesystem.stat(file(name)).then(
    () => true,
    () => false,
  );

/** iOS has no native plugin yet: the same files, through `@capacitor/filesystem`. */
const iosStorage: QueryCacheStoragePlugin = {
  async get({ name }) {
    if (!(await exists(name))) return { value: null };
    const { data } = await Filesystem.readFile({
      ...file(name),
      encoding: Encoding.UTF8,
    });
    return { value: data as string };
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
    if (await exists(name)) await Filesystem.deleteFile(file(name));
  },
};

export const QueryCacheStorage = registerPlugin<QueryCacheStoragePlugin>(
  "QueryCacheStorage",
  { ios: iosStorage },
);
