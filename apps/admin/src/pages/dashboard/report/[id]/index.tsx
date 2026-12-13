import { useRouter } from "next/router";
import { PageContainer } from "@/components/PageContainer/PageContainer";
import ReportItemDetails from "@/components/report/details/ReportItemDetails";
import CenteredLoading from "@/components/general/CenteredLoading";
import CenteredErrorMessage from "@/components/general/CenteredErrorMessage";

const REPORT_ID_PATTERN = /^[1-9]\d*$/;

const Page = () => {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : undefined;
  const reportId =
    id !== undefined && REPORT_ID_PATTERN.test(id) ? Number(id) : undefined;

  return (
    <PageContainer
      title={reportId !== undefined ? `Report ${reportId}` : "Report"}
      items={[
        { label: "Reports", href: "/dashboard/report" },
        ...(reportId !== undefined
          ? [
              {
                label: `Report ${reportId}`,
                href: `/dashboard/report/${reportId}`,
              },
            ]
          : []),
      ]}
    >
      {!router.isReady ? (
        <CenteredLoading message={"Loading..."} />
      ) : reportId === undefined ? (
        <CenteredErrorMessage message={"Invalid report id."} />
      ) : (
        <ReportItemDetails reportId={reportId} />
      )}
    </PageContainer>
  );
};

export default Page;
