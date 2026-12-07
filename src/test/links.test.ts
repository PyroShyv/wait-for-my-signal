import { describe, expect, it } from "vitest";
import { safeUrl, toEmbedUrl } from "@/lib/links";

describe("favorite links", () => {
  it("accepts web addresses and adds https:// when missing", () => {
    expect(safeUrl("https://exemplo.com/a")).toBe("https://exemplo.com/a");
    expect(safeUrl("exemplo.com")).toBe("https://exemplo.com/");
    expect(safeUrl("exemplo.com:8080/pagina")).toBe("https://exemplo.com:8080/pagina");
  });

  it("refuses anything that is not a web address", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("data:text/html,oi")).toBeNull();
    expect(safeUrl("uma frase qualquer")).toBeNull();
    expect(safeUrl("")).toBeNull();
  });
});

describe("music player links", () => {
  it("turns Spotify links into the player address", () => {
    expect(toEmbedUrl("https://open.spotify.com/playlist/abc123")).toBe(
      "https://open.spotify.com/embed/playlist/abc123",
    );
    expect(toEmbedUrl("https://open.spotify.com/intl-pt/track/xyz")).toBe(
      "https://open.spotify.com/embed/track/xyz",
    );
  });

  it("turns YouTube videos, playlists and short links into the player address", () => {
    expect(toEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe(
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
    );
    expect(toEmbedUrl("https://www.youtube.com/playlist?list=PL123")).toBe(
      "https://www.youtube.com/embed/videoseries?list=PL123",
    );
    expect(toEmbedUrl("https://youtu.be/dQw4w9WgXcQ")).toBe(
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
    );
  });

  it("refuses other sites, look-alike domains and loose text", () => {
    expect(toEmbedUrl("https://exemplo.com/musica")).toBeNull();
    expect(toEmbedUrl("https://notspotify.com/playlist/abc")).toBeNull();
    expect(toEmbedUrl("https://fakeyoutube.com/watch?v=abc")).toBeNull();
    expect(toEmbedUrl("minha playlist")).toBeNull();
  });
});
