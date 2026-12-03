import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import { isValidEmail, translateAuthError } from "@/components/AuthShell";
import { SignInPage, type Testimonial } from "@/components/ui/sign-in";
import { lovable } from "@/integrations/lovable/index";
import loginHero from "@/assets/login-hero.jpg";

const CANTINHO_TESTIMONIALS: Testimonial[] = [
  {
    initials: "CL",
    name: "Clara Mendes",
    handle: "@clara.diario",
    text: "Virou meu ritual da noite: escrevo no diário, marco meus hábitos e deixo tudo com a minha cara.",
  },
  {
    initials: "LR",
    name: "Lucas Ribeiro",
    handle: "@lucas.rotina",
    text: "Finalmente um lugar calmo para metas, tarefas e memórias sem poluição visual.",
  },
  {
    initials: "BF",
    name: "Beatriz Farias",
    handle: "@bia.cantinho",
    text: "Os álbuns de fotos e os temas vintage deixam o dia muito mais gostoso de organizar.",
  },
];

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar — Meu Cantinho" },
      { name: "description", content: "Acesse sua conta no Meu Cantinho." },
      { property: "og:title", content: "Entrar — Meu Cantinho" },
      { property: "og:description", content: "Acesse sua conta no Meu Cantinho." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn, user, loading } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!loading && user) {
      void navigate({ to: "/", replace: true });
    }
  }, [loading, user, navigate]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErr("");
    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    if (!isValidEmail(email)) {
      setErr("Informe um e-mail válido.");
      return;
    }
    if (!password) {
      setErr("Informe a senha.");
      return;
    }
    setBusy(true);
    const { error } = await signIn(email, password);
    setBusy(false);
    if (error) {
      setErr(translateAuthError(error.message));
      return;
    }
    void navigate({ to: "/", replace: true });
  };

  const handleGoogleSignIn = async () => {
    setErr("");
    setGoogleBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setGoogleBusy(false);
      setErr(translateAuthError(result.error.message));
      return;
    }
    if (result.redirected) return;
    setGoogleBusy(false);
    void navigate({ to: "/", replace: true });
  };

  return (
    <SignInPage
      brand={
        <div className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <span className="text-xl" aria-hidden="true">
            🎀
          </span>
          <span className="font-display text-lg font-semibold text-foreground">Meu Cantinho</span>
        </div>
      }
      title="Bem-vinda de volta"
      description="Seu espaço. Seu mundo. Seu jeito. Entre para acessar seu diário, metas e memórias."
      heroImageSrc={loginHero}
      testimonials={CANTINHO_TESTIMONIALS}
      error={err}
      busy={busy}
      googleBusy={googleBusy}
      onSignIn={(e) => void handleSubmit(e)}
      onGoogleSignIn={() => void handleGoogleSignIn()}
      onResetPassword={() => void navigate({ to: "/esqueci" })}
      onCreateAccount={() => void navigate({ to: "/cadastro" })}
    />
  );
}