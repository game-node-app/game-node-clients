import {
  CenteredErrorMessage,
  JournalPlaylogObtainedAchievements,
} from "#@/components";
import { JournalPlaylogCollectionStatus } from "#@/components/journal/playlog/JournalPlaylogCollectionStatus.tsx";
import {
  JournalPlaylogCaptures,
  getJournalGroupCaptures,
} from "#@/components/journal/playlog/JournalPlaylogCaptures.tsx";
import { Stack, Timeline } from "@mantine/core";
import { JournalPlaylogGroupDto } from "@repo/wrapper/server";
import {
  IconMilitaryAward,
  IconPhoto,
  IconProgressCheck,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { useMemo } from "react";

interface Props {
  targetPlatformId: number;
  itens: JournalPlaylogGroupDto[];
}

/** Group dates arrive as `YYYY-MM-DD`; local midnight keeps the calendar day. */
function formatGroupDate(value: string) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
  return dayjs(date).format("LL");
}

const JournalPlaylogTimeline = ({ itens, targetPlatformId }: Props) => {
  const renderedLogGroups = useMemo(() => {
    if (itens.length === 0) {
      return null;
    }

    return itens.filter((group) =>
      group.platformIds.includes(targetPlatformId),
    );
  }, [targetPlatformId, itens]);

  return (
    <Stack>
      {(renderedLogGroups == undefined || renderedLogGroups.length === 0) && (
        <CenteredErrorMessage message={"No log entries for this platform."} />
      )}
      <Timeline active={itens.length} bulletSize={28}>
        {renderedLogGroups?.map((log) => {
          if (
            log.type === JournalPlaylogGroupDto.type.COLLECTION_ENTRY_STATUS
          ) {
            return (
              <Timeline.Item
                key={`${log.date}-${log.type}`}
                title={formatGroupDate(log.date)}
                bullet={<IconProgressCheck />}
              >
                <JournalPlaylogCollectionStatus items={log.entries} />
              </Timeline.Item>
            );
          }

          if (log.type === JournalPlaylogGroupDto.type.CAPTURE) {
            const captures = getJournalGroupCaptures(log.entries);
            if (captures.length === 0) {
              return null;
            }

            return (
              <Timeline.Item
                key={`${log.date}-${log.type}`}
                title={formatGroupDate(log.date)}
                bullet={<IconPhoto />}
              >
                <JournalPlaylogCaptures
                  captures={captures}
                  className={"bg-paper p-4"}
                />
              </Timeline.Item>
            );
          }

          if (log.type === JournalPlaylogGroupDto.type.OBTAINED_ACHIEVEMENT) {
            return (
              <Timeline.Item
                key={`${log.date}-${log.type}`}
                title={formatGroupDate(log.date)}
                bullet={<IconMilitaryAward />}
              >
                <JournalPlaylogObtainedAchievements items={log.entries} />
              </Timeline.Item>
            );
          }

          // Unknown future group types must not render as achievements.
          return null;
        })}
      </Timeline>
    </Stack>
  );
};

export { JournalPlaylogTimeline };
