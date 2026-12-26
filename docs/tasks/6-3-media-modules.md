# 6.3 Slideshow, gallery and video

**Goal:** the modules with moving parts.

**Depends on:** 6.2
**Read first:** `questions.md` (5), `context/writing-a-module.md`

## Modules

| Module | Holds | Settings |
| --- | --- | --- |
| Slideshow | Slides: photo, mobile photo, heading, text, button label, link | Height, change by itself every 3 to 9 seconds (off at first), dots or numbers |
| Gallery | Image blocks | 2 to 5 columns, 1 or 2 on mobile, image shape, gap, open larger |
| Video | Heading, one video block | Width, cover image |

The Video block is also available in the custom section.

## Video from YouTube

The owner uploads the video to YouTube, copies its link and pastes it here. The page shows YouTube's embedded player.

1. Accept the usual forms: `youtube.com/watch?v=`, `youtu.be/`, `/shorts/`, `/embed/` and `/live/`, with or without extra parts such as a start time. Save `{ service: "youtube", id, start }` and never the pasted text or an `<iframe>` code. `service` leaves room for others later.
2. If someone pastes the whole `<iframe>` code, read the link out of it.
3. Show the owner's cover image, or else the thumbnail straight from YouTube, and a play button. Load the `<iframe>` from `www.youtube-nocookie.com/embed/<id>` only after a press.
4. The frame has a title, a 16:9 shape (9:16 for Shorts) and full screen allowed.
5. Help text by the field: "Set the video to Public or Unlisted on YouTube and allow embedding. Private videos do not play."

## Watch for

- Slideshow: previous, next and pause buttons; no movement for people who ask for less motion; pause on focus and hover; "Slide 2 of 3" for screen readers. Use CSS scroll snapping, with a small script on top.
- In the editor, selecting a slide in the list shows that slide, and it does not change by itself.
- The larger view in the gallery is a `<dialog>`, closes with Escape and returns focus.
- A cover image is optional. The project’s owner chose this on 25 December 2026, and to drop the line about YouTube under the video. Before that, a video without a cover was not shown.
- We cannot tell in advance that a video is private or was removed. YouTube then shows its own message in the frame. The editor has a "Test video" button that plays it.
- If a site-wide content security policy is added, allow frames from `www.youtube-nocookie.com` only, and images from `i.ytimg.com`.

## Checks

- [x] The network log shows no contact with YouTube before play, except for the thumbnail of a video without a cover
- [x] The slideshow works with keyboard, swipe and no JavaScript (slides can be scrolled)
- [x] Every link form above plays the right video, at the start time if there is one. **(person)** The tests prove which video and start time each form gives. The project’s owner watched one play on QA on 25 December 2026
- [x] An address from another site is refused with a clear message
- [x] Screenshot tests at 360, 768 and 1280 px
