import { parseYoutubeSearch, type SongHit } from "./youtube-search";

/** Asks YouTube for videos matching the text. Throws when YouTube does not answer. */
export async function searchYoutube(query: string): Promise<SongHit[]> {
  const res = await fetch("https://www.youtube.com/youtubei/v1/search?prettyPrint=false", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      context: {
        client: { clientName: "WEB", clientVersion: "2.20240101.00.00", hl: "pt", gl: "BR" },
      },
      query,
      // Only videos, no channels or playlists.
      params: "EgIQAQ%3D%3D",
    }),
  });
  if (!res.ok) {
    console.error(`YouTube search failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
    throw new Error("YouTube search failed");
  }
  return parseYoutubeSearch(await res.json());
}
