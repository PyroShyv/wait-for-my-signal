import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Heart, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/context/AuthContext";
import { useTable } from "@/lib/data";
import { safeUrl } from "@/lib/links";
import { removeFiles, uploadImage } from "@/lib/storage";
import { SignedImg } from "@/components/SignedImg";
import { useConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState, PageHeader, PageLoading } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

type Favorite = Database["public"]["Tables"]["favorites"]["Row"];

const FAV_TYPES: Record<string, string> = {
  frase: "Frase",
  imagem: "Imagem",
  link: "Link",
  inspiracao: "Inspiração",
  ideia: "Ideia",
  referencia: "Referência visual",
};

export const Route = createFileRoute("/_protected/favoritos")({
  head: () => ({
    meta: [
      { title: "Favoritos — Meu Cantinho" },
      { name: "description", content: "Frases, links e inspirações no Meu Cantinho." },
      { property: "og:title", content: "Favoritos — Meu Cantinho" },
      { property: "og:description", content: "Frases, links e inspirações no Meu Cantinho." },
    ],
  }),
  component: FavoritesPage,
});

function FavForm({
  initial,
  onSave,
  onClose,
}: {
  initial: Partial<Favorite>;
  onSave: (vals: Record<string, unknown>) => Promise<Favorite | null>;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [type, setType] = useState(initial.type ?? "frase");
  const [title, setTitle] = useState(initial.title ?? "");
  const [content, setContent] = useState(initial.content ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Dê um título.");
      return;
    }
    if (type === "link" && content.trim() && !safeUrl(content.trim())) {
      toast.error("Informe um link válido.");
      return;
    }
    setBusy(true);
    try {
      let imageUrl = initial.image_url ?? null;
      if (file && user) {
        imageUrl = await uploadImage(user.id, file, "favoritos");
      }
      const ok = await onSave({
        type,
        title: title.trim(),
        content: content.trim() || null,
        image_url: imageUrl,
      });
      if (ok) {
        // Only now is the old image safe to throw away.
        if (initial.image_url && initial.image_url !== imageUrl)
          void removeFiles(initial.image_url);
        onClose();
      } else if (imageUrl !== (initial.image_url ?? null)) {
        void removeFiles(imageUrl);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar favorito.");
    }
    setBusy(false);
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="space-y-1.5">
        <Label>Tipo</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(FAV_TYPES).map(([k, l]) => (
              <SelectItem key={k} value={k}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fav-title">Título</Label>
        <Input
          id="fav-title"
          autoFocus
          maxLength={140}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fav-content">{type === "link" ? "Endereço (URL)" : "Conteúdo"}</Label>
        <Textarea
          id="fav-content"
          rows={type === "link" ? 1 : 4}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fav-img">Imagem (opcional)</Label>
        <Input
          id="fav-img"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" className="rounded-full" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit" className="rounded-full" disabled={busy}>
          {busy ? "Salvando…" : "Salvar"}
        </Button>
      </div>
    </form>
  );
}

function FavoritesPage() {
  const { rows, loading, add, update, remove } = useTable("favorites");
  const { confirm, dialog } = useConfirmDialog();
  const [editing, setEditing] = useState<Partial<Favorite> | null>(null);
  const [typeFilter, setTypeFilter] = useState("");

  const list = rows.filter((f) => !typeFilter || f.type === typeFilter);

  const handleDelete = async (f: Favorite) => {
    if (await confirm(`Excluir “${f.title}” dos favoritos?`)) {
      if (await remove(f.id)) {
        await removeFiles(f.image_url);
        toast.success("Favorito excluído.");
      }
    }
  };

  return (
    <div>
      <PageHeader title="Favoritos" subtitle="Frases, links e inspirações para guardar.">
        <Button className="rounded-full" onClick={() => setEditing({})}>
          <Plus className="mr-1.5 size-4" /> Novo favorito
        </Button>
      </PageHeader>

      <div className="mb-5 flex flex-wrap gap-2">
        <Button
          variant={!typeFilter ? "default" : "outline"}
          size="sm"
          className="rounded-full"
          onClick={() => setTypeFilter("")}
        >
          Todos
        </Button>
        {Object.entries(FAV_TYPES).map(([k, l]) => (
          <Button
            key={k}
            variant={typeFilter === k ? "default" : "outline"}
            size="sm"
            className="rounded-full"
            onClick={() => setTypeFilter(k)}
          >
            {l}
          </Button>
        ))}
      </div>

      {loading ? (
        <PageLoading />
      ) : list.length === 0 ? (
        <EmptyState icon={<Heart className="size-6" />} text="Guarde aqui o que te inspira ♡" />
      ) : (
        <div className="masonry-grid">
          {list.map((f) => {
            const href = f.type === "link" && f.content ? safeUrl(f.content) : null;
            return (
              <Card key={f.id} className="cantinho-card border bg-card">
                <CardContent className="space-y-2.5 p-4">
                  {f.image_url && (
                    <SignedImg
                      path={f.image_url}
                      alt={f.title}
                      className="w-full rounded-xl object-cover"
                    />
                  )}
                  <Badge variant="secondary" className="rounded-full">
                    {FAV_TYPES[f.type] ?? f.type}
                  </Badge>
                  <h3
                    className={
                      f.type === "frase"
                        ? "font-display text-lg italic text-foreground"
                        : "font-display text-lg font-semibold text-foreground"
                    }
                  >
                    {f.title}
                  </h3>
                  {f.content && f.type !== "link" && (
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{f.content}</p>
                  )}
                  {href && (
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 break-all text-sm text-primary hover:underline"
                    >
                      <ExternalLink className="size-3.5 shrink-0" />
                      {f.content}
                    </a>
                  )}
                  <div className="flex justify-end gap-0.5 pt-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-full"
                      onClick={() => setEditing(f)}
                      aria-label="Editar favorito"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 rounded-full text-muted-foreground hover:text-destructive"
                      onClick={() => void handleDelete(f)}
                      aria-label="Excluir favorito"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {editing?.id ? "Editar favorito" : "Novo favorito"}
            </DialogTitle>
          </DialogHeader>
          {editing && (
            <FavForm
              initial={editing}
              onClose={() => setEditing(null)}
              onSave={(vals) => (editing.id ? update(editing.id, vals) : add(vals))}
            />
          )}
        </DialogContent>
      </Dialog>
      {dialog}
    </div>
  );
}
