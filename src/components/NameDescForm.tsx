import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

/** Formulário de nome + descrição (hábitos, álbuns). */
export function NameDescForm({
  idPrefix,
  nameKey,
  initialName,
  initialDescription,
  placeholder,
  emptyMessage,
  onSave,
  onClose,
}: {
  idPrefix: string;
  nameKey: "name" | "title";
  initialName?: string | null | undefined;
  initialDescription?: string | null | undefined;
  placeholder?: string | undefined;
  emptyMessage: string;
  onSave: (vals: Record<string, unknown>) => Promise<unknown>;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName ?? "");
  const [description, setDescription] = useState(initialDescription ?? "");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error(emptyMessage);
      return;
    }
    setBusy(true);
    const ok = await onSave({ [nameKey]: name.trim(), description: description.trim() || null });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-name`}>Nome</Label>
        <Input
          id={`${idPrefix}-name`}
          autoFocus
          maxLength={80}
          placeholder={placeholder}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-desc`}>Descrição</Label>
        <Textarea
          id={`${idPrefix}-desc`}
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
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
