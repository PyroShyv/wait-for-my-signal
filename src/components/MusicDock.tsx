import { useState } from "react";
import { ChevronDown, ChevronUp, Music, X } from "lucide-react";
import { useMusic } from "@/context/MusicContext";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The one music player of the app. It sits outside the pages, so changing page does not stop it. */
export function MusicDock() {
  const { track, stop } = useMusic();
  const [minimized, setMinimized] = useState(false);
  if (!track) return null;

  return (
    <section
      aria-label="Tocando agora"
      className="cantinho-card fixed right-3 bottom-3 z-30 w-[min(20rem,calc(100vw-1.5rem))] overflow-hidden border bg-card shadow-lg"
    >
      <div className="flex items-center gap-2 px-3 py-2">
        <Music className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-foreground">
          {track.title}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 rounded-full"
          onClick={() => setMinimized((m) => !m)}
          aria-label={minimized ? "Mostrar player" : "Minimizar player"}
        >
          {minimized ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-7 shrink-0 rounded-full"
          onClick={stop}
          aria-label="Parar música"
        >
          <X className="size-4" />
        </Button>
      </div>
      {/* Minimizing only hides the player: removing it would stop the music. */}
      <div className={cn("overflow-hidden", minimized ? "h-0" : "h-[152px]")}>
        <iframe
          key={track.src}
          title="Player de música"
          src={track.src}
          className="h-[152px] w-full border-0"
          allow="autoplay; encrypted-media"
        />
      </div>
    </section>
  );
}
