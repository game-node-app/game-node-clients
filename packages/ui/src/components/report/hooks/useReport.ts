import { useQuery } from "@tanstack/react-query";
import { ReportService } from "@repo/wrapper/server";

export function useReport(reportId: number) {
  return useQuery({
    queryKey: ["report", reportId],
    queryFn: async () => {
      return ReportService.reportControllerFindOneByIdV1(reportId);
    },
    // The admin QueryClient does not refetch on mount; an invalidated
    // background query must still fetch when its screen opens again.
    refetchOnMount: true,
  });
}
