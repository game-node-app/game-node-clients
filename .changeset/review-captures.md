---
"web": minor
"mobile": minor
"admin": patch
---

Add captures to reviews. The review editor can upload new captures or pick existing ones (up to 10, grouped in blocks of three) and place them between text blocks, with a Capture toolbar action and drag support on desktop. Review cards, the game Reviews tab, profile reviews and the home recent reviews render the referenced captures in order, open them in the capture viewer and show processing, failed, private and spoiler states. Deleting or hiding a capture used in a review warns which reviews it will disappear from. The review endpoints return ready captures and unfinished capture statuses, and the admin app drops the Epic namespace fill panel that called an endpoint the server does not expose.
