import { blobToBase64 } from "@/util/imageUtils.ts";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { downloadFile } from "@repo/ui";

/** Inside the camera folder, so gallery apps list what was saved. */
const GALLERY_FOLDER = "DCIM/GameNode";

/**
 * Saves a generated image or clip. A native build has no browser download, so
 * the file goes to the gallery and the caller is told (`true`) to confirm it;
 * on the web the usual `<a download>` runs and the browser announces it.
 */
export async function saveGeneratedFile(file: File): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    downloadFile(file);
    return false;
  }

  const base64 = await blobToBase64(file);
  await Filesystem.writeFile({
    path: `${GALLERY_FOLDER}/${file.name}`,
    data: base64,
    directory: Directory.ExternalStorage,
    recursive: true,
  });
  return true;
}
