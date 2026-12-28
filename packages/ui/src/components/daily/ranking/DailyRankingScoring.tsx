import { Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { Modal } from "#@/util/modal";

const ATTEMPT_POINTS = [6, 5, 4, 3, 2, 1] as const;

/** The scoring rules: points per attempt, Specs, skips, archive and the bonus. */
const DailyRankingScoringContent = () => {
  const { t } = useTranslation();
  const rows = [
    ...ATTEMPT_POINTS.map((points, index) => ({
      key: `attempt${index + 1}`,
      label: t(
        `daily.ranking.scoring.attempt${index + 1}` as "daily.ranking.scoring.attempt1",
      ),
      value: t(
        points === 1 ? "daily.ranking.pointsOne" : "daily.ranking.points",
        {
          points,
        },
      ),
    })),
    {
      key: "notSolved",
      label: t("daily.ranking.scoring.notSolved"),
      value: t("daily.ranking.scoring.notSolvedPoints"),
    },
  ];

  return (
    <Stack className={"gap-2.5"}>
      <Text fz={13} lh={"19px"} c={"var(--gn-text-subtle)"}>
        {t("daily.ranking.scoring.intro")}
      </Text>
      <dl className={"m-0 flex flex-col gap-2.5"}>
        {rows.map((row) => (
          <div key={row.key} className={"flex items-center justify-between"}>
            <Text component={"dt"} fz={13} c={"var(--gn-text-subtle)"}>
              {row.label}
            </Text>
            <Text
              component={"dd"}
              fz={13}
              fw={700}
              c="var(--gn-text)"
              className={"m-0"}
            >
              {row.value}
            </Text>
          </div>
        ))}
      </dl>
      <Text fz={13} lh={"19px"} c={"var(--gn-text-subtle)"}>
        {t("daily.ranking.scoring.specs")}
      </Text>
      <Text fz={13} lh={"19px"} c={"var(--gn-text-subtle)"}>
        {t("daily.ranking.scoring.wordSearch")}
      </Text>
      <Text fz={12} lh={"18px"} className={"text-faint"}>
        {t("daily.ranking.scoring.footer")}
      </Text>
    </Stack>
  );
};

const DailyRankingScoringModal = ({
  opened,
  onClose,
}: {
  opened: boolean;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t("daily.ranking.scoring.title")}
      size={420}
      radius={16}
      centered
      classNames={{ title: "text-lg font-bold" }}
    >
      <DailyRankingScoringContent />
    </Modal>
  );
};

export {
  DailyRankingScoringContent,
  DailyRankingScoringModal,
};
