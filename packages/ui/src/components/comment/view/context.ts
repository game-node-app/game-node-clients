import { createContext, useContext } from "react";

export interface CommentContextProps {
  // User id of the owner of the currently replied comment
  repliedCommentProfileUserId: string | undefined;
  // Id of the currently replied comment
  repliedCommentId: string | undefined;
  // Id of the reply being answered, when it is not the thread's first comment
  replyToId?: string;
  // True when answering a reply: the composer starts with "@author"
  mentionRepliedUser?: boolean;
  updateContext: (v: Omit<CommentContextProps, "updateContext">) => void;
}

export const CommentsContext = createContext<CommentContextProps>({
  repliedCommentId: undefined,
  repliedCommentProfileUserId: undefined,
  updateContext: () => {
    throw new Error(
      "Comments context not provided! Make sure <CommentsView /> is used as wrapper.",
    );
  },
});

export function useCommentsContext() {
  return useContext(CommentsContext);
}
