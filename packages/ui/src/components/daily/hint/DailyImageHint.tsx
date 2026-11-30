import { useState } from "react";
import {
  AspectRatio,
  Group,
  Image,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { getDailyImageUrl } from "#@/util/getServerStoredImages";
import { cn } from "#@/util/cn";

interface Props {
  /** From the initial reveal level up; the last one is the current level. */
  tokens: string[];
  /** Fixed, so the panel keeps its height between levels. */
  ratio?: number;
  /** Total levels the image can reach, for the level bar. */
  levels?: number;
}

const DailyImageHint = ({ tokens, ratio = 3 / 4, levels = 6 }: Props) => {
  const { t } = useTranslation();
  const latestToken = tokens[tokens.length - 1];
  const [trackedLatest, setTrackedLatest] = useState(latestToken);
  const [selected, setSelected] = useState(tokens.length - 1);

  if (trackedLatest !== latestToken) {
    setTrackedLatest(latestToken);
    setSelected(tokens.length - 1);
  }

  if (tokens.length === 0) return null;
  const activeIndex = Math.min(selected, tokens.length - 1);
  const token = tokens[activeIndex];

  return (
    <Stack className={"w-full items-center gap-3"}>
      <AspectRatio
        ratio={ratio}
        className={
          "relative w-full overflow-hidden rounded-[12px] border border-[var(--mantine-color-default-border)]"
        }
        maw={ratio < 1 ? 300 : undefined}
      >
        <Image
          src={getDailyImageUrl(token)}
          alt={t("daily.hint.imageLevel", { level: activeIndex + 1 })}
          fit={"cover"}
        />
      </AspectRatio>
      {levels > 1 && (
        <Group className={"gap-2 justify-center"}>
          <Text fz={12} c={"dimmed"}>
            {t("daily.hint.level")}
          </Text>
          <Group className={"gap-0.5"}>
            {Array.from({ length: levels }, (_, index) =>
              index < tokens.length ? (
                // Revealed levels stay reachable, to compare them.
                <UnstyledButton
                  key={index}
                  onClick={() => setSelected(index)}
                  aria-label={t("daily.hint.imageLevel", { level: index + 1 })}
                  aria-pressed={index === activeIndex}
                  className={
                    "flex h-7 items-center px-0.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-5"
                  }
                >
                  <span
                    aria-hidden
                    className={cn("block h-1 w-[18px] rounded-sm bg-brand-5", {
                      "opacity-40": index !== activeIndex,
                    })}
                  />
                </UnstyledButton>
              ) : (
                <span
                  key={index}
                  aria-hidden
                  className={"flex h-7 items-center px-0.5"}
                >
                  <span
                    className={"block h-1 w-[18px] rounded-sm bg-paper-4"}
                  />
                </span>
              ),
            )}
          </Group>
          <Text fz={12} fw={600} c={"dimmed"} className={"tabular-nums"}>
            {t("daily.hint.levelOf", { level: activeIndex + 1, total: levels })}
          </Text>
        </Group>
      )}
    </Stack>
  );
};

export { DailyImageHint };
