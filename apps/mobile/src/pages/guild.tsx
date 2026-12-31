import { AppPage } from "@/components/general/AppPage";
import { useSearchParameters } from "@/components/general/hooks/useSearchParameters";
import { useTranslation } from "@repo/locales";
import { GuildView, TitleGuildIcon } from "@repo/ui";

const GUILD_TABS = [
  "board",
  "accepted",
  "completed",
  "arcs",
  "bounties",
  "emporium",
] as const;

type GuildTab = (typeof GUILD_TABS)[number];

function isGuildTab(value: string | null): value is GuildTab {
  return value !== null && (GUILD_TABS as readonly string[]).includes(value);
}

const GuildPage = () => {
  const { t } = useTranslation();
  const searchParameters = useSearchParameters();
  const tab = searchParameters.get("tab");
  const bountyId = searchParameters.get("bountyId");

  return (
    <AppPage titleIcon={TitleGuildIcon} title={t("navigation.guild")} withSearch={false}>
      <GuildView
        supporterHref="/preferences/supporter"
        initialTab={isGuildTab(tab) ? tab : undefined}
        bountyId={bountyId ?? undefined}
      />
    </AppPage>
  );
};

export default GuildPage;
