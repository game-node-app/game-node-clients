import {
  type CaptureShowcaseResponseDto,
  UpdateShowcaseDto,
} from "@repo/wrapper/server";

/**
 * The showcase update replaces the whole showcase, so a single change (unpin a
 * capture, clear the cover) has to resend everything else as it is.
 */
export function toShowcaseUpdate(
  showcase: CaptureShowcaseResponseDto,
  patch: Partial<UpdateShowcaseDto> = {},
): UpdateShowcaseDto {
  return {
    layout: showcase.layout as unknown as UpdateShowcaseDto.layout,
    slots: showcase.slots.map((slot) => ({
      captureId: slot.capture.id,
      crop: slot.crop,
    })),
    coverCaptureId: showcase.coverCapture?.id ?? null,
    heroUsesAsCover: showcase.heroUsesAsCover,
    dailyRotation: showcase.dailyRotation,
    heroCaptionOverride: showcase.heroCaptionOverride ?? null,
    ...patch,
  };
}

/**
 * Removes the profile cover. The update gives the featured capture precedence
 * while `heroUsesAsCover` is on, so that switch goes off too; otherwise the
 * featured capture would come straight back as the cover.
 */
export function toClearedCoverUpdate(
  showcase: CaptureShowcaseResponseDto,
): UpdateShowcaseDto {
  return toShowcaseUpdate(showcase, {
    coverCaptureId: null,
    heroUsesAsCover: false,
  });
}
