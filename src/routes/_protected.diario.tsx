import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { BookOpen, ImagePlus, Plus, Search, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/context/AuthContext";
import { friendlyError, useTable } from "@/lib/data";
import { fmtDate, today } from "@/lib/dates";
import { removeFiles, uploadImage } from "@/lib/storage";
import { SignedImg } from "@/components/SignedImg";
import { useConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, PageHeader, PageLoading } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type DiaryEntry = Database["public"]["Tables"]["diary_entries"]["Row"];
const DRAFT_KEY = "meu-cantinho:diary-new-draft";

function readDraft(key: string): Partial<EditorState> | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Partial<EditorState>) : null;
  } catch {
    return null;
  }
}

const searchSchema = z.object({ novo: z.string().optional() });

export const Route = createFileRoute("/_protected/diario")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "Diário — Meu Cantinho" },
      { name: "description", content: "Seu diário pessoal no Meu Cantinho." },
      { property: "og:title", content: "Diário — Meu Cantinho" },
      { property: "og:description", content: "Seu diário pessoal no Meu Cantinho." },
    ],
  }),
  component: DiaryPage,
});

interface EditorState {
  title: string;
  content: string;
  image_urls: string[];
  is_favorite: boolean;
  entry_date: string;
}

function DiaryEditorDialog({
  entry,
  onClose,
  onCreate,
  onSaved,
}: {
  entry: Partial<DiaryEntry>;
  onClose: () => void;
  onCreate: (values: Record<string, unknown>) => Promise<DiaryEntry | null>;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  // Each account keeps its own unfinished entry on a shared device.
  const draftKey = `${DRAFT_KEY}:${user?.id ?? "anon"}`;
  const [id, setId] = useState<string | null>(entry.id ?? null);
  const [v, setV] = useState<EditorState>(() => {
    if (entry.id) {
      return {
        title: entry.title ?? "",
        content: entry.content ?? "",
        image_urls: entry.image_urls ?? [],
        is_favorite: Boolean(entry.is_favorite),
        entry_date: entry.entry_date ?? today(),
      };
    }
    // Drafts from before each account had its own were shared by everyone on the device.
    localStorage.removeItem(DRAFT_KEY);
    const draft = readDraft(draftKey);
    if (draft) {
      return {
        title: draft.title ?? "",
        content: draft.content ?? "",
        image_urls: Array.isArray(draft.image_urls) ? draft.image_urls : [],
        is_favorite: Boolean(draft.is_favorite),
        entry_date: draft.entry_date ?? today(),
      };
    }
    return { title: "", content: "", image_urls: [], is_favorite: false, entry_date: today() };
  });
  const [saveState, setSaveState] = useState<"" | "rascunho" | "salvando" | "salvo">("");
  const [busy, setBusy] = useState(false);
  const firstRun = useRef(true);
  // What the saved entry looks like, so an unchanged entry is never sent again.
  const savedSnapshot = useRef(entry.id ? JSON.stringify(v) : "");
  const creatingRef = useRef(false);
  // The page hands new callbacks on every render; reading them through a ref keeps
  // the autosave from starting over each time the list refreshes.
  const callbacks = useRef({ onCreate, onSaved });
  callbacks.current = { onCreate, onSaved };
  // The save still waiting for the typing pause, so closing can send it right away.
  const pendingSave = useRef<(() => Promise<void>) | null>(null);

  const create = useCallback(
    async (values: EditorState): Promise<boolean> => {
      if (creatingRef.current) return false;
      creatingRef.current = true;
      const row = await callbacks.current.onCreate({ ...values, title: values.title.trim() });
      creatingRef.current = false;
      if (!row) return false;
      savedSnapshot.current = JSON.stringify(values);
      setId(row.id);
      setSaveState("salvo");
      localStorage.removeItem(draftKey);
      callbacks.current.onSaved();
      return true;
    },
    [draftKey],
  );

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const hasTitle = Boolean(v.title.trim());
    pendingSave.current = null;

    if (!id) {
      localStorage.setItem(draftKey, JSON.stringify(v));
      if (!hasTitle) {
        setSaveState(v.content.trim() || v.image_urls.length > 0 ? "rascunho" : "");
        return;
      }
      setSaveState("salvando");
      const timer = setTimeout(async () => {
        if (!(await create(v))) setSaveState("rascunho");
      }, 1100);
      return () => clearTimeout(timer);
    }

    const snapshot = JSON.stringify(v);
    if (!hasTitle || snapshot === savedSnapshot.current) return;
    setSaveState("salvando");
    const run = async () => {
      pendingSave.current = null;
      const { error } = await supabase
        .from("diary_entries")
        .update({
          title: v.title.trim(),
          content: v.content,
          image_urls: v.image_urls,
          is_favorite: v.is_favorite,
        })
        .eq("id", id);
      if (error) {
        toast.error(`Não foi possível salvar: ${friendlyError(error.message)}`);
        setSaveState("");
      } else {
        savedSnapshot.current = snapshot;
        setSaveState("salvo");
        callbacks.current.onSaved();
      }
    };
    pendingSave.current = run;
    const timer = setTimeout(() => void run(), 850);
    return () => clearTimeout(timer);
  }, [v, id, draftKey, create]);

  const handleClose = async () => {
    await pendingSave.current?.();
    onClose();
  };

  const manualSave = async () => {
    if (!v.title.trim()) {
      toast.error("Dê um título para a entrada.");
      return;
    }
    setBusy(true);
    const created = await create(v);
    setBusy(false);
    if (created) toast.success("Entrada salva! Daqui em diante salvamos automaticamente.");
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files || !user) return;
    try {
      const paths: string[] = [];
      for (const file of Array.from(files)) {
        paths.push(await uploadImage(user.id, file, "diario"));
      }
      setV((prev) => ({ ...prev, image_urls: [...prev.image_urls, ...paths] }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar foto.");
    }
  };

  const dropPhoto = (path: string) => {
    setV((prev) => ({ ...prev, image_urls: prev.image_urls.filter((p) => p !== path) }));
    void removeFiles(path);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && void handleClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">
            {id ? "Editar entrada" : "Nova entrada"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground" aria-live="polite">
              {fmtDate(v.entry_date)}
              {saveState === "rascunho" && " · rascunho salvo localmente"}
              {saveState === "salvando" && " · salvando…"}
              {saveState === "salvo" && " · salvo ✓"}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("rounded-full", v.is_favorite && "text-amber-500")}
              onClick={() => setV((prev) => ({ ...prev, is_favorite: !prev.is_favorite }))}
              aria-label="Favoritar entrada"
            >
              <Star className="size-4" fill={v.is_favorite ? "currentColor" : "none"} />
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="diary-title">Título</Label>
            <Input
              id="diary-title"
              maxLength={140}
              value={v.title}
              onChange={(e) => setV((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Como foi o seu dia?"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="diary-content">Texto</Label>
            <Textarea
              id="diary-content"
              rows={9}
              value={v.content}
              onChange={(e) => setV((prev) => ({ ...prev, content: e.target.value }))}
              placeholder="Querido diário…"
              className="leading-relaxed"
            />
          </div>

          <div className="space-y-1.5">
            <Label>Fotos da entrada</Label>
            <div className="flex flex-wrap gap-2">
              {v.image_urls.map((p) => (
                <div
                  key={p}
                  className="relative size-20 overflow-hidden rounded-xl border bg-secondary"
                >
                  <SignedImg path={p} alt="Foto do diário" className="size-full object-cover" />
                  <button
                    type="button"
                    onClick={() => dropPhoto(p)}
                    aria-label="Remover foto"
                    className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black/60 text-white"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
              <label className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-xs text-muted-foreground hover:border-primary hover:text-primary">
                <ImagePlus className="size-5" />
                <span>Foto</span>
                <input
                  type="file"
                  hidden
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => {
                    void addPhotos(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" className="rounded-full" onClick={() => void handleClose()}>
              {id ? "Fechar" : "Cancelar"}
            </Button>
            {!id && (
              <Button className="rounded-full" disabled={busy} onClick={() => void manualSave()}>
                {busy ? "Salvando…" : "Salvar entrada"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DiaryPage() {
  const { novo } = Route.useSearch();
  const navigate = useNavigate();
  const { rows, loading, add, remove, update, reload } = useTable("diary_entries", {
    order: "entry_date",
    asc: false,
  });
  const { confirm, dialog } = useConfirmDialog();
  const [editing, setEditing] = useState<Partial<DiaryEntry> | null>(novo ? {} : null);
  const [query, setQuery] = useState("");
  const [oldestFirst, setOldestFirst] = useState(false);
  const [onlyFav, setOnlyFav] = useState(false);

  const closeEditor = () => {
    setEditing(null);
    if (novo) void navigate({ to: "/diario", search: {}, replace: true });
  };

  const list = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = rows.filter(
      (e) =>
        (!onlyFav || e.is_favorite) &&
        (!term || e.title.toLowerCase().includes(term) || e.content.toLowerCase().includes(term)),
    );
    return oldestFirst ? [...filtered].reverse() : filtered;
  }, [rows, query, oldestFirst, onlyFav]);

  const handleDelete = async (entry: DiaryEntry) => {
    const ok = await confirm(`Excluir a entrada “${entry.title}”? Isso não pode ser desfeito.`);
    if (!ok) return;
    if (await remove(entry.id)) {
      await removeFiles(entry.image_urls ?? []);
      toast.success("Entrada excluída.");
    }
  };

  return (
    <div>
      <PageHeader title="Meu diário" subtitle="Seus pensamentos, do seu jeito.">
        <Button className="rounded-full" onClick={() => setEditing({})}>
          <Plus className="mr-1.5 size-4" /> Nova entrada
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar no diário…"
            className="rounded-full pl-9"
            aria-label="Pesquisar no diário"
          />
        </div>
        <Button
          variant={onlyFav ? "default" : "outline"}
          size="sm"
          className="rounded-full"
          onClick={() => setOnlyFav((v) => !v)}
        >
          ★ Favoritas
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full"
          onClick={() => setOldestFirst((v) => !v)}
        >
          {oldestFirst ? "Mais antigas primeiro" : "Mais recentes primeiro"}
        </Button>
      </div>

      {loading ? (
        <PageLoading />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="size-6" />}
          text={
            query || onlyFav
              ? "Nenhuma entrada encontrada com esses filtros."
              : "Seu diário está em branco. Que tal escrever a primeira página?"
          }
          action={
            !query && !onlyFav ? (
              <Button className="rounded-full" onClick={() => setEditing({})}>
                <Plus className="mr-1.5 size-4" /> Escrever primeira entrada
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((entry) => (
            <Card
              key={entry.id}
              onClick={() => setEditing(entry)}
              className="cantinho-card cursor-pointer overflow-hidden border bg-card transition-transform hover:-translate-y-0.5"
            >
              {entry.image_urls?.[0] && (
                <SignedImg
                  path={entry.image_urls[0]}
                  alt={entry.title}
                  className="h-40 w-full object-cover"
                />
              )}
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">
                    {fmtDate(entry.entry_date)}
                    {entry.image_urls.length > 1 && ` · ${entry.image_urls.length} fotos`}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn("size-7 rounded-full", entry.is_favorite && "text-amber-500")}
                      aria-label="Favoritar"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        void update(entry.id, { is_favorite: !entry.is_favorite });
                      }}
                    >
                      <Star className="size-4" fill={entry.is_favorite ? "currentColor" : "none"} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 rounded-full text-muted-foreground hover:text-destructive"
                      aria-label="Excluir"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        void handleDelete(entry);
                      }}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  {entry.title}
                </h3>
                <p className="line-clamp-3 whitespace-pre-wrap text-sm text-muted-foreground">
                  {entry.content}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <DiaryEditorDialog
          entry={editing}
          onClose={closeEditor}
          onCreate={add}
          onSaved={() => void reload()}
        />
      )}
      {dialog}
    </div>
  );
}
