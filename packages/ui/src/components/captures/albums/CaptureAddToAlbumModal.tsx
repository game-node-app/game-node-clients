import { useState } from "react";
import { Badge, Button, Group, Loader, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlbum, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureAlbumSummaryDto } from "@repo/wrapper/server";
import { cn, Modal } from "#@/util";
import { useUserCaptureAlbums } from "../hooks/useUserCaptureAlbums";
import { useAddAlbumItemsMutation } from "../hooks/useCaptureMutations";
import {
  formatCompactCount,
  getCaptureImageUrl,
} from "../util/captureConstants";
import { CaptureCreateAlbumModal } from "./CaptureCreateAlbumModal";

const VISIBILITY_LABEL_KEYS = {
  public: "captures.visibility.public",
  followers: "captures.visibility.followers",
  private: "captures.visibility.private",
} as const;

export interface CaptureAddToAlbumModalProps {
  opened: boolean;
  onClose: () => void;
  userId: string;
  captureIds: string[];
  onAdded?: () => void;
}

function albumSubtitle(album: CaptureAlbumSummaryDto): string {
  const year = album.earliestYear != null ? String(album.earliestYear) : null;

  return [album.primaryGameName ?? year].filter(Boolean).join(" · ");
}

/**
 * Album picker of the gallery bulk bar. Lists the owner's albums, adds the
 * selected captures to one of them, and can create a new album already seeded
 * with those captures (W2).
 */
export function CaptureAddToAlbumModal({
  opened,
  onClose,
  userId,
  captureIds,
  onAdded,
}: CaptureAddToAlbumModalProps) {
  const { t } = useTranslation();
  const albumsQuery = useUserCaptureAlbums(userId, { enabled: opened });
  const addItems = useAddAlbumItemsMutation();

  const [createOpened, setCreateOpened] = useState(false);
  const [pendingAlbumId, setPendingAlbumId] = useState<string | null>(null);

  const albums = albumsQuery.data ?? [];

  const close = () => {
    if (addItems.isPending) return;

    setPendingAlbumId(null);
    setCreateOpened(false);
    onClose();
  };

  const addToAlbum = (albumId: string) => {
    if (captureIds.length === 0 || addItems.isPending) return;

    setPendingAlbumId(albumId);
    addItems.mutate(
      {
        albumId,
        items: {
          captureIds,
        },
      },
      {
        onSuccess: () => {
          notifications.show({ message: t("captures.albums.updated") });
          setPendingAlbumId(null);
          onAdded?.();
          onClose();
        },
        onError: () => setPendingAlbumId(null),
      },
    );
  };

  const handleCreated = () => {
    setCreateOpened(false);
    onAdded?.();
    onClose();
  };

  return (
    <>
      <Modal
        opened={opened}
        onClose={close}
        title={t("captures.gallery.bulkAddToAlbum")}
        centered
      >
        <Stack gap={"sm"}>
          <Button
            variant={"light"}
            color={"brand"}
            leftSection={<IconPlus size={16} />}
            onClick={() => setCreateOpened(true)}
            fullWidth
          >
            {t("captures.gallery.newAlbum")}
          </Button>

          {albumsQuery.isPending && opened ? (
            <Group justify={"center"} py={"md"}>
              <Loader size={"sm"} />
            </Group>
          ) : albums.length === 0 ? (
            <Text size={"sm"} className={"py-4 text-center text-muted"}>
              {t("captures.albums.emptyChapters")}
            </Text>
          ) : (
            <Stack gap={6}>
              {albums.map((album) => {
                const cover =
                  album.coverImages.find(Boolean) ??
                  album.coverCapture?.imageUrl;
                const coverUrl = getCaptureImageUrl(cover);
                const isPending = pendingAlbumId === album.id;

                return (
                  <button
                    key={album.id}
                    type={"button"}
                    disabled={addItems.isPending}
                    onClick={() => addToAlbum(album.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md border border-line bg-paper-1 p-2 text-left transition-colors",
                      "hover:border-line-strong hover:bg-paper-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                      "disabled:cursor-wait disabled:opacity-70",
                    )}
                  >
                    <span
                      className={
                        "bg-paper-3 relative block h-12 w-20 shrink-0 overflow-hidden rounded-md"
                      }
                    >
                      {coverUrl ? (
                        <img
                          src={coverUrl}
                          alt={album.title}
                          loading={"lazy"}
                          className={"h-full w-full object-cover"}
                        />
                      ) : (
                        <span
                          className={
                            "text-muted grid h-full w-full place-items-center"
                          }
                        >
                          <IconAlbum size={18} aria-hidden />
                        </span>
                      )}
                    </span>

                    <span className={"min-w-0 flex-1"}>
                      <span
                        className={
                          "block truncate text-sm font-semibold text-foreground"
                        }
                      >
                        {album.title}
                      </span>
                      <span className={"text-muted block truncate text-xs"}>
                        {t("captures.gallery.capturesCount", {
                          count: album.itemCount,
                        })}
                        {albumSubtitle(album)
                          ? ` · ${albumSubtitle(album)}`
                          : ""}
                      </span>
                    </span>

                    <Group gap={6} wrap={"nowrap"} className={"shrink-0"}>
                      <Badge color={"gray"} variant={"light"} size={"xs"}>
                        {t(VISIBILITY_LABEL_KEYS[album.visibility])}
                      </Badge>
                      {isPending ? (
                        <Loader size={16} />
                      ) : (
                        <Text size={"xs"} className={"tabular-nums text-muted"}>
                          {formatCompactCount(album.itemCount)}
                        </Text>
                      )}
                    </Group>
                  </button>
                );
              })}
            </Stack>
          )}
        </Stack>
      </Modal>

      <CaptureCreateAlbumModal
        opened={createOpened}
        onClose={() => setCreateOpened(false)}
        initialCaptureIds={captureIds}
        onCreated={handleCreated}
      />
    </>
  );
}
