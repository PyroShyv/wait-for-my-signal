import { describe, expect, it } from "vitest";
import { parseYoutubeSearch, youtubeWatchUrl } from "@/lib/youtube-search";
import { toEmbedUrl, withAutoplay } from "@/lib/links";

const video = (id: string, title: string) => ({
  videoRenderer: {
    videoId: id,
    title: { runs: [{ text: title }] },
    ownerText: { runs: [{ text: "Canal" }] },
    lengthText: { simpleText: "4:40" },
  },
});

const answer = (items: unknown[]) => ({
  contents: {
    twoColumnSearchResultsRenderer: {
      primaryContents: {
        sectionListRenderer: { contents: [{ itemSectionRenderer: { contents: items } }] },
      },
    },
  },
});

describe("song search by name", () => {
  it("lists the videos YouTube found, skipping ads and channels", () => {
    const hits = parseYoutubeSearch(
      answer([{ adSlotRenderer: {} }, video("dQw4w9WgXcQ", "Evidências"), { channelRenderer: {} }]),
    );
    expect(hits).toEqual([
      { id: "dQw4w9WgXcQ", title: "Evidências", channel: "Canal", duration: "4:40" },
    ]);
  });

  it("keeps only the first results and ignores broken ids", () => {
    const items = [
      video("bad id", "x"),
      ...Array.from({ length: 9 }, (_, i) => video(`abcdefghij${i}`, `m${i}`)),
    ];
    expect(parseYoutubeSearch(answer(items), 3).map((h) => h.id)).toEqual([
      "abcdefghij0",
      "abcdefghij1",
      "abcdefghij2",
    ]);
  });

  it("returns nothing for an unexpected answer", () => {
    expect(parseYoutubeSearch(null)).toEqual([]);
    expect(parseYoutubeSearch({ contents: "x" })).toEqual([]);
  });

  it("a chosen song becomes a player that starts by itself", () => {
    const embed = toEmbedUrl(youtubeWatchUrl("dQw4w9WgXcQ"));
    expect(embed).toBe("https://www.youtube.com/embed/dQw4w9WgXcQ");
    expect(withAutoplay(embed ?? "")).toBe("https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1");
    expect(withAutoplay("https://www.youtube.com/embed/videoseries?list=PL1")).toBe(
      "https://www.youtube.com/embed/videoseries?list=PL1&autoplay=1",
    );
    expect(withAutoplay("https://open.spotify.com/embed/track/x")).toBe(
      "https://open.spotify.com/embed/track/x",
    );
  });
});
