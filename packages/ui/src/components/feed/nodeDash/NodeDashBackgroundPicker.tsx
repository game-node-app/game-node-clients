import {
  Button,
  FileButton,
  SegmentedControl,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { IconUpload } from "@tabler/icons-react";
import type { RecapBackdropImage } from "#@/components/wrapped/card/recapBackdropImages";
import {
  isRecapVideoSupported,
  RECAP_VIDEO_MAX_SECONDS,
} from "#@/components/wrapped/util/exportRecapVideo";
import { loadRecapPhoto } from "#@/components/wrapped/util/recapPhoto";
import { cn } from "#@/util";
import type {
  NodeDashBackground,
  NodeDashBackgroundKind,
} from "./nodeDashModel";

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";
const VIDEO_ACCEPT = "video/mp4,video/quicktime,video/webm";

export interface NodeDashBackgroundPickerProps {
  value: NodeDashBackground;
  onChange: (next: NodeDashBackground) => void;
  /** Official images of the chosen game. */
  images: RecapBackdropImage[];
  disabled?: boolean;
}

/** The game's art, a photo or a clip behind the review, as in the recap. */
export function NodeDashBackgroundPicker({
  value,
  onChange,
  images,
  disabled,
}: NodeDashBackgroundPickerProps) {
  const { t } = useTranslation();
  const kinds: NodeDashBackgroundKind[] = isRecapVideoSupported()
    ? ["art", "photo", "video"]
    : ["art", "photo"];

  const changeKind = (kind: string) => {
    if (kind === "photo") onChange({ kind, src: null });
    else if (kind === "video") onChange({ kind, file: null, url: null });
    else onChange({ kind: "art", url: null });
  };

  const pickPhoto = async (file: File) => {
    try {
      onChange({ kind: "photo", src: await loadRecapPhoto(file) });
    } catch {
      notifications.show({
        color: "red",
        message: t("feed.nodeDash.photoError"),
      });
    }
  };

  const selected = value.kind === "art" ? (value.url ?? images[0]?.url) : null;

  return (
    <Stack className={"gap-2"}>
      <Text className={"text-sm font-semibold"}>
        {t("feed.nodeDash.background")}
      </Text>
      <SegmentedControl
        value={value.kind}
        onChange={changeKind}
        disabled={disabled}
        data={kinds.map((kind) => ({
          value: kind,
          label: t(`feed.nodeDash.backgrounds.${kind}`),
        }))}
      />
      {value.kind === "art" &&
        (images.length > 0 ? (
          <div className={"flex gap-2 overflow-x-auto pb-1"}>
            {images.map((image) => (
              <UnstyledButton
                key={image.url}
                disabled={disabled}
                aria-label={t("feed.nodeDash.backgrounds.art")}
                aria-pressed={selected === image.url}
                onClick={() => onChange({ kind: "art", url: image.url })}
                className={cn(
                  "h-14 w-24 shrink-0 overflow-hidden rounded-md border-2",
                  selected === image.url
                    ? "border-brand"
                    : "border-transparent",
                )}
              >
                <img
                  src={image.thumb}
                  alt={""}
                  loading={"lazy"}
                  className={"h-full w-full object-cover"}
                />
              </UnstyledButton>
            ))}
          </div>
        ) : (
          <Text className={"text-muted text-xs"}>
            {t("feed.nodeDash.noArt")}
          </Text>
        ))}
      {value.kind !== "art" && (
        <FileButton
          accept={value.kind === "photo" ? PHOTO_ACCEPT : VIDEO_ACCEPT}
          disabled={disabled}
          onChange={(file) => {
            if (!file) return;
            if (value.kind === "photo") void pickPhoto(file);
            else {
              onChange({
                kind: "video",
                file,
                url: URL.createObjectURL(file),
              });
            }
          }}
        >
          {(props) => (
            <Button
              {...props}
              variant={"default"}
              leftSection={<IconUpload size={16} aria-hidden />}
            >
              {t(`feed.nodeDash.upload.${value.kind}`)}
            </Button>
          )}
        </FileButton>
      )}
      {value.kind === "video" && (
        <Text className={"text-muted text-xs"}>
          {t("feed.nodeDash.videoHint", { seconds: RECAP_VIDEO_MAX_SECONDS })}
        </Text>
      )}
    </Stack>
  );
}
