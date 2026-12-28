import { useTranslation } from "@repo/locales";
import { IconCircleCheckFilled } from "@tabler/icons-react";
import { cn } from "#@/util/cn";

export interface DailyWordSearchWord {
  key: string | number;
  /** Empty while the title is still hidden. */
  name: string;
  coverUrl?: string;
  /** First letter of a still hidden title. */
  hint?: string;
  length: number;
  done: boolean;
}

/** The titles to find, each over its game's art. */
const DailyWordSearchWords = ({
  words,
  className,
  dimMissed,
  compact,
}: {
  words: DailyWordSearchWord[];
  className?: string;
  /** Fades the titles left unfound, once the match is over. */
  dimMissed?: boolean;
  /** One line per title on phones, where the board needs the height. */
  compact?: boolean;
}) => {
  const { t } = useTranslation();

  return (
    <ul className={cn("m-0 grid list-none grid-cols-2 gap-2 p-0", className)}>
      {words.map((word) => {
        const cover = word.name ? word.coverUrl : undefined;
        return (
          <li
            key={word.key}
            data-gn-artwork={cover ? true : undefined}
            className={cn(
              "relative flex min-h-20 items-end overflow-hidden rounded-lg border-2 border-solid transition-colors",
              compact && "max-md:min-h-11",
              word.done ? "border-brand-5" : "border-line",
              word.done && !cover ? "bg-brand-tint" : "bg-paper-7",
              dimMissed && !word.done && "opacity-60 grayscale",
            )}
            // A title still hidden shows the back of a card, never its art.
            style={
              word.name
                ? undefined
                : {
                    backgroundImage:
                      "repeating-linear-gradient(135deg, transparent 0 9px, var(--gn-line) 9px 11px)",
                  }
            }
          >
            {cover && (
              <>
                <img
                  src={cover}
                  alt={""}
                  className={
                    "absolute inset-0 h-full w-full object-cover motion-safe:animate-gn-fade-in"
                  }
                />
                {/* Darkens the foot of the art, where the title sits. */}
                <span
                  aria-hidden
                  className={"absolute inset-0"}
                  style={{
                    background:
                      "linear-gradient(to top, var(--gn-media-scrim) 30%, transparent)",
                  }}
                />
              </>
            )}
            <span
              className={cn(
                "relative min-w-0 px-2.5 py-1.5",
                compact && "max-md:px-1.5 max-md:py-1",
              )}
              style={cover ? { color: "var(--gn-media-text)" } : undefined}
            >
              <span
                className={cn(
                  "block break-words text-[15px] font-bold leading-tight",
                  compact && "max-md:text-xs",
                )}
              >
                {word.name ||
                  (word.hint ?? "") +
                    "?".repeat(word.length - (word.hint ? 1 : 0))}
              </span>
              <span
                className={cn(
                  "block text-[11px]",
                  !cover && "text-muted",
                  compact && "max-md:hidden",
                )}
              >
                {t("daily.wordSearch.hidden", { count: word.length })}
              </span>
            </span>
            {word.done && (
              <IconCircleCheckFilled
                size={22}
                aria-hidden
                className={
                  "absolute right-1.5 top-1.5 rounded-full bg-paper-8 text-brand-5"
                }
              />
            )}
          </li>
        );
      })}
    </ul>
  );
};

export { DailyWordSearchWords };
