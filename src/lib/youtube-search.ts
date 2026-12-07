export interface SongHit {
  id: string;
  title: string;
  channel: string;
  duration: string;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function dig(v: unknown, ...path: string[]): unknown {
  let cur = v;
  for (const key of path) {
    if (!isRecord(cur)) return undefined;
    cur = cur[key];
  }
  return cur;
}

function runsText(v: unknown): string {
  const runs = dig(v, "runs");
  if (!Array.isArray(runs)) return "";
  return runs
    .map((r) => {
      const text = dig(r, "text");
      return typeof text === "string" ? text : "";
    })
    .join("")
    .trim();
}

/** Picks the playable videos out of a YouTube search answer, in the order YouTube ranked them. */
export function parseYoutubeSearch(json: unknown, limit = 6): SongHit[] {
  const sections = dig(
    json,
    "contents",
    "twoColumnSearchResultsRenderer",
    "primaryContents",
    "sectionListRenderer",
    "contents",
  );
  if (!Array.isArray(sections)) return [];
  const hits: SongHit[] = [];
  for (const section of sections) {
    const items = dig(section, "itemSectionRenderer", "contents");
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      const video = dig(item, "videoRenderer");
      const id = dig(video, "videoId");
      const title = runsText(dig(video, "title"));
      if (typeof id !== "string" || !/^[\w-]{11}$/.test(id) || !title) continue;
      const duration = dig(video, "lengthText", "simpleText");
      hits.push({
        id,
        title,
        channel: runsText(dig(video, "ownerText")),
        duration: typeof duration === "string" ? duration : "",
      });
      if (hits.length >= limit) return hits;
    }
  }
  return hits;
}

export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
}
