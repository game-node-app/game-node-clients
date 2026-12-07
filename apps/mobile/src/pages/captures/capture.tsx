import { useState } from "react";
import { AppPage } from "@/components/general/AppPage";
import { useIonViewWillEnter } from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { CapturePermalinkView } from "@repo/ui";

interface Props {
  captureId: string;
}

/**
 * Shared capture link (`/captures/:captureId`), reached from the website's
 * Share URL through Android App Links.
 */
const CapturePage = ({ captureId }: Props) => {
  const { t } = useTranslation();
  // Ionic keeps this page mounted under the author's gallery the viewer closes
  // into; remounting on re-entry reopens the viewer when the user comes back.
  const [visit, setVisit] = useState(0);
  useIonViewWillEnter(() => setVisit((current) => current + 1));

  return (
    <AppPage
      title={t("captures.common.title")}
      withBackButton
      withSearch={false}
    >
      <CapturePermalinkView key={visit} captureId={captureId} />
    </AppPage>
  );
};

export default CapturePage;
