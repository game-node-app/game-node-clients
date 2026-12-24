import { useViewportHeight } from "#@/components/general/hooks/useViewportHeight";
import {
  getRecapPreviewMaxHeight,
  getRecapPreviewScale,
  RECAP_CARD_FORMATS,
  type RecapCardFormat,
} from "#@/components/wrapped/card/recapCardFormats";
import { cn } from "#@/util";
import { useElementSize, useMergedRef } from "@mantine/hooks";
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PropsWithChildren,
  type RefObject,
} from "react";

interface Props extends PropsWithChildren {
  format: RecapCardFormat;
  /**
   * Points at the native-size card. It sits inside the scaled wrapper but is
   * not scaled itself, so exporting it yields the full-size image.
   */
  cardRef: RefObject<HTMLDivElement | null>;
  /** Fixed preview scale cap; when omitted, fits container width and maxHeight. */
  scale?: number;
  frameClassName?: string;
  frameStyle?: CSSProperties;
  testId?: string;
  /** Overrides the height the preview may take (compact layouts fit the card in one screen). */
  maxHeight?: number;
}

/**
 * Shows the card scaled down to fit the page while keeping the card itself at
 * its native pixel size, which is what gets exported.
 */
export function RecapCardPreview({
  format,
  cardRef,
  scale: scaleOverride,
  frameClassName,
  frameStyle,
  testId = "recap-card",
  maxHeight: maxHeightOverride,
  children,
}: Props) {
  const { ref, width: observedWidth } = useElementSize();
  // The observer only answers after the first paint; reading the width before
  // it gives the frame its final size from the start.
  const containerRef = useRef<HTMLDivElement>(null);
  const [mountWidth, setMountWidth] = useState(0);
  useLayoutEffect(() => {
    setMountWidth(containerRef.current?.clientWidth ?? 0);
  }, []);
  const mergedRef = useMergedRef(ref, containerRef);
  const width = observedWidth || mountWidth;
  const viewportHeight = useViewportHeight();
  const size = RECAP_CARD_FORMATS[format];
  const maxHeight =
    maxHeightOverride ?? getRecapPreviewMaxHeight(viewportHeight);
  const scale =
    scaleOverride != null
      ? width > 0
        ? Math.min(scaleOverride, width / size.width)
        : scaleOverride
      : getRecapPreviewScale(width, format, maxHeight);

  return (
    <div ref={mergedRef} className={"w-full flex justify-center"}>
      <div
        className={cn("shrink-0 overflow-hidden rounded-md", frameClassName)}
        style={{
          width: size.width * scale,
          height: size.height * scale,
          ...frameStyle,
        }}
      >
        <div
          style={{
            width: size.width,
            height: size.height,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          <div
            ref={cardRef}
            data-testid={testId}
            style={{ width: size.width, height: size.height }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
