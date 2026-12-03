import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
  </svg>
);

export interface Testimonial {
  avatarSrc?: string;
  initials?: string;
  name: string;
  handle: string;
  text: string;
}

export interface SignInPageProps {
  brand?: React.ReactNode;
  title?: React.ReactNode;
  description?: React.ReactNode;
  heroImageSrc?: string;
  testimonials?: Testimonial[];
  error?: string;
  busy?: boolean;
  googleBusy?: boolean;
  onSignIn?: (event: React.FormEvent<HTMLFormElement>) => void;
  onGoogleSignIn?: () => void;
  onResetPassword?: () => void;
  onCreateAccount?: () => void;
}

const GlassInputWrapper = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-1.5 rounded-2xl border border-border bg-card/75 backdrop-blur-sm transition-colors focus-within:border-primary focus-within:bg-card">
    {children}
  </div>
);

const TestimonialCard = ({ testimonial, delay }: { testimonial: Testimonial; delay: string }) => {
  const initials =
    testimonial.initials ??
    testimonial.name
      .split(" ")
      .slice(0, 2)
      .map((part) => part[0] ?? "")
      .join("")
      .toUpperCase();

  return (
    <div className={`animate-testimonial ${delay} flex w-64 items-start gap-3 rounded-3xl border border-border/60 bg-card/85 p-4 text-card-foreground shadow-lg backdrop-blur-xl`}>
      {testimonial.avatarSrc ? (
        <img src={testimonial.avatarSrc} className="h-10 w-10 shrink-0 rounded-2xl object-cover" alt={testimonial.name} />
      ) : (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-secondary font-display text-sm font-semibold text-secondary-foreground" aria-hidden="true">
          {initials}
        </div>
      )}
      <div className="min-w-0 text-sm leading-snug">
        <p className="truncate font-semibold text-foreground">{testimonial.name}</p>
        <p className="truncate text-xs text-muted-foreground">{testimonial.handle}</p>
        <p className="mt-1 text-xs leading-relaxed text-foreground/85">{testimonial.text}</p>
      </div>
    </div>
  );
};

export const SignInPage: React.FC<SignInPageProps> = ({
  brand,
  title = <span className="font-display font-semibold tracking-tight text-foreground">Bem-vinda de volta</span>,
  description = "Acesse sua conta e continue organizando seu cantinho.",
  heroImageSrc,
  testimonials = [],
  error,
  busy = false,
  googleBusy = false,
  onSignIn,
  onGoogleSignIn,
  onResetPassword,
  onCreateAccount,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const first = testimonials[0];
  const second = testimonials[1];
  const third = testimonials[2];

  return (
    <div className="auth-backdrop flex min-h-[100dvh] w-full flex-col overflow-x-hidden md:flex-row">
      <section className="flex flex-1 items-center justify-center px-6 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="flex flex-col gap-5">
            {brand && <div className="animate-element">{brand}</div>}
            <div className="space-y-2">
              <h1 className="animate-element animate-delay-100 font-display text-4xl font-semibold leading-tight text-foreground md:text-5xl">
                {title}
              </h1>
              <p className="animate-element animate-delay-200 text-sm text-muted-foreground sm:text-base">
                {description}
              </p>
            </div>

            <form className="space-y-4" onSubmit={onSignIn} noValidate>
              <div className="animate-element animate-delay-300">
                <label htmlFor="signin-email" className="text-sm font-medium text-muted-foreground">
                  E-mail
                </label>
                <GlassInputWrapper>
                  <input
                    id="signin-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="voce@exemplo.com"
                    className="w-full rounded-2xl bg-transparent px-4 py-3.5 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
                  />
                </GlassInputWrapper>
              </div>

              <div className="animate-element animate-delay-400">
                <label htmlFor="signin-password" className="text-sm font-medium text-muted-foreground">
                  Senha
                </label>
                <GlassInputWrapper>
                  <div className="relative">
                    <input
                      id="signin-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Digite sua senha"
                      className="w-full rounded-2xl bg-transparent px-4 py-3.5 pr-12 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                      className="absolute inset-y-0 right-3 flex items-center text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </GlassInputWrapper>
              </div>

              <div className="animate-element animate-delay-500 flex items-center justify-between gap-2 text-sm">
                <label className="flex cursor-pointer items-center gap-2.5">
                  <input type="checkbox" name="rememberMe" defaultChecked className="custom-checkbox" />
                  <span className="text-foreground/90">Manter sessão ativa</span>
                </label>
                <button
                  type="button"
                  onClick={onResetPassword}
                  className="font-medium text-primary transition-colors hover:underline"
                >
                  Esqueci minha senha
                </button>
              </div>

              {error && (
                <div role="alert" className="rounded-2xl bg-destructive/15 px-4 py-2.5 text-sm text-destructive">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || googleBusy}
                className="animate-element animate-delay-600 w-full rounded-2xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {busy ? "Entrando…" : "Entrar"}
              </button>
            </form>

            {onGoogleSignIn && (
              <>
                <div className="animate-element animate-delay-700 flex items-center gap-3 py-1">
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-xs text-muted-foreground">Ou continue com</span>
                  <span className="h-px flex-1 bg-border" />
                </div>

                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={busy || googleBusy}
                  className="google-signin-btn animate-element animate-delay-800 flex w-full items-center justify-center rounded-2xl py-3 transition-colors disabled:opacity-60"
                >
                  <GoogleIcon />
                  <span>{googleBusy ? "Conectando com o Google…" : "Continuar com o Google"}</span>
                </button>
              </>
            )}

            <p className="animate-element animate-delay-900 text-center text-sm text-muted-foreground">
              Ainda não tem conta?{" "}
              <button
                type="button"
                onClick={onCreateAccount}
                className="font-medium text-primary transition-colors hover:underline"
              >
                Criar conta
              </button>
            </p>
          </div>
        </div>
      </section>

      {heroImageSrc && (
        <section className="relative hidden flex-1 p-4 md:block">
          <div
            className="animate-slide-right animate-delay-300 absolute inset-4 overflow-hidden rounded-3xl bg-cover bg-center shadow-xl"
            style={{ backgroundImage: `url(${heroImageSrc})` }}
            aria-hidden="true"
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/10 to-transparent" />
          </div>
          {first && (
            <div className="absolute bottom-8 left-1/2 flex w-full -translate-x-1/2 justify-center gap-4 px-8">
              <TestimonialCard testimonial={first} delay="animate-delay-1000" />
              {second && (
                <div className="hidden xl:flex">
                  <TestimonialCard testimonial={second} delay="animate-delay-1200" />
                </div>
              )}
              {third && (
                <div className="hidden 2xl:flex">
                  <TestimonialCard testimonial={third} delay="animate-delay-1400" />
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};