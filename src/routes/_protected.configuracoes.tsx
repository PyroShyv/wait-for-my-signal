import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Crown, LogOut } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { listAllUserFiles, removeFiles, uploadImage } from "@/lib/storage";
import { SignedImg } from "@/components/SignedImg";
import { PageHeader } from "@/components/PageHeader";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_protected/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Meu Cantinho" },
      { name: "description", content: "Gerencie seu perfil, senha e privacidade." },
      { property: "og:title", content: "Configurações — Meu Cantinho" },
      { property: "og:description", content: "Gerencie seu perfil, senha e privacidade." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, profile, refreshProfile, signOut, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(profile?.name ?? "");
  const [pw, setPw] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [delOpen, setDelOpen] = useState(false);
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile?.name) setName(profile.name);
  }, [profile?.name]);

  if (!user) return null;

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Informe seu nome.");
      return;
    }
    const { error } = await supabase
      .from("profiles")
      .update({ name: name.trim() })
      .eq("user_id", user.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    toast.success("Perfil atualizado.");
  };

  const handleAvatar = async (file?: File) => {
    if (!file) return;
    try {
      const path = await uploadImage(user.id, file, "perfil");
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: path })
        .eq("user_id", user.id);
      if (error) {
        void removeFiles(path);
        throw new Error(error.message);
      }
      if (profile?.avatar_url) void removeFiles(profile.avatar_url);
      await refreshProfile();
      toast.success("Foto de perfil atualizada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar foto de perfil.");
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) {
      toast.error("A senha precisa ter ao menos 8 caracteres.");
      return;
    }
    if (pw !== pwConfirm) {
      toast.error("As senhas não conferem.");
      return;
    }
    const { error } = await updatePassword(pw);
    if (error) {
      toast.error(error.message);
      return;
    }
    setPw("");
    setPwConfirm("");
    toast.success("Senha alterada com sucesso.");
  };

  const handleSignOut = async () => {
    await signOut();
    void navigate({ to: "/login", replace: true });
  };

  const deleteAccount = async () => {
    setBusy(true);
    try {
      const allFiles = await listAllUserFiles(user.id);
      await removeFiles(allFiles);
      const { error } = await supabase.rpc("delete_my_account");
      if (error) throw error;
      await signOut();
      toast.success("Conta excluída.");
      void navigate({ to: "/login", replace: true });
    } catch (err) {
      toast.error(
        `Não foi possível excluir: ${err instanceof Error ? err.message : "erro inesperado"}`,
      );
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Configurações" subtitle={user.email ?? ""} />

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold">Perfil</h3>
            <Link to="/planos" className="inline-flex items-center gap-1.5">
              <Badge variant="secondary" className="rounded-full capitalize">
                <Crown className="mr-1 size-3 text-primary" />
                Plano {profile?.plan ?? "gratuito"}
              </Badge>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex size-16 items-center justify-center overflow-hidden rounded-full bg-foreground text-xl font-semibold text-background">
              {profile?.avatar_url ? (
                <SignedImg path={profile.avatar_url} alt="" className="size-full object-cover" />
              ) : (
                ((profile?.name || "?").trim()[0] || "?").toUpperCase()
              )}
            </div>
            <label className="cursor-pointer rounded-full border px-4 py-2 text-sm font-medium hover:bg-secondary">
              Trocar foto
              <input
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  void handleAvatar(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <form onSubmit={(e) => void saveName(e)} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="cfg-name">Nome</Label>
              <Input
                id="cfg-name"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" className="rounded-full">
                Salvar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-4 p-5">
          <h3 className="font-display text-lg font-semibold">Alterar senha</h3>
          <form onSubmit={(e) => void changePassword(e)} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cfg-pw">Nova senha</Label>
                <Input
                  id="cfg-pw"
                  type="password"
                  autoComplete="new-password"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cfg-pw2">Confirmar nova senha</Label>
                <Input
                  id="cfg-pw2"
                  type="password"
                  autoComplete="new-password"
                  value={pwConfirm}
                  onChange={(e) => setPwConfirm(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" className="rounded-full">
                Alterar senha
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-3 p-5">
          <h3 className="font-display text-lg font-semibold">Sessão e privacidade</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="rounded-full" onClick={() => void handleSignOut()}>
              <LogOut className="mr-1.5 size-4" /> Sair
            </Button>
            <Button variant="destructive" className="rounded-full" onClick={() => setDelOpen(true)}>
              Excluir minha conta e dados
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={delOpen} onOpenChange={(open) => !busy && setDelOpen(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Excluir conta</AlertDialogTitle>
            <AlertDialogDescription>
              Isso apaga definitivamente sua conta, diário, tarefas, metas, hábitos, favoritos e
              todas as fotos. Não há como desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-1.5 py-2">
            <Label htmlFor="del-word">Digite EXCLUIR para confirmar</Label>
            <Input
              id="del-word"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="EXCLUIR"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy} onClick={() => setWord("")}>
              Cancelar
            </AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={busy || word !== "EXCLUIR"}
              onClick={() => void deleteAccount()}
            >
              {busy ? "Excluindo…" : "Excluir tudo"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
