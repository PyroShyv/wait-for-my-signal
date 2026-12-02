import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

export function translateAuthError(message = ""): string {
  if (/invalid login/i.test(message)) return "E-mail ou senha incorretos.";
  if (/already registered|already been registered/i.test(message)) {
    return "Este e-mail já está cadastrado.";
  }
  if (/email not confirmed/i.test(message)) return "Confirme seu e-mail antes de entrar.";
  if (/rate limit|too many/i.test(message)) {
    return "Muitas tentativas. Aguarde um pouco e tente de novo.";
  }
  if (/password/i.test(message) && /least|short|weak/i.test(message)) {
    return "A senha é muito fraca (mínimo 8 caracteres).";
  }
  if (/failed to fetch|network/i.test(message)) {
    return "Sem conexão com o servidor. Tente novamente em instantes.";
  }
  return message || "Não foi possível concluir. Tente novamente.";
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Regra de senha do app; devolve a mensagem de erro ou null. */
export function checkPassword(password: string, confirm: string): string | null {
  if (password.length < 8) return "A senha precisa ter ao menos 8 caracteres.";
  if (password !== confirm) return "As senhas não conferem.";
  return null;
}

export function AuthShell({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="auth-backdrop flex min-h-screen items-center justify-center px-4 py-8">
      <Card className="cantinho-card w-full max-w-[420px] border bg-card">
        <CardContent className="px-6 py-8 text-center">
          <div className="text-3xl" aria-hidden="true">
            🎀
          </div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-foreground">Meu Cantinho</h1>
          <p className="mt-1 font-display text-sm italic text-muted-foreground">
            Seu espaço. Seu mundo. Seu jeito.
          </p>
          <h2 className="mt-5 mb-4 text-lg font-medium text-foreground">{title}</h2>
          <div className="text-left">{children}</div>
          {footer && <div className="mt-5 text-sm text-muted-foreground">{footer}</div>}
        </CardContent>
      </Card>
    </div>
  );
}
