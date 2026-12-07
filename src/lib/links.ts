/** Returns a clean http(s) address, adding https:// when missing; null when it is not a link. */
export function safeUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value || /\s/.test(value)) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.hostname.includes(".") ? u.href : null;
  } catch {
    return null;
  }
}

function isHost(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

/** Turns a Spotify or YouTube link into the address of its embeddable player. */
export function toEmbedUrl(rawUrl: string): string | null {
  let u: URL;
  try {
    u = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (isHost(u.hostname, "spotify.com")) {
    const path = u.pathname.replace(/^\/intl-[a-z-]+/i, "").replace(/^\/embed/, "");
    return path.length > 1 ? `https://open.spotify.com/embed${path}` : null;
  }
  if (isHost(u.hostname, "youtube.com")) {
    const list = u.searchParams.get("list");
    if (list) return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(list)}`;
    const video = u.searchParams.get("v");
    if (video) return `https://www.youtube.com/embed/${encodeURIComponent(video)}`;
    return null;
  }
  if (u.hostname === "youtu.be" && u.pathname.length > 1) {
    return `https://www.youtube.com/embed/${encodeURIComponent(u.pathname.slice(1))}`;
  }
  return null;
}

/** Makes a YouTube player address start by itself; other players are returned unchanged. */
export function withAutoplay(embedUrl: string): string {
  const u = new URL(embedUrl);
  if (!isHost(u.hostname, "youtube.com")) return embedUrl;
  u.searchParams.set("autoplay", "1");
  return u.href;
}
