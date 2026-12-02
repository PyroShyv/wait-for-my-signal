import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import { AuthShell, isValidEmail, translateAuthError } from "@/components/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar — Meu Cantinho" },
      { name: "description", content: "Acesse sua conta no Meu Cantinho." },
      { property: "og:title", content: "Entrar — Meu Cantinho" },
      { property: "og:description", content: "Acesse sua conta no Meu Cantinho." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn, user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!loading && user) {
      void navigate({ to: "/", replace: true });
    }
  }, [loading, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (!isValidEmail(email)) {
      setErr("Informe um e-mail válido.");
      return;
    }
    if (!password) {
      setErr("Informe a senha.");
      return;
    }
    setBusy(true);
    const { error } = await signIn(email.trim(), password);
    setBusy(false);
    if (error) {
      setErr(translateAuthError(error.message));
      return;
    }
    void navigate({ to: "/", replace: true });
  };

  return (
    <AuthShell
      title="Entrar"
      footer={
        <>
          Ainda não tem conta?{" "}
          <Link to="/cadastro" className="font-medium text-primary hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="login-email">E-mail</Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="login-password">Senha</Label>
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {err && (
          <div role="alert" className="rounded-xl bg-destructive/15 px-3 py-2 text-sm text-destructive">
            {err}
          </div>
        )}
        <Button type="submit" className="w-full rounded-full" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </Button>
        <div className="text-center">
          <Link to="/esqueci" className="text-xs text-primary hover:underline">
            Esqueci minha senha
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}