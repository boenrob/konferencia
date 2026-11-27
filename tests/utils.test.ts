import { describe, expect, it } from "vitest";
import { parseLocalDateTime } from "@/lib/timezone";
import { slugify, toInputDateTime } from "@/lib/format";
import { embedUrl } from "@/lib/video";

describe("időzóna", () => {
  it("téli idő (UTC+1)", () => {
    expect(parseLocalDateTime("2027-01-10T09:30").toISOString()).toBe("2027-01-10T08:30:00.000Z");
  });
  it("nyári idő (UTC+2)", () => {
    expect(parseLocalDateTime("2027-07-10T09:30").toISOString()).toBe("2027-07-10T07:30:00.000Z");
  });
  it("oda-vissza konverzió", () => {
    expect(toInputDateTime(parseLocalDateTime("2027-03-28T10:15"))).toBe("2027-03-28T10:15");
  });
});

describe("segédfüggvények", () => {
  it("slugify ékezetekkel", () => {
    expect(slugify("Digitális Jövő – 2027!")).toBe("digitalis-jovo-2027");
  });
  it("YouTube és Vimeo beágyazás", () => {
    expect(embedUrl("https://www.youtube.com/watch?v=abc123")).toBe("https://www.youtube-nocookie.com/embed/abc123");
    expect(embedUrl("https://youtu.be/xyz")).toBe("https://www.youtube-nocookie.com/embed/xyz");
    expect(embedUrl("https://vimeo.com/12345")).toBe("https://player.vimeo.com/video/12345");
    expect(embedUrl("https://example.com/v.mp4")).toBeNull();
  });
});
