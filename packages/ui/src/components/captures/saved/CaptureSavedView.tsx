import { useEffect, useMemo, useState } from "react";
import { Button, Group, Skeleton, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconArrowLeft,
  IconBookmark,
  IconLock,
  IconPhotoScan,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { SimpleInfiniteLoader } from "#@/components/feed/SimpleInfiniteLoader";
import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { Link, useRouter } from "#@/util";
import { useToggleCaptureSaveMutation } from "../hooks/useCaptureMutations";
import { useSavedCaptures } from "../hooks/useSavedCaptures";
import { SavedCaptureCard } from "./SavedCaptureCard";

/** Start fetching the next page roughly one viewport before the end of the grid. */
const SAVED_PREFETCH_MARGIN = "0px 0px 100% 0px";
const SKELETON_COUNT = 6;
const GRID_CLASS =
  "grid grid-cols-2 gap-2 max-sm:-mx-4 max-sm:px-2 sm:gap-4 md:grid-cols-3";

interface RemovedFromSavedToastProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

function RemovedFromSavedToast({
  message,
  actionLabel,
  onAction,
}: RemovedFromSavedToastProps) {
  return (
    <Group gap={"xs"} wrap={"nowrap"}>
      <Text size={"sm"}>{message}</Text>
      <Button variant={"subtle"} size={"compact-sm"} onClick={onAction}>
        {actionLabel}
      </Button>
    </Group>
  );
}

function SavedCardSkeleton() {
  return (
    <div className={"bg-paper-2 border-line overflow-hidden rounded-md border"}>
      <Skeleton className={"aspect-video w-full"} radius={0} />
      <div className={"flex items-center gap-2 p-2"}>
        <Skeleton circle height={24} width={24} />
        <div className={"flex min-w-0 flex-1 flex-col gap-1.5"}>
          <Skeleton height={12} width={"60%"} radius={"xl"} />
          <Skeleton height={10} width={"40%"} radius={"xl"} />
        </div>
        <Skeleton circle height={28} width={28} />
      </div>
    </div>
  );
}

export interface CaptureSavedViewProps {
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  /** The mobile page shows the title in `AppPage`; web renders it here. */
  showTitle?: boolean;
  /**
   * Back link to the feed (`/explore`) above the header. Defaults to true; the mobile
   * page already has an `AppPage` back button.
   */
  showBackLink?: boolean;
}

/**
 * Private saved-captures screen (web `/captures/saved` and mobile): the
 * viewer's bookmarks, newest save first, with the author attribution always
 * visible. Unsaving removes the card optimistically and offers an Undo.
 */
export function CaptureSavedView({
  onOpenViewer,
  showTitle = true,
  showBackLink = true,
}: CaptureSavedViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const saved = useSavedCaptures();
  const unsaveMutation = useToggleCaptureSaveMutation();
  const undoMutation = useToggleCaptureSaveMutation({ notifyOnSave: false });

  const captures = useMemo(
    () => saved.data?.pages.flatMap((page) => page.data) ?? [],
    [saved.data],
  );

  const capturesKey = useMemo(
    () => captures.map((capture) => capture.id).join(","),
    [captures],
  );

  // Mount the sentinel one frame after the cards lay out so its first
  // measurement sees the real grid height instead of chaining pages early.
  const [preparedKey, setPreparedKey] = useState<string | null>(null);
  useEffect(() => {
    if (!capturesKey) return;
    const frame = requestAnimationFrame(() => setPreparedKey(capturesKey));
    return () => cancelAnimationFrame(frame);
  }, [capturesKey]);
  const loaderReady = !!capturesKey && preparedKey === capturesKey;

  const openViewer = (capture: CaptureResponseDto) => {
    const index = captures.findIndex((entry) => entry.id === capture.id);
    onOpenViewer(captures, Math.max(index, 0), t("captures.saved.title"));
  };

  const unsave = (capture: CaptureResponseDto) => {
    unsaveMutation.mutate(
      { captureId: capture.id, saved: false },
      {
        onSuccess: () => {
          const notificationId = notifications.show({
            message: (
              <RemovedFromSavedToast
                message={t("captures.saved.removedToast")}
                actionLabel={t("captures.saved.undo")}
                onAction={() => {
                  notifications.hide(notificationId);
                  undoMutation.mutate({ captureId: capture.id, saved: true });
                }}
              />
            ),
          });
        },
      },
    );
  };

  return (
    <section
      className={"flex w-full min-w-0 flex-col gap-4"}
      data-slot="capture-saved-view"
    >
      <div className={"flex flex-col gap-2"}>
        {showBackLink && (
          <Link
            href={"/explore"}
            className={
              "text-muted hover:text-foreground inline-flex w-fit items-center gap-1.5 text-sm transition-colors"
            }
          >
            <IconArrowLeft size={16} aria-hidden />
            {t("captures.saved.back")}
          </Link>
        )}
        {showTitle && (
          <h1
            className={"text-foreground m-0 text-xl font-semibold sm:text-2xl"}
          >
            {t("captures.saved.title")}
          </h1>
        )}
        <p className={"text-muted m-0 flex items-center gap-1.5 text-sm"}>
          <IconLock size={14} aria-hidden />
          {t("captures.saved.privacyNote")}
        </p>
      </div>

      {saved.isLoading ? (
        <div className={GRID_CLASS}>
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <SavedCardSkeleton key={index} />
          ))}
        </div>
      ) : saved.isError && captures.length === 0 ? (
        <ListEmptyState
          icon={<IconPhotoScan size={28} stroke={1.5} aria-hidden />}
          title={t("common.error")}
          action={
            <Button
              variant={"default"}
              size={"sm"}
              onClick={() => void saved.refetch()}
            >
              {t("actions.retry")}
            </Button>
          }
        />
      ) : captures.length === 0 ? (
        <ListEmptyState
          icon={<IconBookmark size={28} stroke={1.5} aria-hidden />}
          title={t("captures.saved.emptyTitle")}
          description={t("captures.saved.emptyDescription")}
          action={
            <Button
              color={"brand"}
              leftSection={<IconPhotoScan size={16} aria-hidden />}
              onClick={() => void router.push("/explore")}
            >
              {t("captures.saved.emptyAction")}
            </Button>
          }
        />
      ) : (
        <div className={GRID_CLASS}>
          {captures.map((capture) => (
            <SavedCaptureCard
              key={capture.id}
              capture={capture}
              onOpen={openViewer}
              onSaveToggle={unsave}
            />
          ))}
        </div>
      )}

      {captures.length > 0 &&
        (saved.isFetchNextPageError ? (
          <div className={"flex justify-center py-2"}>
            <Button
              variant={"default"}
              size={"sm"}
              loading={saved.isFetchingNextPage}
              onClick={() => void saved.fetchNextPage()}
            >
              {t("actions.retry")}
            </Button>
          </div>
        ) : (
          loaderReady &&
          (saved.hasNextPage || saved.isFetchingNextPage) && (
            <SimpleInfiniteLoader
              key={capturesKey}
              rootMargin={SAVED_PREFETCH_MARGIN}
              hasNextPage={Boolean(saved.hasNextPage)}
              isFetching={saved.isFetchingNextPage}
              fetchNextPage={async () => {
                if (saved.isFetchingNextPage) return;
                await saved.fetchNextPage();
              }}
            />
          )
        ))}
    </section>
  );
}
