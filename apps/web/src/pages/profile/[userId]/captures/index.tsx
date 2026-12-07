import { Box } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { ProfileCapturesPageView } from "@repo/ui";
import { useRouter } from "next/router";
import { ProfileOpenGraph } from "@/components/general/ProfileOpenGraph";
import { getSeoProfileProps, SeoProfileProps } from "@/util/seo";

export const getServerSideProps = getSeoProfileProps();

const ProfileCapturesPage = ({ seoProfile }: SeoProfileProps) => {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = router.query.userId as string;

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
        <ProfileCapturesPageView userId={userId} />
      </Box>
    </>
  );
};

export default ProfileCapturesPage;
