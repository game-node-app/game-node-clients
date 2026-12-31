import { AppPage } from "@/components/general/AppPage";
import { blobToBase64 } from "@/util/imageUtils";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { useTranslation } from "@repo/locales";
import { SessionAuth, WrappedRecapScreen, type RecapPeriod, TitleWrappedIcon } from "@repo/ui";
import { useLocation } from "react-router-dom";

const RECAP_PERIODS: RecapPeriod[] = ["week", "month", "year"];

const WrappedHomePage = () => {
  const { t } = useTranslation();
  // `?period=year` comes from the home screen widgets, which summarise the last 12 months.
  const requested = new URLSearchParams(useLocation().search).get("period");
  const initialPeriod = RECAP_PERIODS.find((period) => period === requested);

  return (
    <AppPage titleIcon={TitleWrappedIcon} title={t("navigation.wrapped")} withMenuButton>
      <SessionAuth>
        <WrappedRecapScreen
          initialPeriod={initialPeriod}
          onShare={async (file, back) => {
            const uris: string[] = [];
            for (const item of back ? [file, back] : [file]) {
              const cached = await Filesystem.writeFile({
                path: item.name,
                data: await blobToBase64(item),
                directory: Directory.Cache,
              });
              uris.push(cached.uri);
            }

            await Share.share({
              title: t("mobile.wrapped.sharePrompt"),
              dialogTitle: t("mobile.wrapped.shareDescription"),
              ...(back ? { files: uris } : { url: uris[0] }),
            });
          }}
        />
      </SessionAuth>
    </AppPage>
  );
};

export default WrappedHomePage;
