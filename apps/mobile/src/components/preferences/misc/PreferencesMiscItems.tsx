import { Capacitor } from "@capacitor/core";
import { IonSelect, IonSelectOption } from "@ionic/react";
import { CardRow } from "@/components/general/card";
import { PreferencesListProvider } from "@/components/preferences/PreferencesListProvider";
import {
  useWidgetPeriod,
  WIDGET_PERIODS,
} from "@/components/wrapped/useWidgetPeriod";
import { useTranslation } from "@repo/locales";
import { PreferencesMiscItems as SharedItems } from "@repo/ui";
import type { RecapPeriod } from "@repo/ui";
import { IconCalendarStats } from "@tabler/icons-react";

/** "Apps & tools" rows: shared MCP/cache rows plus the Android widget period. */
const PreferencesMiscItems = () => {
  const { t } = useTranslation();
  const [widgetPeriod, setWidgetPeriod] = useWidgetPeriod();

  return (
    <PreferencesListProvider>
      <SharedItems>
        {Capacitor.getPlatform() === "android" && (
          <CardRow
            icon={<IconCalendarStats size={20} />}
            title={t("mobile.preferences.widgetPeriod")}
            trailing={
              <IonSelect
                aria-label={t("mobile.preferences.widgetPeriod")}
                interface="popover"
                className="w-auto min-h-11 max-w-[55%] shrink-0 text-sm"
                value={widgetPeriod}
                onIonChange={(e) =>
                  setWidgetPeriod(e.detail.value as RecapPeriod)
                }
              >
                {WIDGET_PERIODS.map((period) => (
                  <IonSelectOption key={period} value={period}>
                    {t(`mobile.preferences.widgetPeriodOptions.${period}`)}
                  </IonSelectOption>
                ))}
              </IonSelect>
            }
          />
        )}
      </SharedItems>
    </PreferencesListProvider>
  );
};

export { PreferencesMiscItems };
