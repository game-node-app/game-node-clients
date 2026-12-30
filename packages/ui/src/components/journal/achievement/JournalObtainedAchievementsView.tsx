import {
  BackToTopButton,
  CenteredLoading,
  JournalAchievementsCompactLayoutView,
  JournalAchievementsEmpty,
  JournalAchievementsSummary,
  useJournalObtainedAchievements,
  useOnMobile,
  UserAvatarWithLevelInfo,
  useUserId,
} from "#@/components";
import { JournalAchievementsDetailedLayoutView } from "#@/components/journal/achievement/JournalAchievementsDetailedLayoutView";
import {
  ActionIcon,
  Flex,
  Group,
  Popover,
  SegmentedControl,
  Stack,
  Text,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconInfoCircle } from "@tabler/icons-react";
import { useMemo, useState } from "react";

interface Props {
  userId: string;
  withUserInfo?: boolean;
}

/**
 * Render a list of obtained achievements grouped by year and month, then by game.
 * @param userId
 * @param withUserInfo
 * @constructor
 */
const JournalObtainedAchievementsView = ({
  userId,
  withUserInfo = false,
}: Props) => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const ownUserId = useUserId();
  const isOwnJournal = ownUserId === userId;
  const [layout, setLayout] = useState<"compact" | "detailed">("compact");
  const {
    data: achievementGroups,
    isLoading,
    isSuccess,
  } = useJournalObtainedAchievements(userId);
  const isEmpty = isSuccess && achievementGroups.years.length === 0;

  const renderedLayout = useMemo(() => {
    if (layout === "compact") {
      return (
        <JournalAchievementsCompactLayoutView
          userId={userId}
          groups={achievementGroups?.years || []}
        />
      );
    }

    return (
      <JournalAchievementsDetailedLayoutView
        userId={userId}
        groups={achievementGroups?.years || []}
      />
    );
  }, [achievementGroups?.years, layout, userId]);

  return (
    <Stack className={"gap-1.5 h-full w-full"}>
      <BackToTopButton />
      {withUserInfo && (
        <Flex>
          <UserAvatarWithLevelInfo userId={userId} />
        </Flex>
      )}
      {isEmpty && <JournalAchievementsEmpty userId={userId} />}
      {!isEmpty && (
        <JournalAchievementsSummary groups={achievementGroups?.years || []} />
      )}
      <Group
        gap={"xs"}
        justify={"flex-end"}
        wrap={"nowrap"}
        className={"my-2"}
        display={isEmpty ? "none" : undefined}
      >
        <SegmentedControl
          size={"xs"}
          className={"grow sm:grow-0"}
          value={layout}
          onChange={(value) => setLayout(value as "compact" | "detailed")}
          data={[
            { value: "compact", label: t("view.compact") },
            { value: "detailed", label: t("view.detailed") },
          ]}
        />
        <Popover position={"bottom-end"}>
          <Popover.Target>
            <ActionIcon
              variant={"default"}
              size={"lg"}
              aria-label={t("journal.achievements.helpLabel")}
            >
              <IconInfoCircle size={18} />
            </ActionIcon>
          </Popover.Target>
          <Popover.Dropdown>
            <Stack className={"w-full max-w-60 gap-2"}>
              {isOwnJournal && (
                <>
                  <Text className={"text-sm"}>
                    {t("journal.achievements.description")}
                  </Text>
                  <Text className={"text-sm text-dimmed"}>
                    {t("journal.achievements.autoUpdate")}
                  </Text>
                  <Text className={"text-sm text-dimmed"}>
                    {t("journal.achievements.updateNote")}
                  </Text>
                </>
              )}
              <Text className={"text-sm"}>
                {t("journal.achievements.tipLabel")}
                {t("journal.achievements.tipAction", {
                  action: onMobile
                    ? t("journal.achievements.tap")
                    : t("journal.achievements.hover"),
                })}
              </Text>
            </Stack>
          </Popover.Dropdown>
        </Popover>
      </Group>
      {isLoading && (
        <CenteredLoading message={t("journal.achievements.loading")} />
      )}
      {renderedLayout}
    </Stack>
  );
};

export { JournalObtainedAchievementsView };
