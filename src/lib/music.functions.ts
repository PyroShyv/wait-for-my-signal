import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { SongHit } from "./youtube-search";
import { searchYoutube } from "./music.server";

export const searchSongs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ query: z.string().trim().min(2).max(120) }).parse(d))
  .handler(async ({ data }): Promise<{ songs: SongHit[]; error: boolean }> => {
    try {
      return { songs: await searchYoutube(data.query), error: false };
    } catch (err) {
      console.error(err);
      return { songs: [], error: true };
    }
  });
