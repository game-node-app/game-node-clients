"use client";

import { Fragment } from "react";
import {
  Badge,
  Button,
  Divider,
  Group,
  Paper,
  Stack,
  Text,
  Tooltip,
} from "@mantine/core";
import {
  ReportDetailDto,
  type ReportTargetReportDto,
} from "@repo/wrapper/server";
import { IconExternalLink } from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";
import MainAppLink from "@/components/general/MainAppLink";
import CenteredLoading from "@/components/general/CenteredLoading";
import CenteredErrorMessage from "@/components/general/CenteredErrorMessage";
import ReportHandleConfirmModal from "@/components/report/modal/ReportHandleConfirmModal";
import { HTML_SOURCE_TYPES } from "@/components/report/constants";
import { SnapshotImage } from "@/components/report/SnapshotImage";
import { getReportSourceUrl } from "@/components/report/util/getReportSourceUrl";
import { getSnapshotImageUrls } from "@/components/report/util/getSnapshotImageUrls";
import {
  POST_EDITOR_EXTENSIONS,
  UserAvatarGroup,
  useReport,
  reportCategoryToDescription,
  reportCategoryToString,
  reportSourceTypeToString,
  RichTextContent,
} from "@repo/ui";

interface Props {
  reportId: number;
}

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString("en-US") : "Not recorded";

const getContentActionLabel = (
  action: ReportDetailDto["contentAction"],
): string => {
  switch (action) {
    case ReportDetailDto.contentAction.KEEP:
      return "Content kept";
    case ReportDetailDto.contentAction.REMOVE:
      return "Content removed";
    default:
      return "Not recorded";
  }
};

const getUserActionLabel = (action: ReportDetailDto["userAction"]): string => {
  switch (action) {
    case ReportDetailDto.userAction.NONE:
      return "No user action";
    case ReportDetailDto.userAction.ALERT:
      return "User alerted";
    case ReportDetailDto.userAction.SUSPEND:
      return "User suspended";
    case ReportDetailDto.userAction.BAN:
      return "User banned";
    default:
      return "Not recorded";
  }
};

const SnapshotContent = ({ detail }: { detail: ReportDetailDto }) => {
  const snapshot = detail.targetSnapshot;

  if (!snapshot) {
    return (
      <Text size={"sm"} className={"text-dimmed"}>
        No snapshot was stored for this report.
      </Text>
    );
  }

  const text = snapshot.text?.trim();
  const imageUrls = getSnapshotImageUrls(detail);
  const hasContent = Boolean(text || snapshot.username || imageUrls.length);

  return (
    <Stack gap={"xs"}>
      {snapshot.username && (
        <Text size={"sm"} fw={"bold"} className={"break-words"}>
          {snapshot.username}
        </Text>
      )}
      {text &&
        (HTML_SOURCE_TYPES.has(detail.sourceType) ? (
          <RichTextContent
            content={text}
            className={"text-sm"}
            // Posts keep their images in the HTML, which StarterKit alone drops.
            extensions={
              detail.sourceType === ReportDetailDto.sourceType.POST
                ? POST_EDITOR_EXTENSIONS
                : undefined
            }
          />
        ) : (
          <Text size={"sm"} className={"whitespace-pre-wrap break-words"}>
            {text}
          </Text>
        ))}
      {imageUrls.length > 0 && (
        <Group gap={"xs"} wrap={"wrap"}>
          {imageUrls.map((url, index) => (
            <SnapshotImage key={`${url}-${index}`} src={url} />
          ))}
        </Group>
      )}
      {!hasContent && (
        <Text size={"sm"} className={"text-dimmed"}>
          No snapshot content was stored for this report.
        </Text>
      )}
    </Stack>
  );
};

const SourceLink = ({ detail }: { detail: ReportDetailDto }) => {
  if (!detail.contentExists) {
    return (
      <Text size={"sm"} className={"text-dimmed"}>
        This content no longer exists.
      </Text>
    );
  }

  const sourceUrl = getReportSourceUrl(detail);

  if (!sourceUrl) {
    return (
      <Text size={"sm"} className={"text-dimmed"}>
        This content exists, but there is no link available for it.
      </Text>
    );
  }

  return (
    <MainAppLink href={sourceUrl}>
      <Button variant={"outline"} rightSection={<IconExternalLink size={16} />}>
        Visit content
      </Button>
    </MainAppLink>
  );
};

const ReportRow = ({ report }: { report: ReportTargetReportDto }) => {
  return (
    <Stack gap={4}>
      <Group justify={"space-between"} gap={"xs"} wrap={"wrap"}>
        <UserAvatarGroup
          userId={report.profileUserId}
          avatarProps={{ size: "sm" }}
          groupProps={{ wrap: "nowrap" }}
          textProps={{ size: "sm" }}
        />
        <Group gap={"xs"} wrap={"nowrap"}>
          <Tooltip label={reportCategoryToDescription(report.category)}>
            <Badge variant={"light"} size={"sm"}>
              {reportCategoryToString(report.category)}
            </Badge>
          </Tooltip>
          <Text size={"sm"} className={"text-dimmed"}>
            {formatDate(report.createdAt)}
          </Text>
        </Group>
      </Group>
      {report.reason ? (
        <Text size={"sm"} className={"whitespace-pre-wrap break-words"}>
          {report.reason}
        </Text>
      ) : (
        <Text size={"sm"} className={"text-dimmed"}>
          No reason provided
        </Text>
      )}
    </Stack>
  );
};

