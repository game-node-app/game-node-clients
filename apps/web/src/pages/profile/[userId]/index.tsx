import type { GetServerSidePropsContext } from "next";
import { ProfilePageView } from "@/components/profile/ProfilePageView";
import {
  getProfilePropsByUserId,
  type ProfilePageProps,
} from "@/util/profilePage";

export async function getServerSideProps(ctx: GetServerSidePropsContext) {
  return getProfilePropsByUserId(ctx.query.userId as string);
}

const Index = ({ userId, seoProfile }: ProfilePageProps) => (
  <ProfilePageView userId={userId} seoProfile={seoProfile} />
);

export default Index;
