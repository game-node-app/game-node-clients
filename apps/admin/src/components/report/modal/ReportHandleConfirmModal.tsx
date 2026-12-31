"use client";

import {
  Button,
  Checkbox,
  Group,
  Modal,
  Radio,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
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
import { useState } from "react";

type ContentAction = HandleReportRequestDto.contentAction;
type UserAction = HandleReportRequestDto.userAction;
type ProfileField = NonNullable<
  HandleReportRequestDto["profileFields"]
>[number];

interface Props extends BaseModalProps {
  /** Representative report of the target group. */
  reportId: number;
  sourceType: ReportDetailDto.sourceType;
}

const ContentActions = HandleReportRequestDto.contentAction;
const UserActions = HandleReportRequestDto.userAction;

const PROFILE_FIELD_OPTIONS: { value: ProfileField; label: string }[] = [
  { value: "bio", label: "Bio" },
  { value: "avatar", label: "Profile picture" },
  { value: "banner", label: "Banner" },
  { value: "username", label: "Username (replaced with a random one)" },
];

const AUTHOR_MESSAGE_MAX_LENGTH = 240;

const USER_ACTION_SUMMARIES: Record<UserAction, string> = {
  [UserActions.NONE]: "without sanctioning the author",
  [UserActions.ALERT]: "and sends an alert to the author",
  [UserActions.SUSPEND]: "and suspends the author for 14 days",
  [UserActions.BAN]: "and permanently bans the author",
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

  const [profileFields, setProfileFields] = useState<ProfileField[]>([]);
  const [authorMessage, setAuthorMessage] = useState("");

  const isProfile = sourceType === ReportDetailDto.sourceType.PROFILE;
  const clearsProfile = isProfile && contentAction === ContentActions.REMOVE;
  const isDismissal =
    contentAction === ContentActions.KEEP && userAction === UserActions.NONE;
  const isComplete =
    !!contentAction &&
    !!userAction &&
    (!clearsProfile || profileFields.length > 0);
  // A dismissal sends no notification, so there is nothing to attach a message to.
  const notifiesAuthor = !!contentAction && !!userAction && !isDismissal;

  const getSummary = () => {
    if (!contentAction || !userAction) return undefined;
    if (isDismissal) {
      return "This dismisses the report: the content stays visible and the author is not sanctioned.";
    }

    const contentSummary = clearsProfile
      ? "clears the selected profile parts"
      : contentAction === ContentActions.REMOVE
        ? "removes the content"
        : "keeps the content";
    return `This ${contentSummary} ${USER_ACTION_SUMMARIES[userAction]}.`;
  };
  const summary = getSummary();

  const userActionDetail = userAction
    ? USER_ACTION_DETAILS[userAction]
    : undefined;

  const resetAndClose = () => {
    setContentAction(null);
    setUserAction(null);
    setProfileFields([]);
    setAuthorMessage("");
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
        ...(clearsProfile && { profileFields }),
        ...(notifiesAuthor &&
          authorMessage.trim() && { authorMessage: authorMessage.trim() }),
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
                label={
                  isProfile ? "Clear parts of the profile" : "Remove the content"
                }
                description={"Removing content cannot be undone."}
              />
            </Stack>
          </Radio.Group>
          {clearsProfile && (
            <Checkbox.Group
              value={profileFields}
              onChange={(value) => setProfileFields(value as ProfileField[])}
              label={"Profile parts to clear"}
            >
              <Stack gap={"xs"} mt={"xs"}>
                {PROFILE_FIELD_OPTIONS.map((option) => (
                  <Checkbox key={option.value} {...option} />
                ))}
              </Stack>
            </Checkbox.Group>
          )}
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
          {notifiesAuthor && (
            <Textarea
              value={authorMessage}
              onChange={(event) => setAuthorMessage(event.currentTarget.value)}
              label={"Message to the author"}
              description={`Optional. Shown in the notification as plain text (${authorMessage.length}/${AUTHOR_MESSAGE_MAX_LENGTH}). Say what broke the rules and what to change.`}
              maxLength={AUTHOR_MESSAGE_MAX_LENGTH}
              autosize
              minRows={2}
            />
          )}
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
              disabled={!isComplete}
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
