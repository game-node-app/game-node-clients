import {
  ActionIcon,
  Button,
  Group,
  SegmentedControl,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useState } from "react";
import { useTranslation } from "@repo/locales";
import { IconCalendar, IconHelp, IconTrophy } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { TitleDailyIcon } from "#@/components/general/icons/title/TitleDailyIcon";
import { HeadingIcon } from "#@/components/general/HeadingIcon";
import { DailyErrorState }from "#@/components/daily/view/DailyErrorState";
import { DailyPracticeSection } from "#@/components/daily/practice/DailyPracticeSection";
import { DailyRankingPanel } from "#@/components/daily/ranking/DailyRankingPanel";
import { DailyWeeklyCard } from "#@/components/daily/weekly/DailyWeeklyCard";
import { DailyHowToPlayModal } from "#@/components/daily/view/DailyHowToPlayModal";
import { DailyCardsSection } from "#@/components/daily/cards/DailyCardsSection";
import { DailyDuelSection } from "#@/components/daily/duel/DailyDuelSection";
import { useDailyCards } from "#@/components/daily/cards/useDailyCards";
import { DailyHubSection } from "#@/components/daily/view/DailyHubSection";
import { useDailyImportOnLogin } from "#@/components/daily/hooks/useDailyImportOnLogin";
import { useDailyLocalResults } from "#@/components/daily/hooks/useDailyLocalResults";
import { useDailyResults } from "#@/components/daily/hooks/useDailyResults";
import { useDailyTodayResults } from "#@/components/daily/hooks/useDailyTodayResults";
import { DailyModeCard } from "#@/components/daily/view/DailyModeCard";
import { DailyTodayHero } from "#@/components/daily/view/DailyTodayHero";
import { computeDailyPlayStreak, toSaoPauloDate } from "#@/components/daily/util/computeDailyStats";
import { dailyLocalResults } from "#@/components/daily/util/toDailyLocalResult";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

const DAILY_PLACEHOLDERS = [0, 1, 2, 3, 4];
const ARCHIVE_HREF = "/daily/cover/archive";
// Rows on phones, two columns on tablets (an odd last one takes the row), five tiles on desktop.
const MODE_GRID =
  "grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 sm:max-lg:[&>*:last-child:nth-child(odd)]:col-span-2 lg:grid-cols-5";

type HubTab = "today" | "duels" | "practice" | "community";

