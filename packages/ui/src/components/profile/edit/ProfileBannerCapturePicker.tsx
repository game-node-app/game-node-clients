import { useMemo, useState } from "react";
import { Button, Skeleton, Stack, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconSearch } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { useUserCaptures } from "#@/components/captures/hooks/useUserCaptures";
import { CaptureTile } from "#@/components/captures/primitives/CaptureTile";

export interface ProfileBannerCapturePickerProps {
  userId: string;
  selectedCaptureId: string | null;
  onSelect: (capture: CaptureResponseDto) => void;
}

/**
 * Single-select capture grid used by the banner editor. The search runs on the
 * API so older captures stay reachable without loading the whole gallery, and
 * a failed refresh keeps the already loaded tiles usable.
 */
export function ProfileBannerCapturePicker({
  userId,
  selectedCaptureId,
  onSelect,
}: ProfileBannerCapturePickerProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const capturesQuery = useUserCaptures({
    userId,
    search: debouncedSearch,
    limit: 60,
  });

  const captures = useMemo(
    () => capturesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [capturesQuery.data],
  );

  if (capturesQuery.isPending) {
    return (
      <div
        className={
          "grid max-h-[45vh] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3"
        }
      >
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className={"aspect-video rounded-md"} />
        ))}
      </div>
    );
  }

  if (capturesQuery.isError && captures.length === 0) {
    return (
      <Stack gap={"xs"} align={"flex-start"}>
        <Text size={"sm"} c={"dimmed"}>
          {t("common.error")}
        </Text>
        <Button
          variant={"default"}
          size={"xs"}
          loading={capturesQuery.isFetching}
          onClick={() => void capturesQuery.refetch()}
        >
          {t("actions.retry")}
        </Button>
      </Stack>
    );
  }

  return (
    <Stack gap={"xs"}>
      <TextInput
        leftSection={<IconSearch size={14} aria-hidden />}
        placeholder={t("profile.bannerEditor.captureSearch")}
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        aria-label={t("profile.bannerEditor.captureSearch")}
      />
      {capturesQuery.isError && (
        <div className={"flex items-center justify-between gap-2"}>
          <Text size={"xs"} c={"dimmed"}>
            {t("captures.showcase.pickerRefreshFailed")}
          </Text>
          <Button
            variant={"subtle"}
            size={"xs"}
            loading={capturesQuery.isFetching}
            onClick={() => void capturesQuery.refetch()}
          >
            {t("actions.retry")}
          </Button>
        </div>
      )}
      {captures.length === 0 ? (
        <Text size={"sm"} c={"dimmed"} className={"py-4 text-center"}>
          {t("profile.bannerEditor.captureEmpty")}
        </Text>
      ) : (
        <div
          className={
            "grid max-h-[45vh] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3"
          }
        >
          {captures.map((capture) => (
            <Stack key={capture.id} gap={4}>
              <CaptureTile
                capture={capture}
                aspectRatio={"16 / 9"}
                selected={capture.id === selectedCaptureId}
                onClick={onSelect}
                showMeta={false}
              />
              <Text size={"xs"} className={"text-muted"} truncate>
                {capture.game?.name ?? t("captures.common.unknownGame")}
              </Text>
            </Stack>
          ))}
        </div>
      )}
      {capturesQuery.hasNextPage && (
        <Button
          variant={"default"}
          size={"xs"}
          loading={capturesQuery.isFetchingNextPage}
          onClick={() => void capturesQuery.fetchNextPage()}
        >
          {t("actions.showMore")}
        </Button>
      )}
    </Stack>
  );
}
