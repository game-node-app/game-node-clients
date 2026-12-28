import { SegmentedControl, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { DuelOptions } from "#@/components/daily/duel/useWordSearchDuel";

const SIZES = [8, 10, 12];
const DIFFICULTIES = ["easy", "medium", "hard"] as const;

/** What the host picks before the invite goes out. */
const DuelSetup = ({
  value,
  onChange,
}: {
  value: DuelOptions;
  onChange: (value: DuelOptions) => void;
}) => {
  const { t } = useTranslation();

  return (
    <Stack className={"gap-3 text-left"}>
      <Stack className={"gap-1"}>
        <Text fz={13} fw={600}>
          {t("daily.duel.difficulty")}
        </Text>
        <SegmentedControl
          fullWidth
          aria-label={t("daily.duel.difficulty")}
          value={value.difficulty}
          onChange={(difficulty) =>
            onChange({
              ...value,
              difficulty: difficulty as DuelOptions["difficulty"],
            })
          }
          data={DIFFICULTIES.map((item) => ({
            value: item,
            label: t(`daily.duel.levels.${item}`),
          }))}
        />
        <Text fz={12} c={"dimmed"}>
          {t(`daily.duel.levelHints.${value.difficulty}`)}
        </Text>
      </Stack>
      <Stack className={"gap-1"}>
        <Text fz={13} fw={600}>
          {t("daily.duel.grid")}
        </Text>
        <SegmentedControl
          fullWidth
          aria-label={t("daily.duel.grid")}
          value={String(value.size)}
          onChange={(size) => onChange({ ...value, size: Number(size) })}
          data={SIZES.map((size) => ({
            value: String(size),
            label: `${size} × ${size}`,
          }))}
        />
      </Stack>
    </Stack>
  );
};

export { DuelSetup };
