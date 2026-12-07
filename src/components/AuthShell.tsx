import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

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
