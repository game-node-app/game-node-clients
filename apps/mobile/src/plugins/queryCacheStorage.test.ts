import { beforeEach, describe, expect, it, vi } from "vitest";

const files = new Map<string, string>();

// Hands back the iOS implementation, as Capacitor does where no native plugin exists.
vi.mock("@capacitor/core", () => ({
  registerPlugin: (_name: string, implementations: { ios: unknown }) =>
    implementations.ios,
}));

vi.mock("@capacitor/filesystem", () => {
  const read = (path: string) => {
    const data = files.get(path);
    if (data === undefined)
      throw Object.assign(new Error("File does not exist"), {
        code: "OS-PLUG-FILE-0008",
      });
    return data;
  };
  return {
    Directory: { Data: "DATA" },
    Encoding: { UTF8: "utf8" },
    Filesystem: {
      readFile: vi.fn(async ({ path }: { path: string }) => ({
        data: read(path),
      })),
      writeFile: vi.fn(
        async ({ path, data }: { path: string; data: string }) => {
          files.set(path, data);
        },
      ),
      deleteFile: vi.fn(async ({ path }: { path: string }) => {
        read(path);
        files.delete(path);
      }),
    },
  };
});

const { Filesystem } = await import("@capacitor/filesystem");
const { QueryCacheStorage } = await import("./queryCacheStorage");

describe("iOS query cache storage", () => {
  beforeEach(() => files.clear());

  it("reads a missing file as null", async () => {
    await expect(QueryCacheStorage.get({ name: "a.json" })).resolves.toEqual({
      value: null,
    });
  });

  it("stores, reads and removes a file under query-cache", async () => {
    await QueryCacheStorage.set({ name: "a.json", value: "{}" });
    expect(files.get("query-cache/a.json")).toBe("{}");
    await expect(QueryCacheStorage.get({ name: "a.json" })).resolves.toEqual({
      value: "{}",
    });

    await QueryCacheStorage.remove({ name: "a.json" });
    expect(files.size).toBe(0);
  });

  it("removes a missing file without an error", async () => {
    await expect(
      QueryCacheStorage.remove({ name: "a.json" }),
    ).resolves.toBeUndefined();
  });

  it("reports a failure that is not a missing file", async () => {
    const failure = Object.assign(new Error("I/O error"), {
      code: "OS-PLUG-FILE-0013",
    });
    vi.mocked(Filesystem.readFile).mockRejectedValueOnce(failure);
    vi.mocked(Filesystem.deleteFile).mockRejectedValueOnce(failure);

    await expect(QueryCacheStorage.get({ name: "a.json" })).rejects.toBe(
      failure,
    );
    await expect(QueryCacheStorage.remove({ name: "a.json" })).rejects.toBe(
      failure,
    );
  });
});
