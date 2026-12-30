import { Fragment, useState } from "react";
import { Button, Group, Image, Stack, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconArrowRight } from "@tabler/icons-react";
import { DailyMatchTag } from "#@/components/daily/guess/DailyMatchTag";
import { DailyLives } from "#@/components/daily/result/DailyLives";
import {
  DAILY_MODE_ICONS,
  DAILY_MODES,
  type DailyMode,
} from "#@/components/daily/util/dailyModes";
import { Modal } from "#@/util/modal";

interface Props {
  opened: boolean;
  onClose: () => void;
  /** The game being played. Without it (the hub) the player picks one. */
  mode?: DailyMode;
}

/** Three levels of one illustrative cover, from the most obscured to the clearest. */
const PROGRESSION = ["s0", "s2", "s4"];
const FRANCHISE_LEVELS = ["none", "partial", "match"] as const;
const TRAIT_LEVELS = ["match", "partial", "none"] as const;
const DIFFICULTIES = ["easy", "medium", "hard"] as const;

const SectionLabel = ({ children }: { children: string }) => (
  <Text fz={12} fw={600} c={"dimmed"} tt={"uppercase"} lts={"0.08em"}>
    {children}
  </Text>
);

const CoverProgression = () => (
  <Group className={"justify-center gap-2.5"} aria-hidden>
    {PROGRESSION.map((step, index) => (
      <Fragment key={step}>
        {index > 0 && <IconArrowRight size={16} className={"text-dimmed"} />}
        <div
          className={
            "relative h-[112px] w-[84px] overflow-hidden rounded-[12px] border border-[var(--mantine-color-default-border)]"
          }
        >
          <Image
            src={`/img/daily/how-to-play-${step}.jpg`}
            alt={""}
            className={"size-full object-cover"}
          />
        </div>
      </Fragment>
    ))}
  </Group>
);

const WordSearchRules = () => {
  const { t } = useTranslation();

  return (
    <>
      <Text fz={14} c={"dimmed"}>
        {t("daily.howToPlay.wordSearch")}
      </Text>
      <Text fz={14} c={"dimmed"}>
        {t("daily.wordSearch.instructions")}
      </Text>
      <SectionLabel>{t("daily.wordSearch.difficulty.label")}</SectionLabel>
      <Stack className={"gap-2"}>
        {DIFFICULTIES.map((difficulty) => (
          <div
            key={difficulty}
            className={"rounded-md border border-line bg-paper-6 px-3 py-2"}
          >
            <Text fz={14} fw={600}>
              {t(`daily.wordSearch.difficulty.${difficulty}.name`)}
            </Text>
            <Text fz={13} c={"dimmed"}>
              {t(`daily.wordSearch.difficulty.${difficulty}.rules`)}
            </Text>
          </div>
        ))}
      </Stack>
      <Text fz={13} c={"dimmed"}>
        {t("daily.howToPlay.reset")}
      </Text>
    </>
  );
};

/** Cover, artwork, keywords and specs: guess the game, one life per miss. */
const GuessRules = ({ mode }: { mode: Exclude<DailyMode, "word-search"> }) => {
  const { t } = useTranslation();
  const lives = mode === "specs" ? 10 : 6;

  return (
    <>
      <Text fz={14} c={"dimmed"}>
        {t(`daily.howToPlay.modes.${mode}`)}
      </Text>
      {mode === "cover" && <CoverProgression />}

      <SectionLabel>{t("daily.howToPlay.franchiseTitle")}</SectionLabel>
      {FRANCHISE_LEVELS.map((level) => (
        <Group key={level} className={"gap-3"}>
          <DailyMatchTag
            match={level}
            label={t(`daily.franchise.${level}`)}
            radius={"sm"}
            size={"lg"}
          />
          <Text fz={13} c={"dimmed"}>
            {t(`daily.howToPlay.franchise.${level}`)}
          </Text>
        </Group>
      ))}

      {mode === "specs" && (
        <>
          <SectionLabel>{t("daily.howToPlay.traitsTitle")}</SectionLabel>
          <Group className={"gap-2"}>
            {TRAIT_LEVELS.map((level) => (
              <DailyMatchTag
                key={level}
                match={level}
                label={t(`daily.specs.legend.${level}`)}
                radius={"xl"}
              />
            ))}
          </Group>
        </>
      )}

      <SectionLabel>{t("daily.howToPlay.livesTitle")}</SectionLabel>
      <DailyLives remaining={lives} max={lives} />
      <Text fz={13} c={"dimmed"}>
        {t("daily.howToPlay.livesNote")} {t("daily.howToPlay.reset")}
      </Text>
    </>
  );
};

const DailyHowToPlayModal = ({ opened, onClose, mode }: Props) => {
  const { t } = useTranslation();
  const [picked, setPicked] = useState<DailyMode>("cover");
  const active = mode ?? picked;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        mode
          ? `${t("daily.howToPlay.title")}: ${t(`daily.modes.${mode}.name`)}`
          : t("daily.howToPlay.title")
      }
      size={560}
      radius={16}
      padding={28}
      centered
      classNames={{ title: "text-2xl font-bold" }}
    >
      <Stack className={"gap-[18px]"}>
        {!mode && (
          <Group className={"gap-2"}>
            {DAILY_MODES.map((item) => {
              const ModeIcon = DAILY_MODE_ICONS[item];
              return (
                <Button
                  key={item}
                  size={"compact-sm"}
                  radius={"xl"}
                  variant={item === active ? "filled" : "default"}
                  aria-pressed={item === active}
                  leftSection={<ModeIcon size={14} aria-hidden />}
                  onClick={() => setPicked(item)}
                >
                  {t(`daily.modes.${item}.name`)}
                </Button>
              );
            })}
          </Group>
        )}
        {active === "word-search" ? (
          <WordSearchRules />
        ) : (
          <GuessRules mode={active} />
        )}
        <Button fullWidth size={"md"} onClick={onClose}>
          {t("daily.howToPlay.confirm")}
        </Button>
      </Stack>
    </Modal>
  );
};

export { DailyHowToPlayModal };
