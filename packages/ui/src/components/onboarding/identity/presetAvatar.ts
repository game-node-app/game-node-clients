import { createImage } from "#@/util";

/** Side of the square avatar the preset produces, in pixels. */
export const PRESET_AVATAR_SIZE = 512;

export type AvatarPresetId =
  | "initialOrange"
  | "initialBlue"
  | "ghost"
  | "robot"
  | "cat";

export interface AvatarPreset {
  id: AvatarPresetId;
  /** Artwork as a data URL: the same image is previewed and uploaded. */
  url: string;
}

// theme-exempt: preset avatar artwork; the uploaded square looks the same in every theme.
const INITIAL_BACKGROUNDS = {
  initialOrange: "#c93a12",
  initialBlue: "#2f62d9",
};

/* The characters, on a 100x100 board and kept inside its inscribed circle. */
const CHARACTERS = {
  // theme-exempt: preset avatar artwork.
  ghost: `<rect width="100" height="100" fill="#6a4be0"/><path d="M27 80V49a23 23 0 0 1 46 0v31l-7.7-7-7.6 7-7.7-7-7.7 7-7.6-7z" fill="#ffffff"/><circle cx="42" cy="49" r="4.5" fill="#2a1c66"/><circle cx="58" cy="49" r="4.5" fill="#2a1c66"/>`,
  // theme-exempt: preset avatar artwork.
  robot: `<rect width="100" height="100" fill="#0b7d4e"/><path d="M50 34V22" stroke="#ffffff" stroke-width="5"/><circle cx="50" cy="20" r="5" fill="#ffd166"/><path d="M20 48v14M80 48v14" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/><rect x="26" y="33" width="48" height="43" rx="11" fill="#ffffff"/><circle cx="40" cy="51" r="5.5" fill="#064a2e"/><circle cx="60" cy="51" r="5.5" fill="#064a2e"/><path d="M41 65h18" stroke="#064a2e" stroke-width="4.5" stroke-linecap="round"/>`,
  // theme-exempt: preset avatar artwork.
  cat: `<rect width="100" height="100" fill="#eeb13c"/><path d="M25 25l17 12h16l17-12v31a25 22 0 0 1-50 0z" fill="#33241a"/><circle cx="40" cy="53" r="4.5" fill="#ffe1a8"/><circle cx="60" cy="53" r="4.5" fill="#ffe1a8"/><path d="M46 62h8l-4 5z" fill="#ff9d8a"/>`,
};

/** First letter or digit of the username, or null while there is none. */
export function getAvatarInitial(username: string): string | null {
  return username.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() ?? null;
}

function toDataUrl(content: string): string {
  // Explicit sides: some browsers refuse to draw an unsized SVG on a canvas.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${PRESET_AVATAR_SIZE}" height="${PRESET_AVATAR_SIZE}">${content}</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function renderInitial(initial: string, background: string): string {
  // theme-exempt: ink of the standalone avatar artwork, not UI text.
  return `<rect width="100" height="100" fill="${background}"/><text x="50" y="68" text-anchor="middle" font-family="Roboto, system-ui, sans-serif" font-size="50" font-weight="700" fill="#ffffff">${initial}</text>`;
}

/** Ready-made avatars: the viewer's initial in two colors and three characters. */
export function getAvatarPresets(username: string): AvatarPreset[] {
  const initial = getAvatarInitial(username);
  const initials: AvatarPreset[] = initial
    ? (["initialOrange", "initialBlue"] as const).map((id) => ({
        id,
        url: toDataUrl(renderInitial(initial, INITIAL_BACKGROUNDS[id])),
      }))
    : [];
  const characters = (["ghost", "robot", "cat"] as const).map((id) => ({
    id,
    url: toDataUrl(CHARACTERS[id]),
  }));

  return [...initials, ...characters];
}

/**
 * Uploadable JPEG of a preset. It goes to the same avatar endpoint the uploader
 * uses, so the profile keeps one kind of image.
 */
export async function createPresetAvatarFile(url: string): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = PRESET_AVATAR_SIZE;
  canvas.height = PRESET_AVATAR_SIZE;
  const context = canvas.getContext("2d");
  const image = await createImage(url);

  context?.drawImage(image, 0, 0, PRESET_AVATAR_SIZE, PRESET_AVATAR_SIZE);

  const blob = context
    ? await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.92);
      })
    : null;

  if (!blob) throw new Error("Could not render the avatar preset.");

  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}
