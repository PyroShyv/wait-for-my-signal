import { createFileRoute } from "@tanstack/react-router";
import { Crown } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/PageHeader";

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

function PlansPage() {
  return (
    <div>
      <PageHeader title="Planos" subtitle="Compare Gratuito e Premium (em breve)." />
      <EmptyState
        icon={<Crown className="size-6" />}
        text="Tela de planos pronta para concluir a migração assim que houver créditos disponíveis."
      />
    </div>
  );
}