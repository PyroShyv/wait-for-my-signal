import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/context/AuthContext";
import { CustomizationProvider } from "@/context/CustomizationContext";

function NotFoundComponent() {
  return (
    <div className="auth-backdrop flex min-h-screen items-center justify-center px-4">
      <div className="cantinho-card max-w-md border bg-card px-8 py-10 text-center">
        <div className="text-3xl" aria-hidden="true">
          🎀
        </div>
        <h1 className="font-display mt-2 text-6xl font-semibold text-foreground">404</h1>
        <h2 className="font-display mt-3 text-xl font-semibold text-foreground">
          Página não encontrada
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Esse cantinho não existe ou mudou de lugar. Vamos voltar para o início?
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="cantinho-card max-w-md border bg-card px-8 py-10 text-center">
        <h1 className="font-display text-xl font-semibold tracking-tight text-foreground">
          Algo não carregou como esperado
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tivemos um contratempo por aqui. Tente recarregar ou voltar para o início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Tentar novamente
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Ir para o início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Meu Cantinho — Seu espaço. Seu mundo. Seu jeito." },
      {
        name: "description",
        content: "Diário, tarefas, metas, hábitos, fotos e personalização no seu espaço pessoal.",
      },
      { property: "og:title", content: "Meu Cantinho" },
      {
        property: "og:description",
        content: "Diário, tarefas, metas, hábitos, fotos e personalização no seu espaço pessoal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Caveat:wght@500&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=DM+Serif+Display&family=Inter:wght@400;500;600&family=Lora:ital,wght@0,500;1,500&family=Nunito:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Quicksand:wght@500;600&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CustomizationProvider>
          <Outlet />
          <Toaster position="bottom-right" richColors />
        </CustomizationProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
