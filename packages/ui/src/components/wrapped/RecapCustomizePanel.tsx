import {
  RECAP_ACCENTS,
  type RecapAccent,
  type RecapCustomization,
} from "#@/components/wrapped/card/recapCustomization";
import { ColorSwatch, Group, Stack, Switch, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";

/** Setting rows: text on the left, a plain switch at the far right. */
const SWITCH_ROW_PROPS = {
  labelPosition: "left",
  withThumbIndicator: false,
  className: "py-3",
  styles: {
    body: { justifyContent: "space-between", alignItems: "center" },
    labelWrapper: { paddingInlineStart: 0, paddingInlineEnd: 12 },
  },
} as const;

interface Props {
  value: RecapCustomization;
  onChange: (next: RecapCustomization) => void;
  /** Whether there are games left to fill a back side. */
  backAvailable?: boolean;
}

/**
 * Appearance (accent color) and data (whether the hours show) of the summary
 * cards. The background has its own control, `RecapBackgroundControl`.
 */
export function RecapCustomizePanel({
  value,
  onChange,
  backAvailable = false,
}: Props) {
  const { t } = useTranslation();
  const update = (patch: Partial<RecapCustomization>) =>
    onChange({ ...value, ...patch });

  return (
    <Stack gap={"lg"} data-testid={"recap-customize"}>
      <Stack gap={8}>
        <Group justify={"space-between"} wrap={"nowrap"}>
          <Text size={"sm"} fw={500}>
            {t("mobile.wrapped.custom.accent")}
          </Text>
          <Text size={"xs"} c={"dimmed"}>
            {t(`mobile.wrapped.custom.accents.${value.accent}`)}
          </Text>
        </Group>
        <div
          className={
            "grid grid-cols-6 justify-items-center rounded-lg bg-panel-inset py-3"
          }
        >
          {(Object.keys(RECAP_ACCENTS) as RecapAccent[]).map((key) => (
            <ColorSwatch
              key={key}
              component={"button"}
              type={"button"}
              color={RECAP_ACCENTS[key]}
              size={24}
              withShadow={false}
              aria-label={t(`mobile.wrapped.custom.accents.${key}`)}
              aria-pressed={value.accent === key}
              data-testid={`recap-accent-${key}`}
              className={"cursor-pointer transition-transform hover:scale-110"}
              style={{
                outline:
                  value.accent === key
                    ? `2px solid ${RECAP_ACCENTS[key]}`
                    : "2px solid transparent",
                outlineOffset: 3,
              }}
              onClick={() => update({ accent: key })}
            />
          ))}
        </div>
      </Stack>

      <div className={"divide-y divide-line rounded-lg bg-panel-inset px-3"}>
        <Switch
          {...SWITCH_ROW_PROPS}
          label={t("mobile.wrapped.custom.hideHours")}
          description={t("mobile.wrapped.custom.hideHoursHint")}
          checked={value.hideHours}
          onChange={(event) =>
            update({ hideHours: event.currentTarget.checked })
          }
        />
        <Switch
          {...SWITCH_ROW_PROPS}
          label={t("mobile.wrapped.custom.showBack")}
          description={t(
            backAvailable
              ? "mobile.wrapped.custom.showBackHint"
              : "mobile.wrapped.custom.backUnavailable",
          )}
          checked={value.showBack && backAvailable}
          disabled={!backAvailable}
          onChange={(event) =>
            update({ showBack: event.currentTarget.checked })
          }
        />
      </div>
    </Stack>
  );
}