const ReportItemDetails = ({ reportId }: Props) => {
  const { data, isLoading, isError } = useReport(reportId);

  const [handleModalOpened, { open, close }] = useDisclosure();

  if (isLoading) {
    return <CenteredLoading message={"Loading..."} />;
  } else if (isError) {
    return (
      <CenteredErrorMessage
        message={"Failed to load data. Please try again."}
      />
    );
  } else if (!data) {
    return null;
  }

  return (
    <Paper className={"w-full"}>
      <ReportHandleConfirmModal
        key={data.id}
        reportId={data.id}
        sourceType={data.sourceType}
        opened={handleModalOpened}
        onClose={close}
      />
      <Stack className={"w-full"} gap={"md"}>
        <div className={"grid w-full grid-cols-1 gap-4 lg:grid-cols-3"}>
          <Paper
            withBorder
            radius={"sm"}
            className={"w-full bg-paper-2 p-4 lg:col-span-2"}
          >
            <Stack gap={"sm"}>
              <Group justify={"space-between"} gap={"xs"} wrap={"wrap"}>
                <Text size={"sm"} className={"text-dimmed"}>
                  Reported content
                </Text>
                <Badge variant={"light"}>
                  {reportSourceTypeToString(data.sourceType)}
                </Badge>
              </Group>
              <SnapshotContent detail={data} />
              <SourceLink detail={data} />
            </Stack>
          </Paper>
          <Paper withBorder radius={"sm"} className={"w-full bg-paper-2 p-4"}>
            <Stack gap={"sm"}>
              <Text size={"sm"} className={"text-dimmed"}>
                Reported user
              </Text>
              <UserAvatarGroup
                avatarProps={{
                  size: "lg",
                }}
                groupProps={{
                  wrap: "nowrap",
                }}
                userId={data.targetProfileUserId}
              />
              <Group gap={"xs"} wrap={"nowrap"}>
                <Text size={"sm"} fw={"bold"}>
                  Status
                </Text>
                <Badge color={data.isClosed ? "green" : "red"}>
                  {data.isClosed ? "Closed" : "Open"}
                </Badge>
              </Group>
              <Button onClick={open} disabled={data.isClosed}>
                Handle
              </Button>
              {data.isClosed && (
                <Text size={"sm"} className={"text-dimmed"}>
                  Report is already closed. No further action needed.
                </Text>
              )}
            </Stack>
          </Paper>
        </div>
        {data.isClosed && (
          <Paper withBorder radius={"sm"} className={"w-full bg-paper-2 p-4"}>
            <Stack gap={"xs"}>
              <Text size={"sm"} className={"text-dimmed"}>
                Decision
              </Text>
              <Group gap={"xs"} wrap={"wrap"}>
                <Text size={"sm"} fw={"bold"}>
                  Content:
                </Text>
                <Text size={"sm"}>
                  {getContentActionLabel(data.contentAction)}
                </Text>
              </Group>
              <Group gap={"xs"} wrap={"wrap"}>
                <Text size={"sm"} fw={"bold"}>
                  User:
                </Text>
                <Text size={"sm"}>{getUserActionLabel(data.userAction)}</Text>
              </Group>
              <Group gap={"xs"} wrap={"wrap"}>
                <Text size={"sm"} fw={"bold"}>
                  Closed by:
                </Text>
                {data.closeProfileUserId ? (
                  <UserAvatarGroup
                    userId={data.closeProfileUserId}
                    avatarProps={{ size: "sm" }}
                    groupProps={{ wrap: "nowrap" }}
                    textProps={{ size: "sm" }}
                  />
                ) : (
                  <Text size={"sm"} className={"text-dimmed"}>
                    Not recorded
                  </Text>
                )}
              </Group>
              <Group gap={"xs"} wrap={"wrap"}>
                <Text size={"sm"} fw={"bold"}>
                  Decided at:
                </Text>
                <Text size={"sm"}>{formatDate(data.decidedAt)}</Text>
              </Group>
            </Stack>
          </Paper>
        )}
        <Paper withBorder radius={"sm"} className={"w-full bg-paper-2 p-4"}>
          <Stack gap={"sm"}>
            <Text size={"sm"} className={"text-dimmed"}>
              Reports ({data.reports.length})
            </Text>
            {data.reports.length === 0 ? (
              <Text size={"sm"} className={"text-dimmed"}>
                No reports found.
              </Text>
            ) : (
              data.reports.map((report, index) => (
                <Fragment key={report.id}>
                  {index > 0 && <Divider />}
                  <ReportRow report={report} />
                </Fragment>
              ))
            )}
          </Stack>
        </Paper>
      </Stack>
    </Paper>
  );
};

export default ReportItemDetails;
