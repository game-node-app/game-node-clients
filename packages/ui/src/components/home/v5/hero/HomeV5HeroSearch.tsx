import { Switch } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconSearch } from "@tabler/icons-react";
import { GameSearchBar } from "#@/components/game/search/search-bar/GameSearchBar";
import type { GameViewLayoutOption } from "#@/components/game/view/layout/GameViewLayoutSwitcher";
import { cn } from "#@/util";
import classes from "./HomeV5HeroSearch.module.css";

export interface HomeV5HeroSearchProps {
  /** Query the page is showing results for (kept in the URL). */
  initialValue?: string;
  /** Typing (debounced) and Enter/clearing report the query here. */
  onChange: (query: string) => void;
  /** "Incluir DLCs e extras" switch. */
  includeExtraContent: boolean;
  onExtraContentChange: (includeExtraContent: boolean) => void;
  /**
   * Accepted for parity with `GameSearchViewActions`; the V5 hero does not
   * draw the layout switcher.
   */
  onLayoutChange?: (layout: GameViewLayoutOption) => void;
  className?: string;
}

/**
 * Search block of the V5 Home hero: the shared `GameSearchBar` restyled to the
 * Figma field (44px, raised surface, 8px radius, 16px icon and `/` keycap)
 * plus the tip line and the DLC switch under it. It stays page content, never
 * the header search.
 */
export function HomeV5HeroSearch({
  initialValue,
  onChange,
  includeExtraContent,
  onExtraContentChange,
  className,
}: HomeV5HeroSearchProps) {
  const { t } = useTranslation();

  return (
    <div className={cn(classes.root, "flex flex-col gap-2 pt-1", className)}>
      <GameSearchBar
        initialValue={initialValue}
        onChange={onChange}
        size="sm"
        placeholder={t("home.v5.hero.search.placeholder")}
        leftSection={<IconSearch size={16} stroke={1.75} />}
        classNames={{
          root: "w-full",
          wrapper: "w-full",
          input:
            "!h-11 !min-h-0 !rounded-lg !border !border-line !bg-paper-1 !py-0 !text-sm !text-foreground placeholder:!text-dimmed-2 transition-colors hover:!border-line-strong focus:!border-line-strong",
          section: "text-dimmed-2",
        }}
      />

      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-normal text-dimmed-2">
          {t("home.v5.hero.search.tip")}
        </p>

        <Switch
          size="xs"
          checked={includeExtraContent}
          onChange={(event) =>
            onExtraContentChange(event.currentTarget.checked)
          }
          label={t("home.v5.hero.search.includeExtras")}
          classNames={{
            root: "flex items-center",
            label: "text-xs text-dimmed-2",
          }}
        />
      </div>
    </div>
  );
}
