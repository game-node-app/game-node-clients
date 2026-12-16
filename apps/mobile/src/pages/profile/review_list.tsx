import { AppPage } from "@/components/general/AppPage";
import { useTranslation } from "@repo/locales";
import {
  CenteredLoading,
  ProfileReviewListView,
  useUserProfile,
} from "@repo/ui";

interface Props {
  userId: string;
}

const ProfileReviewListPage = ({ userId }: Props) => {
  const { t } = useTranslation();
  const profileQuery = useUserProfile(userId);
  const username = profileQuery.data?.username;
  return (
    <AppPage
      title={
        username
          ? t("reviews.profile.mobileTitle", { username })
          : t("navigation.reviews")
      }
    >
      {profileQuery.isLoading && <CenteredLoading />}
      <div className="pb-6">
        <ProfileReviewListView
          userId={userId}
          layout="mobile"
          showTitle={false}
        />
      </div>
    </AppPage>
  );
};

export default ProfileReviewListPage;
