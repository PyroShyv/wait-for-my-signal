import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import { AuthShell } from "@/components/AuthShell";
import { isValidEmail, translateAuthError } from "@/lib/auth-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/esqueci")({
  head: () => ({
    meta: [
      { title: "Recuperar senha — Meu Cantinho" },
      { name: "description", content: "Receba um link para redefinir sua senha no Meu Cantinho." },
      { property: "og:title", content: "Recuperar senha — Meu Cantinho" },
      {
        property: "og:description",
        content: "Receba um link para redefinir sua senha no Meu Cantinho.",
      },
    ],
  }),
  component: ForgotPage,
});

function ForgotPage() {
  const { sendReset } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setInfo("");
    if (!isValidEmail(email)) {
      setErr("Informe um e-mail válido.");
      return;
    }
    setBusy(true);
    const { error } = await sendReset(email.trim());
    setBusy(false);
    if (error) {
      setErr(translateAuthError(error.message));
      return;
    }
    setInfo("Se o e-mail existir, enviamos um link para redefinir a senha.");
  };

  return (
    <AuthShell
      title="Recuperar senha"
      footer={
        <Link to="/login" className="font-medium text-primary hover:underline">
          Voltar para o login
        </Link>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="forgot-email">E-mail</Label>
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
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
        {info && (
          <div className="rounded-xl bg-secondary px-3 py-2 text-sm text-secondary-foreground">
            {info}
          </div>
        )}
        <Button type="submit" className="w-full rounded-full" disabled={busy}>
          {busy ? "Enviando…" : "Enviar link"}
        </Button>
      </form>
    </AuthShell>
  );
}
