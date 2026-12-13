import { AchievementLogo } from "#@/components";
import { getAchievementText } from "#@/components/achievement/util/achievementDefinitionText";
import {
  Box,
  ComboboxItem,
  Group,
  MultiSelect,
  MultiSelectProps,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { AchievementDto } from "@repo/wrapper/server";
import { useTranslation } from "@repo/locales";
import { IconCheck } from "@tabler/icons-react";

interface Props extends Omit<MultiSelectProps, "data" | "renderOption"> {
  achievements: AchievementDto[];
  targetUserId: string | undefined;
}

const AchievementsMultiSelect = ({
  achievements,
  targetUserId,
  ...others
}: Props) => {
  const { t } = useTranslation();
  const getText = (achievement: AchievementDto) =>
    getAchievementText(achievement, t);
  const options = achievements.map(
    (achievement): ComboboxItem => ({
      label: getText(achievement).name ?? achievement.name,
      value: achievement.id,
    }),
  );

  return (
    <MultiSelect
      data={options}
      renderOption={({ option, checked }) => {
        const relatedAchievement = achievements.find(
          (achievement) => achievement.id === option.value,
        )!;
        return (
          <Group className={`w-full h-20 flex-nowrap gap-2`}>
            <AchievementLogo
              achievementId={relatedAchievement.id}
              targetUserId={targetUserId}
            />
            <Stack className={"flex-grow justify-center items-start gap-2"}>
              <Title fz={"1rem"}>{relatedAchievement.name}</Title>
              <Text fz={"0.85rem"} className={"break-words"}>
                {relatedAchievement.description}
              </Text>
            </Stack>
            <Box className={"w-8 min-w-8"}>
              {checked && (
                <ThemeIcon variant={"transparent"}>
                  <IconCheck />
                </ThemeIcon>
              )}
            </Box>
          </Group>
        );
      }}
      {...others}
    ></MultiSelect>
  );
};

export { AchievementsMultiSelect };
