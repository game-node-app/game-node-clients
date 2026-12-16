import React from "react";
import { useRouter } from "next/router";
import {
  CenteredLoading,
  ProfileReviewListView,
  useUserProfile,
} from "@repo/ui";
import { useTranslation } from "@repo/locales";
import { ProfileOpenGraph } from "@/components/general/ProfileOpenGraph";
import { getSeoProfileProps, SeoProfileProps } from "@/util/seo";

export const getServerSideProps = getSeoProfileProps();

const Index = ({ seoProfile }: SeoProfileProps) => {
  const { t } = useTranslation();
  const router = useRouter();
  const { userId } = router.query;

  const profileQuery = useUserProfile(userId as string);
  const openGraph = (
    <ProfileOpenGraph
      profile={seoProfile}
      title={t("seo.reviews.title", { username: seoProfile?.username })}
      description={t("seo.reviews.description", {
        username: seoProfile?.username,
      })}
    />
  );
  if (profileQuery.isLoading) {
    return (
      <>
        {openGraph}
        <CenteredLoading className={"mt-4"} />
      </>
    );
  }
  return (
    <>
      {openGraph}
      <div className="w-full py-6">
        <ProfileReviewListView
          userId={userId as string}
          layout="web"
          showBackLink
          username={seoProfile?.username}
        />
      </div>
    </>
  );
};

export default Index;
