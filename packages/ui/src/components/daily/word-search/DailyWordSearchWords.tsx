import { useTranslation } from "@repo/locales";
import { IconCircleCheckFilled } from "@tabler/icons-react";
import { useWordSearchCovers } from "#@/components/daily/word-search/useWordSearchCovers";
import { cn } from "#@/util/cn";

export interface DailyWordSearchWord {
  key: string | number;
  /** Empty while the title is still hidden. */
  name: string;
  length: number;
  done: boolean;
}

/** The titles to find, each over its game's art. */
const DailyWordSearchWords = ({
  words,
  className,
}: {
  words: DailyWordSearchWord[];
  className?: string;
}) => {
  const { t } = useTranslation();
  const covers = useWordSearchCovers(words.map((word) => word.name));

  return (
    <ul className={cn("m-0 grid list-none grid-cols-2 gap-2 p-0", className)}>
      {words.map((word, index) => {
        const cover = word.name ? covers[index] : undefined;
        return (
          <li
            key={word.key}
            data-gn-artwork={cover ? true : undefined}
            className={cn(
              "relative flex min-h-20 items-end overflow-hidden rounded-lg border-2 border-solid transition-colors",
              word.done ? "border-brand-5" : "border-line",
              word.done && !cover ? "bg-brand-tint" : "bg-paper-7",
            )}
          >
            {cover && (
              <>
                <img
                  src={cover}
                  alt={""}
                  className={"absolute inset-0 h-full w-full object-cover"}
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
              className={"relative min-w-0 px-2.5 py-1.5"}
              style={cover ? { color: "var(--gn-media-text)" } : undefined}
            >
              <span
                className={
                  "block break-words text-[15px] font-bold leading-tight"
                }
              >
                {word.name || "?".repeat(word.length)}
              </span>
              <span className={cn("block text-[11px]", !cover && "text-muted")}>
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
