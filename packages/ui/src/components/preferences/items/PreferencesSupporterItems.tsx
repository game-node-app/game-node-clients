import { useTranslation } from "@repo/locales";
import { useSupporterStatus } from "#@/components/supporter/hooks/useSupporterStatus";
import { IconHeartFilled } from "@tabler/icons-react";
import { CardRow } from "#@/components/preferences/list/CardRow";
import { CardSection } from "#@/components/preferences/list/CardSection";

const PreferencesSupporterItems = ({ href }: { href: string }) => {
  const { t } = useTranslation();
  // A failed/loading/disabled status query must never block Preferences: with
  // no confirmed supporter data we fall back to the support prompt.
  const { data } = useSupporterStatus();
  const statusLabel = data?.isSupporter
    ? t("supporter.preferences.supporterStatus")
    : t("supporter.preferences.freeStatus");

  return (
    <CardSection premium>
      <CardRow
        premium
        icon={<IconHeartFilled size={20} />}
        title={t("supporter.preferences.title")}
        description={statusLabel}
        href={href}
      />
    </CardSection>
  );
};

export { PreferencesSupporterItems };
