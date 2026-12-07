import { useState } from "react";
import {
  Badge,
  Button,
  Group,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import type { CaptureAlbumDetailDto } from "@repo/wrapper/server";
import { ApiError, CreateCaptureAlbumDto } from "@repo/wrapper/server";
import { Modal } from "#@/util";
import { useCreateAlbumMutation } from "../hooks/useCaptureMutations";

const MAX_TITLE_LENGTH = 120;
const MAX_INTRO_LENGTH = 500;

type AlbumVisibility = "public" | "followers" | "private";

const CREATE_VISIBILITY = {
  public: CreateCaptureAlbumDto.visibility.PUBLIC,
  followers: CreateCaptureAlbumDto.visibility.FOLLOWERS,
  private: CreateCaptureAlbumDto.visibility.PRIVATE,
} as const;

export interface CaptureCreateAlbumModalProps {
  opened: boolean;
  onClose: () => void;
  initialCaptureIds?: string[];
  onCreated?: (album: CaptureAlbumDetailDto) => void;
}

/**
 * Narrated album creator (W2/W2b). The optional `initialCaptureIds` seeds the
 * first chapters, which is how the "Adicionar a álbum › Novo álbum" flow works.
 */
export function CaptureCreateAlbumModal({
  opened,
  onClose,
  initialCaptureIds,
  onCreated,
}: CaptureCreateAlbumModalProps) {
  const { t } = useTranslation();
  const createAlbum = useCreateAlbumMutation();

  const [title, setTitle] = useState("");
  const [intro, setIntro] = useState("");
  const [visibility, setVisibility] = useState<AlbumVisibility>("public");

  const reset = () => {
    setTitle("");
    setIntro("");
    setVisibility("public");
  };

  const close = () => {
    if (createAlbum.isPending) return;

    reset();
    onClose();
  };

  const canSubmit = title.trim().length > 0 && !createAlbum.isPending;

  const submit = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const trimmedIntro = intro.trim();

    createAlbum.mutate(
      {
        title: trimmedTitle,
        intro: trimmedIntro.length > 0 ? trimmedIntro : undefined,
        visibility: CREATE_VISIBILITY[visibility],
        captureIds:
          initialCaptureIds && initialCaptureIds.length > 0
            ? initialCaptureIds
            : undefined,
      },
      {
        onSuccess: (album) => {
          notifications.show({
            message: t("captures.albums.created"),
          });
          reset();
          onCreated?.(album);
          onClose();
        },
        onError: (error) => {
          if (error instanceof ApiError && error.status === 403) {
            notifications.show({
              color: "yellow",
              message: t("captures.albums.freeLimitReached"),
            });
          }
        },
      },
    );
  };

  return (
    <Modal
      opened={opened}
      onClose={close}
      title={t("captures.albums.createTitle")}
      centered
    >
      <Stack gap={"sm"}>
        {initialCaptureIds && initialCaptureIds.length > 0 && (
          <Badge color={"brand"} variant={"light"} size={"sm"}>
            {t("captures.gallery.capturesCount", {
              count: initialCaptureIds.length,
            })}
          </Badge>
        )}

        <TextInput
          label={t("captures.albums.titleLabel")}
          placeholder={t("captures.albums.titlePlaceholder")}
          value={title}
          maxLength={MAX_TITLE_LENGTH}
          withAsterisk
          required
          onChange={(event) => setTitle(event.currentTarget.value)}
        />

        <Stack gap={4}>
          <Textarea
            label={t("captures.albums.introLabel")}
            placeholder={t("captures.albums.introPlaceholder")}
            value={intro}
            maxLength={MAX_INTRO_LENGTH}
            autosize
            minRows={3}
            maxRows={6}
            onChange={(event) => setIntro(event.currentTarget.value)}
          />
          <Text size={"xs"} className={"text-right text-muted"}>
            {intro.length}/{MAX_INTRO_LENGTH}
          </Text>
        </Stack>

        <Stack gap={6}>
          <Text size={"sm"} className={"font-medium text-foreground"}>
            {t("captures.visibility.label")}
          </Text>
          <SegmentedControl
            fullWidth
            size={"xs"}
            value={visibility}
            onChange={(value) => setVisibility(value as AlbumVisibility)}
            data={[
              {
                value: "public",
                label: t("captures.visibility.public"),
              },
              {
                value: "followers",
                label: t("captures.visibility.followers"),
              },
              {
                value: "private",
                label: t("captures.visibility.private"),
              },
            ]}
          />
        </Stack>

        <Group justify={"flex-end"} gap={"xs"} mt={"xs"}>
          <Button
            variant={"default"}
            onClick={close}
            disabled={createAlbum.isPending}
          >
            {t("captures.common.cancel")}
          </Button>
          <Button
            color={"brand"}
            onClick={submit}
            loading={createAlbum.isPending}
            disabled={!canSubmit}
          >
            {t("actions.create")}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
