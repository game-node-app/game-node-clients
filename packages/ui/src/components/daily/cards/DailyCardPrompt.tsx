import { Text } from "@mantine/core";
import { useCardBackdrop } from "#@/components/daily/cards/useCardBackdrop";
import { cn } from "#@/util/cn";
import { CardBackdrop } from "#@/components/daily/cards/CardBackdrop";
import { DailyCardMark } from "#@/components/daily/cards/DailyCardMark";

interface Props {
  prompt: string;
  /** Fills the blank once a card is chosen. */
  answer?: string;
  gameId?: number;
}

/** The day's question: the dark card everyone answers. */
const DailyCardPrompt = ({ prompt, answer, gameId }: Props) => {
  const backdrop = useCardBackdrop(gameId);
  const [before, after = ""] = prompt.split("______");

  return (
    <div
      className={cn(
        // A banner on phones, so the hand is on screen with it; a card from `sm` up.
        "relative isolate mx-auto flex min-h-32 w-full flex-col justify-between gap-4 overflow-hidden rounded-[18px] border-2 border-solid border-line-strong bg-nav-canvas p-5 text-foreground shadow-xl sm:aspect-[5/7] sm:max-w-[232px]",
        backdrop && "text-media",
      )}
    >
      {backdrop && <CardBackdrop src={backdrop} />}
      <Text
        component={"p"}
        fz={21}
        fw={800}
        lh={1.3}
        c={backdrop ? "var(--gn-media-text)" : "var(--gn-text)"}
        className={"m-0"}
      >
        {before}
        {answer ? (
          <span
            className={
              "underline decoration-brand-5 decoration-2 underline-offset-4"
            }
          >
            {answer}
          </span>
        ) : (
          <span
            aria-label={"______"}
            className={
              "inline-block w-28 border-0 border-b-2 border-solid border-brand-5"
            }
          />
        )}
        {after}
      </Text>
      <DailyCardMark />
    </div>
  );
};

export { DailyCardPrompt };
