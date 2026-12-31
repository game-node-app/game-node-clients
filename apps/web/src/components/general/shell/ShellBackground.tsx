import { CoverSkyline } from "@repo/ui";

/**
 * Decorative page background for every page inside the app shell: a soft brand glow at the bottom and
 * a dot grid on the gutters, and faint trending game covers rising from the bottom.
 * It is fixed to the viewport so it covers the area outside that column.
 */
const ShellBackground = () => (
  <div aria-hidden className={"pointer-events-none fixed inset-0 -z-10"}>
    <div
      className={
        "absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_100%,color-mix(in_srgb,var(--gn-brand)_14%,transparent),transparent)]"
      }
    />
    <div
      className={
        "absolute inset-0 bg-[radial-gradient(color-mix(in_srgb,var(--gn-brand)_30%,transparent)_1.5px,transparent_1.5px)] bg-[length:24px_24px] [mask-image:radial-gradient(ellipse_at_center,transparent_30%,var(--gn-brand)_90%)]"
      }
    />
    <CoverSkyline />
  </div>
);

export { ShellBackground };
