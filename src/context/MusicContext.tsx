import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { toEmbedUrl, withAutoplay } from "@/lib/links";

export interface Track {
  /** The Spotify or YouTube link the user saved. */
  url: string;
  title: string;
  /** Address of the player, ready to start. */
  src: string;
}

interface MusicContextValue {
  track: Track | null;
  /** Starts the link in the player that stays on screen across pages. False when it is not playable. */
  play: (url: string, title?: string) => boolean;
  stop: () => void;
}

const MusicCtx = createContext<MusicContextValue | null>(null);

export function useMusic(): MusicContextValue {
  const ctx = useContext(MusicCtx);
  if (!ctx) throw new Error("useMusic must be used inside MusicProvider");
  return ctx;
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const [track, setTrack] = useState<Track | null>(null);

  const play = useCallback((url: string, title?: string) => {
    const embed = toEmbedUrl(url);
    if (!embed) return false;
    setTrack({ url, title: title?.trim() || "Minha música", src: withAutoplay(embed) });
    return true;
  }, []);
  const stop = useCallback(() => setTrack(null), []);

  const value = useMemo(() => ({ track, play, stop }), [track, play, stop]);
  return <MusicCtx.Provider value={value}>{children}</MusicCtx.Provider>;
}
