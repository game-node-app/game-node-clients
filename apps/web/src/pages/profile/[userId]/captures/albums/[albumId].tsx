import { Box } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { ProfileCaptureAlbumPageView } from "@repo/ui";
import { useRouter } from "next/router";
import { ProfileOpenGraph } from "@/components/general/ProfileOpenGraph";
import { getSeoProfileProps, SeoProfileProps } from "@/util/seo";

export const getServerSideProps = getSeoProfileProps();

const ProfileCaptureAlbumPage = ({ seoProfile }: SeoProfileProps) => {
  const { t } = useTranslation();
  const router = useRouter();
  const { userId, albumId } = router.query;

  return (
    <>
      <ProfileOpenGraph
        profile={seoProfile}
        title={t("seo.captures.title", { username: seoProfile?.username })}
        description={t("seo.captures.description", {
          username: seoProfile?.username,
        })}
      />
      <Box className={"w-full h-full mt-3 mb-8"}>
        <ProfileCaptureAlbumPageView
          userId={userId as string}
          albumId={albumId as string}
        />
      </Box>
    </>
  );
};

export default ProfileCaptureAlbumPage;
