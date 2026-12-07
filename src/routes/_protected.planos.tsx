import { createFileRoute } from "@tanstack/react-router";
import { Check, Crown, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/_protected/planos")({
  head: () => ({
    meta: [
      { title: "Planos — Meu Cantinho" },
      { name: "description", content: "Conheça os planos do Meu Cantinho." },
      { property: "og:title", content: "Planos — Meu Cantinho" },
      { property: "og:description", content: "Conheça os planos do Meu Cantinho." },
    ],
  }),
  component: PlansPage,
});

const FREE_FEATURES = [
  "Diário pessoal com salvamento automático e fotos",
  "Tarefas, metas, hábitos com calendário mensal e favoritos",
  "Álbuns e lembranças com armazenamento privado",
  "8 temas completos, cores, fontes e papel de parede",
  "Página inicial com widgets arrastáveis e redimensionáveis",
];

const PREMIUM_FEATURES = [
  "Tudo do plano Gratuito sem limites",
  "Mais espaço de armazenamento para fotos e álbuns",
  "Pacotes exclusivos de temas, fontes e figurinhas",
  "Exportação completa do diário e lembranças em PDF",
  "Backup automático e recursos extras em desenvolvimento",
];

function PlansPage() {
  const { profile } = useAuth();
  const currentPlan = profile?.plan ?? "gratuito";

  return (
    <div>
      <PageHeader
        title="Planos"
        subtitle="O Meu Cantinho é gratuito para usar. Em breve teremos novidades no plano Premium."
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card className="cantinho-card border-2 border-primary/50 bg-card">
          <CardContent className="flex h-full flex-col gap-4 p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-foreground">Gratuito</h2>
              {currentPlan === "gratuito" && (
                <Badge className="rounded-full">Seu plano atual</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Tudo o que você precisa para cuidar da sua rotina, memórias e personalização.
            </p>
            <div className="font-display text-3xl font-semibold text-foreground">R$ 0</div>
            <ul className="flex-1 space-y-2.5 text-sm text-foreground">
              {FREE_FEATURES.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Button variant="secondary" disabled className="mt-2 w-full rounded-full">
              Plano ativo
            </Button>
          </CardContent>
        </Card>

        <Card className="cantinho-card border bg-card">
          <CardContent className="flex h-full flex-col gap-4 p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-2xl font-semibold text-foreground">
                <Crown className="size-5 text-primary" />
                Premium
              </h2>
              <Badge variant="secondary" className="rounded-full">
                {currentPlan === "premium" ? "Seu plano atual" : "Em breve"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Recursos pensados para quem quer ainda mais espaço e mimos exclusivos no cantinho.
            </p>
            <div className="font-display flex items-center gap-1.5 text-xl font-medium text-muted-foreground">
              <Sparkles className="size-4 text-primary" />
              Disponível em breve · sem cobrança agora
            </div>
            <ul className="flex-1 space-y-2.5 text-sm text-foreground">
              {PREMIUM_FEATURES.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Button variant="outline" disabled className="mt-2 w-full rounded-full">
              Em breve
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
