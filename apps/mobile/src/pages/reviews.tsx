import { AppPage } from "@/components/general/AppPage";
import { ReviewFeedMobileTopbar, ReviewFeedView } from "@repo/ui";

const ReviewsPage = () => {
  return (
    <AppPage
      topbar={<ReviewFeedMobileTopbar />}
      contentProps={{
        fixedSlotPlacement: "before",
        style: {
          containerType: "inline-size",
          "--gn-home-v5-top-space":
            "calc(var(--ion-safe-area-top, 0px) + 60px)",
          "--padding-top": "var(--gn-home-v5-top-space)",
          "--console-backdrop-pull": "var(--gn-home-v5-top-space)",
        },
      }}
    >
      <ReviewFeedView layout={"mobile"} />
    </AppPage>
  );
};

export default ReviewsPage;