const DailyHomeView = () => {
  const { t } = useTranslation();
  useDailyImportOnLogin();
  const userId = useUserId();
  const { todayQuery, entries } = useDailyTodayResults();
  const resultsQuery = useDailyResults();
  const [local] = useDailyLocalResults();
  const [howToPlayOpened, howToPlay] = useDisclosure(false);
  // Small screens show one tab at a time; from `lg` up everything is on the page.
  const [tab, setTab] = useState<HubTab>("today");
  const { data: cards } = useDailyCards();
  const onTab = (value: HubTab) => tab !== value && "max-lg:hidden";

  const streak = computeDailyPlayStreak(
    userId ? (resultsQuery.data?.data ?? []) : dailyLocalResults(local),
    toSaoPauloDate(new Date()),
  );

  const intro = (
    <Group className={"justify-between items-end flex-nowrap"}>
      <Stack className={"gap-1.5"}>
        <Group gap={10} wrap={"nowrap"} align={"center"}>
          <HeadingIcon icon={TitleDailyIcon} className={"size-7 sm:size-9"} />
          <Title order={1} fz={{ base: 22, sm: 36 }}>
            GameNode Daily
          </Title>
        </Group>
        <Text fz={15} c={"dimmed"} visibleFrom={"sm"}>
          {t("daily.subtitle")}
        </Text>
      </Stack>
      <Group className={"gap-2 flex-nowrap"}>
        <Button
          component={Link}
          href={"/daily/ranking"}
          variant={"default"}
          leftSection={<IconTrophy size={16} />}
          visibleFrom={"sm"}
        >
          {t("daily.ranking.button")}
        </Button>
        <ActionIcon
          component={Link}
          href={"/daily/ranking"}
          variant={"subtle"}
          color={"gray"}
          size={"lg"}
          hiddenFrom={"sm"}
          aria-label={t("daily.ranking.button")}
        >
          <IconTrophy size={20} />
        </ActionIcon>
        <Button
          variant={"default"}
          leftSection={<IconHelp size={16} />}
          onClick={howToPlay.open}
          visibleFrom={"sm"}
        >
          {t("daily.howToPlay.button")}
        </Button>
        <ActionIcon
          variant={"subtle"}
          color={"gray"}
          size={"lg"}
          onClick={howToPlay.open}
          hiddenFrom={"sm"}
          aria-label={t("daily.howToPlay.button")}
        >
          <IconHelp size={20} />
        </ActionIcon>
        <Button
          component={Link}
          href={ARCHIVE_HREF}
          variant={"default"}
          leftSection={<IconCalendar size={16} />}
          visibleFrom={"sm"}
        >
          {t("daily.archive.link")}
        </Button>
        <ActionIcon
          component={Link}
          href={ARCHIVE_HREF}
          variant={"subtle"}
          color={"gray"}
          size={"lg"}
          hiddenFrom={"sm"}
          aria-label={t("daily.archive.link")}
        >
          <IconCalendar size={20} />
        </ActionIcon>
      </Group>
    </Group>
  );

  const panel = (() => {
    if (todayQuery.isLoading) {
      return (
        <>
          <Skeleton h={122} radius={14} />
          <div className={MODE_GRID}>
            {DAILY_PLACEHOLDERS.map((index) => (
              <Skeleton key={index} h={76} radius={14} />
            ))}
          </div>
        </>
      );
    }
    if (todayQuery.isError || !todayQuery.data) {
      return (
        <DailyErrorState
          onRetry={() => todayQuery.refetch()}
          retrying={todayQuery.isFetching}
          backHref={"/home"}
          backLabel={t("actions.backHome")}
        />
      );
    }
    return (
      <>
        <DailyTodayHero
          entries={entries}
          nextResetAt={todayQuery.data.nextResetAt}
          streak={streak}
        />
        <section className={"flex flex-col gap-3"}>
          <div className={"flex items-baseline justify-between gap-3"}>
            <Title order={2} fz={{ base: 18, sm: 22 }}>
              {t("daily.hub.today")}
            </Title>
            <Text fz={12} className={"text-faint"}>
              {t("daily.hub.games", { count: entries.length })}
            </Text>
          </div>
          <div className={MODE_GRID}>
            {entries.map(({ puzzle, result }) => (
              <DailyModeCard key={puzzle.id} puzzle={puzzle} result={result} />
            ))}
          </div>
        </section>
      </>
    );
  })();

  const weekly = todayQuery.data?.weekly;
  const hasCommunity = !!cards || !!weekly;

  return (
    <Stack className={"w-full max-w-[1200px] mx-auto mb-8 pt-2 sm:pt-6 gap-4 sm:gap-7"}>
      {intro}
      <SegmentedControl
        hiddenFrom={"lg"}
        fullWidth
        value={tab}
        onChange={(value) => setTab(value as HubTab)}
        data={(
          [
            "today",
            "duels",
            "practice",
            ...(hasCommunity ? (["community"] as const) : []),
          ] as HubTab[]
        ).map((value) => ({ value, label: t(`daily.hub.tabs.${value}`) }))}
      />
      <div className={cn("flex min-w-0 flex-col gap-4 sm:gap-6", onTab("today"))}>{panel}</div>
      {/* The columns dissolve on small screens, so each tab's sections stack in order. */}
      <div
        className={
          "flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-start lg:gap-6"
        }
      >
        <div className={"flex min-w-0 flex-col gap-5 max-lg:contents"}>
          <div className={cn(onTab("duels"))}>
            <DailyDuelSection />
          </div>
          <div className={cn(onTab("practice"))}>
            <DailyPracticeSection />
          </div>
        </div>
        <div className={"flex min-w-0 flex-col gap-5 max-lg:contents"}>
          <div className={cn(onTab("today"))}>
            <DailyRankingPanel />
          </div>
          {hasCommunity && (
            <div className={cn(onTab("community"))}>
              <DailyHubSection title={t("daily.cards.section")}>
                <DailyCardsSection />
                {weekly && <DailyWeeklyCard weekly={weekly} />}
              </DailyHubSection>
            </div>
          )}
        </div>
      </div>
      <DailyHowToPlayModal opened={howToPlayOpened} onClose={howToPlay.close} />
    </Stack>
  );
};

export { DailyHomeView };
