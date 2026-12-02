import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { FolderPlus, Image as ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/context/AuthContext";
import { useTable } from "@/lib/data";
import { useEditor, validateNovoSearch } from "@/lib/editor";
import { fmtDate, today } from "@/lib/dates";
import { IMAGE_ACCEPT, removeFiles, replaceImage, SignedImg } from "@/lib/storage";
import { useConfirmDialog } from "@/components/ConfirmDialog";
import { NameDescForm } from "@/components/NameDescForm";
import { EmptyState, PageHeader, PageLoading } from "@/components/PageHeader";
import { FilterChips } from "@/components/FilterChips";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type Memory = Database["public"]["Tables"]["memories"]["Row"];
type Album = Database["public"]["Tables"]["albums"]["Row"];
const NO_ALBUM = "__none__";

export const Route = createFileRoute("/_protected/fotos")({
  validateSearch: validateNovoSearch,
  head: () => ({
    meta: [
      { title: "Minhas Fotos — Meu Cantinho" },
      { name: "description", content: "Guarde suas lembranças e álbuns no Meu Cantinho." },
      { property: "og:title", content: "Minhas Fotos — Meu Cantinho" },
      { property: "og:description", content: "Guarde suas lembranças e álbuns no Meu Cantinho." },
    ],
  }),
  component: PhotosPage,
});

function MemoryForm({
  initial,
  albums,
  defaultAlbum,
  onSave,
  onClose,
}: {
  initial: Partial<Memory>;
  albums: Album[];
  defaultAlbum: string;
  onSave: (vals: Record<string, unknown>) => Promise<Memory | null>;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [title, setTitle] = useState(initial.title ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [memoryDate, setMemoryDate] = useState(initial.memory_date ?? today());
  const [albumId, setAlbumId] = useState(initial.album_id ?? (defaultAlbum || NO_ALBUM));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Dê um título para a lembrança.");
      return;
    }
    if (!initial.id && !file) {
      toast.error("Escolha uma foto.");
      return;
    }
    setBusy(true);
    try {
      const imageUrl =
        file && user
          ? await replaceImage(user.id, file, "lembrancas", initial.image_url)
          : (initial.image_url ?? "");
      const ok = await onSave({
        title: title.trim(),
        description: description.trim() || null,
        memory_date: memoryDate || today(),
        album_id: albumId === NO_ALBUM ? null : albumId,
        image_url: imageUrl,
      });
      if (ok) onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar foto.");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="mem-file">{initial.id ? "Trocar foto (opcional)" : "Foto"}</Label>
        <Input
          id="mem-file"
          type="file"
          accept={IMAGE_ACCEPT}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <p className="text-xs text-muted-foreground">JPG, PNG, WEBP ou GIF até 5 MB</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="mem-title">Título</Label>
        <Input
          id="mem-title"
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="mem-desc">Descrição</Label>
        <Textarea
          id="mem-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="mem-date">Data</Label>
          <Input
            id="mem-date"
            type="date"
            value={memoryDate}
            onChange={(e) => setMemoryDate(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Álbum</Label>
          <Select value={albumId} onValueChange={setAlbumId}>
            <SelectTrigger>
              <SelectValue placeholder="Sem álbum" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_ALBUM}>Sem álbum</SelectItem>
              {albums.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  {a.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" className="rounded-full" disabled={busy}>
          {busy ? "Enviando…" : "Salvar"}
        </Button>
      </div>
    </form>
  );
}

function PhotosPage() {
  const mem = useTable("memories", { order: "memory_date", asc: false });
  const alb = useTable("albums", { order: "created_at", asc: true });
  const { confirm, dialog } = useConfirmDialog();
  const [album, setAlbum] = useState("");
  const { editing, setEditing, close: closeMemoryModal } = useEditor<Memory>();
  const [albumEdit, setAlbumEdit] = useState<Partial<Album> | null>(null);
  const [viewing, setViewing] = useState<Memory | null>(null);

  const currentAlbum = alb.rows.find((a) => a.id === album);
  const list = mem.rows.filter((m) => !album || m.album_id === album);

  const deleteMemory = async (m: Memory) => {
    if (await confirm(`Excluir a lembrança “${m.title}”?`)) {
      await removeFiles(m.image_url);
      if (await mem.remove(m.id)) {
        toast.success("Lembrança excluída.");
        setViewing(null);
      }
    }
  };

  const deleteAlbum = async (a: Album) => {
    if (await confirm(`Excluir o álbum “${a.title}”? As fotos continuam salvas em “Todas”.`)) {
      if (await alb.remove(a.id)) {
        setAlbum("");
        void mem.reload();
        toast.success("Álbum excluído.");
      }
    }
  };

  return (
    <div>
      <PageHeader title="Minhas fotos" subtitle="Lembranças que valem guardar.">
        <Button variant="outline" className="rounded-full" onClick={() => setAlbumEdit({})}>
          <FolderPlus className="mr-1.5 size-4" /> Novo álbum
        </Button>
        <Button className="rounded-full" onClick={() => setEditing({})}>
          <Plus className="mr-1.5 size-4" /> Adicionar foto
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-2">
        <FilterChips
          options={[["", "Todas"], ...alb.rows.map((a) => [a.id, a.title] as const)]}
          value={album}
          onChange={setAlbum}
        />
      </div>

      {currentAlbum && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card/70 px-4 py-2.5">
          <span className="text-sm text-muted-foreground">
            {currentAlbum.description || "Álbum sem descrição"}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-full"
              onClick={() => setAlbumEdit(currentAlbum)}
              aria-label="Editar álbum"
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-full text-muted-foreground hover:text-destructive"
              onClick={() => void deleteAlbum(currentAlbum)}
              aria-label="Excluir álbum"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {mem.loading ? (
        <PageLoading />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<ImageIcon className="size-6" />}
          text="Nenhuma foto aqui ainda. Adicione sua primeira lembrança ♡"
        />
      ) : (
        <div className="masonry-grid">
          {list.map((m) => (
            <figure
              key={m.id}
              onClick={() => setViewing(m)}
              className="cantinho-card polaroid-card cursor-pointer border bg-card p-2.5"
            >
              <SignedImg
                path={m.image_url}
                alt={m.title}
                className="w-full rounded-lg object-cover"
              />
              <figcaption className="mt-2 px-1">
                <div className="font-medium text-foreground">{m.title}</div>
                <div className="text-xs text-muted-foreground">{fmtDate(m.memory_date)}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <Dialog open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle className="font-display">{viewing.title}</DialogTitle>
              </DialogHeader>
              <SignedImg
                path={viewing.image_url}
                alt={viewing.title}
                className="max-h-[60vh] w-full rounded-xl bg-secondary/40 object-contain"
              />
              <p className="text-xs text-muted-foreground">
                {fmtDate(viewing.memory_date)}
                {viewing.album_id &&
                  ` · ${alb.rows.find((a) => a.id === viewing.album_id)?.title ?? ""}`}
              </p>
              {viewing.description && (
                <p className="text-sm text-foreground">{viewing.description}</p>
              )}
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                {viewing.album_id && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={async () => {
                      if (viewing.album_id) {
                        await alb.update(viewing.album_id, { cover_url: viewing.image_url });
                        toast.success("Capa do álbum atualizada.");
                      }
                    }}
                  >
                    Usar como capa
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => {
                    setEditing(viewing);
                    setViewing(null);
                  }}
                >
                  <Pencil className="mr-1.5 size-3.5" /> Editar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  className="rounded-full"
                  onClick={() => void deleteMemory(viewing)}
                >
                  <Trash2 className="mr-1.5 size-3.5" /> Excluir
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && closeMemoryModal()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing?.id ? "Editar lembrança" : "Nova lembrança"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <MemoryForm
              initial={editing}
              albums={alb.rows}
              defaultAlbum={album}
              onClose={closeMemoryModal}
              onSave={(vals) => (editing.id ? mem.update(editing.id, vals) : mem.add(vals))}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(albumEdit)} onOpenChange={(open) => !open && setAlbumEdit(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {albumEdit?.id ? "Editar álbum" : "Novo álbum"}
            </DialogTitle>
          </DialogHeader>
          {albumEdit && (
            <NameDescForm
              idPrefix="album"
              nameKey="title"
              initialName={albumEdit.title}
              initialDescription={albumEdit.description}
              emptyMessage="Dê um nome ao álbum."
              onClose={() => setAlbumEdit(null)}
              onSave={(vals) => (albumEdit.id ? alb.update(albumEdit.id, vals) : alb.add(vals))}
            />
          )}
        </DialogContent>
      </Dialog>
      {dialog}
    </div>
  );
}
