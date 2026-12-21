/**
 * Non-destructive photo adjustments of the capture editor. Every value is a
 * plain number so the whole edit serializes as JSON and can be reopened later.
 * Ranges are −100…100 except `sharpen` (0…100); `0` is always "no change".
 */
export const CAPTURE_EDIT_KEYS = [
  "exposure",
  "contrast",
  "highlights",
  "shadows",
  "whites",
  "blacks",
  "temperature",
  "tint",
  "vibrance",
  "saturation",
  "sharpen",
  "vignette",
] as const;

export type CaptureEditKey = (typeof CAPTURE_EDIT_KEYS)[number];
export type CaptureEditParams = Record<CaptureEditKey, number>;

export const DEFAULT_CAPTURE_EDIT: Readonly<CaptureEditParams> = {
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  temperature: 0,
  tint: 0,
  vibrance: 0,
  saturation: 0,
  sharpen: 0,
  vignette: 0,
};

export const CAPTURE_EDIT_GROUPS: ReadonlyArray<{
  id: "light" | "color" | "detail";
  keys: readonly CaptureEditKey[];
}> = [
  {
    id: "light",
    keys: ["exposure", "contrast", "highlights", "shadows", "whites", "blacks"],
  },
  { id: "color", keys: ["temperature", "tint", "vibrance", "saturation"] },
  { id: "detail", keys: ["sharpen", "vignette"] },
];

export function getCaptureEditRange(key: CaptureEditKey): [number, number] {
  return key === "sharpen" ? [0, 100] : [-100, 100];
}

export interface CaptureEditPreset {
  id:
    | "original"
    | "vivid"
    | "cinematic"
    | "warm"
    | "cool"
    | "faded"
    | "noir"
    | "crisp";
  params: Partial<CaptureEditParams>;
}

export const CAPTURE_EDIT_PRESETS: readonly CaptureEditPreset[] = [
  { id: "original", params: {} },
  {
    id: "vivid",
    params: { contrast: 18, vibrance: 45, saturation: 12, sharpen: 20 },
  },
  {
    id: "cinematic",
    params: {
      contrast: 28,
      highlights: -25,
      shadows: 12,
      temperature: -12,
      tint: 6,
      saturation: -10,
      vignette: -35,
    },
  },
  {
    id: "warm",
    params: { temperature: 32, exposure: 6, vibrance: 20, shadows: 10 },
  },
  { id: "cool", params: { temperature: -32, tint: -4, contrast: 8 } },
  {
    id: "faded",
    params: { blacks: 38, contrast: -18, saturation: -18, highlights: -10 },
  },
  {
    id: "noir",
    params: { saturation: -100, contrast: 30, blacks: -12, vignette: -30 },
  },
  { id: "crisp", params: { sharpen: 60, contrast: 12, whites: 14, blacks: -10 } },
];

export function withCapturePreset(
  preset: CaptureEditPreset,
): CaptureEditParams {
  return { ...DEFAULT_CAPTURE_EDIT, ...preset.params };
}

export function clampCaptureEditValue(
  key: CaptureEditKey,
  value: number,
): number {
  const [min, max] = getCaptureEditRange(key);
  if (!Number.isFinite(value)) return 0;

  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Coerces unknown stored JSON into valid params (missing keys become 0). */
export function normalizeCaptureEdit(value: unknown): CaptureEditParams {
  const source =
    value != null && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const next = { ...DEFAULT_CAPTURE_EDIT };

  for (const key of CAPTURE_EDIT_KEYS) {
    const raw = source[key];
    if (typeof raw === "number") next[key] = clampCaptureEditValue(key, raw);
  }

  return next;
}

export function isCaptureEditIdentity(params: CaptureEditParams): boolean {
  return CAPTURE_EDIT_KEYS.every((key) => params[key] === 0);
}

export function areCaptureEditsEqual(
  a: CaptureEditParams,
  b: CaptureEditParams,
): boolean {
  return CAPTURE_EDIT_KEYS.every((key) => a[key] === b[key]);
}
