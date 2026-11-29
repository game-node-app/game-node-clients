---
"web": patch
"mobile": patch
---

Show the saved review the first time the Review tab of the Edit game modal is opened. The rating and text were only filled in after switching to another tab and back because the form state was written to the parent `review` path while the panel watched `review.rating` and `review.content`.
