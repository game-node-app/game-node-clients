"use client";

import { Button, Group, Modal, Radio, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  BaseModalProps,
  createErrorNotification,
  EUserRoles,
  invalidateReportQueries,
  useUserRoles,
} from "@repo/ui";
import {
  HandleReportRequestDto,
  ReportDetailDto,
  ReportService,
} from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";

type ContentAction = HandleReportRequestDto.contentAction;
type UserAction = HandleReportRequestDto.userAction;

interface Props extends BaseModalProps {
  /** Representative report of the target group. */
  reportId: number;
  sourceType: ReportDetailDto.sourceType;
}

const ContentActions = HandleReportRequestDto.contentAction;
const UserActions = HandleReportRequestDto.userAction;

/** What the selected pair does, in one sentence. */
const DECISION_SUMMARIES: Record<string, string> = {
  [`${ContentActions.KEEP}.${UserActions.NONE}`]:
    "This dismisses the report: the content stays visible and the author is not sanctioned.",
  [`${ContentActions.KEEP}.${UserActions.ALERT}`]:
    "This keeps the content and sends an alert to the author.",
  [`${ContentActions.KEEP}.${UserActions.SUSPEND}`]:
    "This keeps the content and suspends the author for 14 days.",
  [`${ContentActions.KEEP}.${UserActions.BAN}`]:
    "This keeps the content and permanently bans the author.",
  [`${ContentActions.REMOVE}.${UserActions.NONE}`]:
    "This removes the content without sanctioning the author.",
  [`${ContentActions.REMOVE}.${UserActions.ALERT}`]:
    "This removes the content and sends an alert to the author.",
  [`${ContentActions.REMOVE}.${UserActions.SUSPEND}`]:
    "This removes the content and suspends the author for 14 days.",
  [`${ContentActions.REMOVE}.${UserActions.BAN}`]:
    "This removes the content and permanently bans the author.",
};

const USER_ACTION_DETAILS: Partial<Record<UserAction, string>> = {
  [UserActions.ALERT]:
    "This will send an alert to the user, " +
    "notifying that they have posted content that goes against our rules.",
  [UserActions.SUSPEND]:
    "This will suspend the user for 14 days. " +
    "Suspensions make the user unable to create or edit reviews, comments, or perform " +
    "direct social interaction with other users. They will still be able to access " +
    "GameNode and manage their library.",
  [UserActions.BAN]:
    "This will permanently ban the user. " +
    "Bans make the user unable to create or edit reviews, comments, or perform " +
    "direct social interaction with other users. They will still be able to access " +
    "GameNode and manage their library.",
};

const ReportHandleConfirmModal = ({
  reportId,
  sourceType,
  opened,
  onClose,
}: Props) => {
  const queryClient = useQueryClient();
  const userRoles = useUserRoles();
  const canBan = userRoles.includes(EUserRoles.ADMIN);

  const [contentAction, setContentAction] = useState<ContentAction | null>(null);
  const [userAction, setUserAction] = useState<UserAction | null>(null);

  const contentIsRemovable = sourceType !== ReportDetailDto.sourceType.PROFILE;

  const summary = useMemo(() => {
    if (!contentAction || !userAction) {
      return undefined;
    }

    return DECISION_SUMMARIES[`${contentAction}.${userAction}`];
  }, [contentAction, userAction]);

  const userActionDetail = userAction
    ? USER_ACTION_DETAILS[userAction]
    : undefined;

  const resetAndClose = () => {
    setContentAction(null);
    setUserAction(null);
    onClose();
  };

  const reportHandleMutation = useMutation({
    mutationFn: async () => {
      if (!contentAction || !userAction) {
        throw new Error("Both a content and an author action are required.");
      }

      await ReportService.reportControllerHandleV1(reportId, {
        contentAction,
        userAction,
      });
    },
    onSuccess: () => {
      notifications.show({
        color: "green",
        message: "Successfully closed report!",
      });
      resetAndClose();
    },
    onError: (error) => {
      createErrorNotification(error);
    },
    onSettled: async () => {
      // A 400 can mean another staff member already closed the target group,
      // so the queue and detail are stale on errors too.
      await invalidateReportQueries(queryClient);
    },
  });

  return (
    <Modal
      opened={opened}
      onClose={resetAndClose}
      title={"Confirm report decision"}
    >
      <Modal.Body>
        <Stack className={"w-full h-full"}>
          <Radio.Group
            value={contentAction ?? undefined}
            onChange={(value) => setContentAction(value as ContentAction)}
            label={"Reported content"}
            description={"Choose what happens to the reported content."}
          >
            <Stack gap={"xs"} mt={"xs"}>
              <Radio value={ContentActions.KEEP} label={"Keep the content"} />
              <Radio
                value={ContentActions.REMOVE}
                label={"Remove the content"}
                description={
                  contentIsRemovable
                    ? "Removing content cannot be undone."
                    : "Profiles are not removed through reports."
                }
                disabled={!contentIsRemovable}
              />
            </Stack>
          </Radio.Group>
          <Radio.Group
            value={userAction ?? undefined}
            onChange={(value) => setUserAction(value as UserAction)}
            label={"Author action"}
            description={"Choose what happens to the author of the content."}
          >
            <Stack gap={"xs"} mt={"xs"}>
              <Radio
                value={UserActions.NONE}
                label={"No action against the author"}
              />
              <Radio value={UserActions.ALERT} label={"Alert the author"} />
              <Radio
                value={UserActions.SUSPEND}
                label={"Suspend the author for 14 days"}
              />
              <Radio
                value={UserActions.BAN}
                label={"Ban the author"}
                description={
                  canBan ? undefined : "Only admins can issue bans."
                }
                disabled={!canBan}
              />
            </Stack>
          </Radio.Group>
          {summary ? (
            <Text>{summary}</Text>
          ) : (
            <Text>
              Select one content action and one author action to continue.
            </Text>
          )}
          {userActionDetail && (
            <Text size={"sm"} c={"dimmed"}>
              {userActionDetail}
            </Text>
          )}
          <Text size={"sm"} c={"dimmed"}>
            This decision closes every open report against this target.
          </Text>
          <Group>
            <Button
              onClick={resetAndClose}
              disabled={reportHandleMutation.isPending}
            >
              Go back
            </Button>
            <Button
              loading={reportHandleMutation.isPending}
              color={"red"}
              onClick={() => {
                reportHandleMutation.mutate();
              }}
              disabled={!contentAction || !userAction}
            >
              Confirm
            </Button>
          </Group>
        </Stack>
      </Modal.Body>
    </Modal>
  );
};

export default ReportHandleConfirmModal;
