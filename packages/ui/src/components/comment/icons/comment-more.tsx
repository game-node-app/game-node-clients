import { createIcon } from "./create-icon"

/** Mais opções */
export const CommentMoreIcon = createIcon("CommentMoreIcon", () => (
  <>
    <circle cx="5" cy="12" r="1.6" stroke="none" style={{ fill: "var(--gnc-line, currentColor)", fillOpacity: "var(--gnc-line-opacity, 1)" }} />
    <circle cx="12" cy="12" r="1.6" stroke="none" style={{ fill: "var(--gnc-line, currentColor)", fillOpacity: "var(--gnc-line-opacity, 1)" }} />
    <circle cx="19" cy="12" r="1.6" stroke="none" style={{ fill: "var(--gnc-line, currentColor)", fillOpacity: "var(--gnc-line-opacity, 1)" }} />
  </>
))

export default CommentMoreIcon
