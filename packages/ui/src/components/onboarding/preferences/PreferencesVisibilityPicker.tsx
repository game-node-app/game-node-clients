import { useState } from "react";
import { VisuallyHidden } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconLock, IconUsers, IconWorld } from "@tabler/icons-react";
import type { ComponentType } from "react";
import { useLibraryVisibilitySetting } from "#@/components/settings/hooks/useLibraryVisibilitySetting";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { VisibilityCard } from "../primitives/VisibilityCard";
import classes from "./preferences.module.css";

const VISIBILITY_OPTIONS: {
  value: LibraryVisibilityLevel;
  Icon: ComponentType<{ size?: number; stroke?: number }>;
}[] = [
  { value: "public", Icon: IconWorld },
  { value: "followers", Icon: IconUsers },
  { value: "private", Icon: IconLock },
];

/**
 * Shelf visibility of the preferences step. The choice is saved as soon as it
 * is made (the settings hook rolls the profile back when the request fails) and
 * announced, since the cards give no other feedback that the save happened.
 */
export function PreferencesVisibilityPicker() {
  const { t } = useTranslation();
  const { visibility, hasProfile, isPending, setVisibility } =
    useLibraryVisibilitySetting();
  const [announcement, setAnnouncement] = useState("");

  return (
    <section
      className={classes.section}
      aria-labelledby="onboarding-visibility"
    >
      <h2 className={classes.sectionTitle} id="onboarding-visibility">
        {t("onboarding.preferences.visibilityTitle")}
      </h2>

      <div
        className={classes.visibility}
        role="radiogroup"
        aria-labelledby="onboarding-visibility"
        aria-busy={isPending}
      >
        {VISIBILITY_OPTIONS.map(({ value, Icon }) => (
          <VisibilityCard
            key={value}
            icon={<Icon size={15} stroke={1.8} aria-hidden />}
            title={t(
              `onboarding.preferences.visibility.${value}.title` as never,
            )}
            description={t(
              `onboarding.preferences.visibility.${value}.description` as never,
            )}
            checked={visibility === value}
            onSelect={() => {
              if (!hasProfile || visibility === value) return;
              setVisibility(value);
              setAnnouncement(
                t("onboarding.preferences.visibilitySelected", {
                  title: t(
                    `onboarding.preferences.visibility.${value}.title` as never,
                  ),
                }),
              );
            }}
          />
        ))}
      </div>

      <p className={classes.note}>
        {t("onboarding.preferences.visibilityNote")}
      </p>

      <VisuallyHidden>
        <span role="status" aria-live="polite">
          {announcement}
        </span>
      </VisuallyHidden>
    </section>
  );
}
