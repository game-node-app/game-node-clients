import { useMemo, useState } from "react";
import { Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { useGamesResource } from "#@/components/game/hooks/useGamesResource";
import { usePreferredPlatforms } from "#@/components/preferred-platform/hooks/usePreferredPlatforms";
import { ChoiceChip } from "../primitives/ChoiceChip";
import { buildPlatformChoices } from "./preferencesModel";
import { usePreferredPlatformToggle } from "./usePreferredPlatformToggle";
import classes from "./preferences.module.css";

/**
 * Preferred platforms of the preferences step. The chips start with the
 * platforms people actually play on; every remaining catalog entry stays one
 * click away in the disclosure. Each toggle is optimistic and rolled back when
 * the server rejects it.
 */
export function PreferencesPlatformPicker() {
  const { t } = useTranslation();
  const platformsQuery = useGamesResource("platforms");
  const preferredQuery = usePreferredPlatforms();
  const { toggle } = usePreferredPlatformToggle();
  const [expanded, setExpanded] = useState(false);

  const choices = useMemo(
    () =>
      buildPlatformChoices(
        platformsQuery.data ?? [],
        preferredQuery.data ?? [],
      ),
    [platformsQuery.data, preferredQuery.data],
  );

  if (platformsQuery.isError) return null;

  const renderChip = (choice: (typeof choices.common)[number]) => (
    <ChoiceChip
      key={choice.platform.id}
      label={choice.label}
      selected={choice.selected}
      onToggle={() =>
        toggle({ platform: choice.platform, enabled: !choice.selected })
      }
    />
  );

  return (
    <section className={classes.section} aria-labelledby="onboarding-platforms">
      <h2 className={classes.sectionTitle} id="onboarding-platforms">
        {t("onboarding.preferences.platformsTitle")}
      </h2>

      {platformsQuery.isLoading ? (
        <div className={classes.chipSkeletons} aria-hidden="true">
          <Skeleton height={32} width={64} radius={99} />
          <Skeleton height={32} width={72} radius={99} />
          <Skeleton height={32} width={88} radius={99} />
          <Skeleton height={32} width={96} radius={99} />
        </div>
      ) : (
        <>
          <div
            className={classes.chips}
            role="group"
            aria-labelledby="onboarding-platforms"
          >
            {choices.common.map(renderChip)}

            {choices.others.length > 0 ? (
              <button
                type="button"
                className={classes.disclosure}
                aria-expanded={expanded}
                onClick={() => setExpanded((current) => !current)}
              >
                {expanded
                  ? t("onboarding.preferences.lessPlatforms")
                  : t("onboarding.preferences.morePlatforms", {
                      count: choices.others.length,
                    })}
              </button>
            ) : null}
          </div>

          {expanded ? (
            <div className={classes.moreChips}>
              {choices.others.map(renderChip)}
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
