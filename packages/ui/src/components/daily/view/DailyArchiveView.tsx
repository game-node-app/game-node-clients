import {
  Button,
  Group,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconChevronLeft, IconPlayerPlay } from "@tabler/icons-react";
import { ErrorState } from "#@/components/general/ErrorState";
import { DailyErrorState } from "#@/components/daily/view/DailyErrorState";
import { DailyArchiveCalendar } from "#@/components/daily/view/DailyArchiveCalendar";
import { useDailyArchive } from "#@/components/daily/hooks/useDailyArchive";
import { useDailyImportOnLogin } from "#@/components/daily/hooks/useDailyImportOnLogin";
import { useDailyLocalResults } from "#@/components/daily/hooks/useDailyLocalResults";
import {
  DAILY_MODE_ICONS,
  DAILY_MODES,
  type DailyMode,
} from "#@/components/daily/util/dailyModes";
import { startedDailyResult } from "#@/components/daily/util/startedDailyResult";
import { isDailyLocalResult } from "#@/components/daily/util/toDailyLocalResult";
import { formatDailyDate } from "#@/components/daily/util/formatDailyDate";
import { Link, useRouter } from "#@/util/link";

interface Props {
  mode: DailyMode;
}

// A running word search counts as started before the first word.
const archiveResult = (mode: string) =>
  mode === "word-search" ? <T,>(result: T) => result : startedDailyResult;

const LEGEND = {
  won: "border-transparent bg-[var(--mantine-color-teal-light-color)]",
  lost: "border-transparent bg-[var(--mantine-color-red-light-color)]",
  inProgress: "border-transparent bg-[var(--mantine-color-yellow-light-color)]",
  notPlayed: "border-line-strong bg-paper-4",
};

const DailyArchiveView = ({ mode }: Props) => {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  useDailyImportOnLogin();
  const archiveQuery = useDailyArchive(mode);
  const [local] = useDailyLocalResults();
  const ModeIcon = DAILY_MODE_ICONS[mode];
  const entries = (archiveQuery.data?.pages ?? [])
    .flatMap((page) => page.data)
    .map((puzzle) => ({
      id: puzzle.id,
      number: puzzle.number,
      date: puzzle.date,
      mode: puzzle.mode,
      result: archiveResult(puzzle.mode)(
        puzzle.result ??
          (isDailyLocalResult(local[puzzle.id]) ? local[puzzle.id] : undefined),
      ),
    }));
  // Newest puzzle still to be finished.
  const pending = entries.find(
    (entry) => !entry.result || entry.result.status === "in_progress",
  );

  return (
    <Stack className={"w-full mb-8 gap-4"}>
      <Stack className={"gap-1 items-start"}>
        <Button
          component={Link}
          href={"/daily"}
          variant={"subtle"}
          size={"compact-sm"}
          leftSection={<IconChevronLeft size={16} />}
        >
          GameNode Daily
        </Button>
        <Title order={2}>
          {t("daily.archive.title", { mode: t(`daily.modes.${mode}.name`) })}
        </Title>
        <Text size={"sm"} c={"dimmed"}>
          {t("daily.archive.description")}
        </Text>
      </Stack>
      <div className={"max-w-full overflow-x-auto"}>
        <SegmentedControl
          value={mode}
          onChange={(value) => router.push(`/daily/${value}/archive`)}
          data={DAILY_MODES.map((item) => ({
            value: item,
            label: t(`daily.modes.${item}.name`),
          }))}
        />
      </div>
      {archiveQuery.isLoading && <Skeleton h={320} className={"max-w-md"} />}
      {archiveQuery.isError && (
        <DailyErrorState
          onRetry={() => archiveQuery.refetch()}
          retrying={archiveQuery.isFetching}
          backHref={"/daily"}
          backLabel={t("actions.goBack")}
        />
      )}
      {archiveQuery.isSuccess && entries.length === 0 && (
        <ErrorState
          color={"gray"}
          icon={ModeIcon}
          title={t("daily.archive.empty")}
        />
      )}
      {pending && (
        <Button
          component={Link}
          href={`/daily/${pending.mode}?puzzle=${pending.id}`}
          className={"self-start max-w-full"}
          leftSection={<IconPlayerPlay size={16} aria-hidden />}
        >
          {t("daily.archive.playPending", {
            date: formatDailyDate(pending.date, i18n.language),
          })}
        </Button>
      )}
      <DailyArchiveCalendar entries={entries} />
      {entries.length > 0 && (
        <Group className={"gap-4"}>
          {(["won", "lost", "inProgress", "notPlayed"] as const).map((key) => (
            <Group key={key} className={"gap-1.5"}>
              <span
                aria-hidden
                className={`size-3 rounded-sm border ${LEGEND[key]}`}
              />
              <Text size={"xs"} c={"dimmed"}>
                {t(`daily.archive.legend.${key}`)}
              </Text>
            </Group>
          ))}
        </Group>
      )}
      {archiveQuery.hasNextPage && (
        <Button
          variant={"default"}
          className={"self-start"}
          loading={archiveQuery.isFetchingNextPage}
          onClick={() => archiveQuery.fetchNextPage()}
        >
          {t("daily.archive.older")}
        </Button>
      )}
    </Stack>
  );
};

export { DailyArchiveView };
