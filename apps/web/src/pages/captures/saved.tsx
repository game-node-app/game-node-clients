import { Stack } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { BackToTopButton, CapturesSavedPageView, SessionAuth } from "@repo/ui";
import { OpenGraph } from "@/components/general/OpenGraph";

const CapturesSavedPage = () => {
  const { t } = useTranslation();

  return (
    <>
      <OpenGraph
        title={t("seo.capturesSaved.title")}
        description={t("seo.capturesSaved.description")}
        noIndex
      />
      <SessionAuth>
        <Stack className={"mx-auto w-full max-w-5xl gap-5 pt-4 pb-10"}>
          <BackToTopButton />
          <CapturesSavedPageView />
        </Stack>
      </SessionAuth>
    </>
  );
};

export default CapturesSavedPage;
