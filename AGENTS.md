<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Data reads and writes for the user's tables go through the hooks in `src/lib/data.ts` (React Query). Why: every screen and widget shares one cache, so a change in one place shows in all the others. Query keys start with the table name; invalidate by that prefix.
- Pure logic (dates, streaks, task order, links, theme values, upload rules, auth messages) lives in plain `src/lib/*.ts` files with a test in `src/test/`. Why: components stay thin and the rules are checked without a browser.
- Component files export only components; shared constants, types and helpers go in `src/lib/`. Why: keeps fast refresh working and avoids import cycles.
- Depend on `user.id`, never on the `user` or `session` object, in effects and query keys. Why: the session object is replaced on every token refresh and would reload everything.
- Replace or delete a stored file only after the row that points to it was saved or removed. Why: a failed save must not leave a row pointing at a deleted image.
- Keep only the `src/components/ui` components that are imported; add one (and its package) when first needed. Why: unused template components and packages were removed on purpose.
- The music player is the single iframe in `MusicDock`, mounted in `AppLayout` and driven by `MusicContext`; widgets and pages only call `play`/`stop`. Why: an iframe inside a page stops when the page changes.
- Song search by name calls YouTube's keyless web search from `src/lib/music.server.ts`, behind a signed-in server function. Why: no API key to manage; if YouTube blocks it, swap this one file for the official API.
