import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import { AuthShell } from "@/components/AuthShell";
import { isValidEmail, translateAuthError } from "@/lib/auth-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [
      { title: "Criar conta — Meu Cantinho" },
      { name: "description", content: "Crie sua conta gratuita no Meu Cantinho." },
      { property: "og:title", content: "Criar conta — Meu Cantinho" },
      { property: "og:description", content: "Crie sua conta gratuita no Meu Cantinho." },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const { signUp, user, loading } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    if (!loading && user) {
      void navigate({ to: "/", replace: true });
    }
  }, [loading, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setInfo("");
    if (name.trim().length < 2) {
      setErr("Informe seu nome (mínimo 2 letras).");
      return;
    }
    if (!isValidEmail(email)) {
      setErr("Informe um e-mail válido.");
      return;
    }
    if (password.length < 8) {
      setErr("A senha precisa ter ao menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setErr("As senhas não conferem.");
      return;
    }
    setBusy(true);
    const { data, error } = await signUp(name.trim(), email.trim(), password);
    setBusy(false);
    if (error) {
      setErr(translateAuthError(error.message));
      return;
    }
    if (data.session) {
      void navigate({ to: "/", replace: true });
    } else {
      setInfo("Conta criada! Verifique seu e-mail para confirmar o cadastro e depois entre.");
    }
  };

  return (
    <AuthShell
      title="Criar conta"
      footer={
        <>
          Já tem conta?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="reg-name">Nome</Label>
          <Input
            id="reg-name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Como você quer ser chamada(o)?"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-email">E-mail</Label>
          <Input
            id="reg-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@exemplo.com"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-password">Senha</Label>
          <Input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Mínimo de 8 caracteres</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="reg-confirm">Confirmar senha</Label>
          <Input
            id="reg-confirm"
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
        {info && (
          <div className="rounded-xl bg-secondary px-3 py-2 text-sm text-secondary-foreground">
            {info}
          </div>
        )}
        <Button type="submit" className="w-full rounded-full" disabled={busy}>
          {busy ? "Criando…" : "Criar conta"}
        </Button>
      </form>
    </AuthShell>
  );
}
