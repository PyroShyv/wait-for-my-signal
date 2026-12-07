import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { AuthShell } from "@/components/AuthShell";
import { translateAuthError } from "@/lib/auth-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/redefinir")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Nova senha — Meu Cantinho" },
      { name: "description", content: "Defina uma nova senha para sua conta no Meu Cantinho." },
      { property: "og:title", content: "Nova senha — Meu Cantinho" },
      {
        property: "og:description",
        content: "Defina uma nova senha para sua conta no Meu Cantinho.",
      },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { updatePassword, session, loading, setRecovery } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [isRecoveryHash, setIsRecoveryHash] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash.includes("type=recovery")) {
      setIsRecoveryHash(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (password.length < 8) {
      setErr("A senha precisa ter ao menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setErr("As senhas não conferem.");
      return;
    }
    setBusy(true);
    const { error } = await updatePassword(password);
    setBusy(false);
    if (error) {
      setErr(translateAuthError(error.message));
      return;
    }
    setRecovery(false);
    toast.success("Senha atualizada com sucesso!");
    void navigate({ to: "/", replace: true });
  };

  if (!loading && !session && !isRecoveryHash) {
    return (
      <AuthShell
        title="Link expirado ou inválido"
        footer={
          <Link to="/esqueci" className="font-medium text-primary hover:underline">
            Solicitar novo link
          </Link>
        }
      >
        <p className="text-center text-sm text-muted-foreground">
          Abra esta página pelo link enviado ao seu e-mail para redefinir sua senha.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Nova senha">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="reset-pw">Nova senha</Label>
          <Input
            id="reset-pw"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reset-confirm">Confirmar nova senha</Label>
          <Input
            id="reset-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {err && (
          <div
            role="alert"
            className="rounded-xl bg-destructive/15 px-3 py-2 text-sm text-destructive"
          >
            {err}
          </div>
        )}
        <Button type="submit" className="w-full rounded-full" disabled={busy}>
          {busy ? "Salvando…" : "Salvar nova senha"}
        </Button>
      </form>
    </AuthShell>
  );
}
