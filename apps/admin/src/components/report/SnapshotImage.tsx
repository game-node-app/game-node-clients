"use client";

import { useState } from "react";
import { Image } from "@mantine/core";
import { IconPhotoOff } from "@tabler/icons-react";

interface Props {
  src: string;
  width?: number;
  height?: number;
}

/**
 * Snapshot image that falls back to a placeholder when the stored file is gone.
 */
export const SnapshotImage = ({ src, width = 160, height = 128 }: Props) => {
  const [failed, setFailed] = useState(false);
  const compact = width < 80;

  if (failed) {
    return (
      <div
        role="img"
        aria-label="Image unavailable"
        style={{ width, height }}
        className={
          "flex items-center justify-center rounded-sm border border-line bg-paper-3 text-dimmed"
        }
      >
        {compact ? (
          <IconPhotoOff size={18} />
        ) : (
          <span className={"p-2 text-center text-xs"}>Image unavailable</span>
        )}
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={""}
      w={width}
      h={height}
      fit={"cover"}
      radius={"sm"}
      className={"bg-paper-3"}
      onError={() => setFailed(true)}
    />
  );
};
