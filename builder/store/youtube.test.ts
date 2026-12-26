import { expect, test } from "vitest";
import { playerUrl, readVideo } from "./youtube";

const id = "dQw4w9WgXcQ";

test.each([
  [`https://www.youtube.com/watch?v=${id}`, 0],
  [`https://m.youtube.com/watch?app=desktop&v=${id}&list=PL123&index=2`, 0],
  [`youtube.com/watch?v=${id}&t=90s`, 90],
  [`https://youtu.be/${id}?si=abc&t=75`, 75],
  [`https://www.youtube.com/embed/${id}?start=12`, 12],
  [`https://www.youtube.com/live/${id}?feature=share&t=1h2m3s`, 3723],
  [`https://www.youtube.com/watch?v=${id}#t=2m`, 120],
  [`  <iframe width="560" height="315" src="https://www.youtube.com/embed/${id}?si=x&amp;start=33" title="YouTube video player" allowfullscreen></iframe>`, 33],
  [`<iframe src="//www.youtube-nocookie.com/embed/${id}"></iframe>`, 0],
])("reads %s", (link, start) => {
  expect(readVideo(link)).toEqual({ service: "youtube", id, start });
});

test("a Short is tall", () => {
  expect(readVideo(`https://www.youtube.com/shorts/${id}?feature=share`)).toEqual({ service: "youtube", id, start: 0, tall: true });
});

test.each(["", "hello", "https://vimeo.com/123456789", `https://youtube.com.evil.example/watch?v=${id}`, `https://example.com/?u=https://youtu.be/${id}`, "https://www.youtube.com/@cookies", "https://www.youtube.com/watch?v=short", `javascript:alert("${id}")`, `https://youtu.be/${id}"onload=x`])("refuses %s", (link) => {
  expect(readVideo(link)).toBeNull();
});

test("the player starts where the link said", () => {
  expect(playerUrl({ service: "youtube", id, start: 75 })).toBe(`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0&start=75`);
  expect(playerUrl({ service: "youtube", id, start: 0 })).not.toContain("start=");
});
