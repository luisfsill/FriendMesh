import { youtubeId } from "../photos";

describe("link do YouTube", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?si=x", "dQw4w9WgXcQ"],
    ["https://m.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://vimeo.com/123", null],
    ["https://evil.com/watch?v=dQw4w9WgXcQ", null],
    ["dQw4w9WgXc", null],
  ])("%s", (link, id) => expect(youtubeId(link)).toBe(id));
});
