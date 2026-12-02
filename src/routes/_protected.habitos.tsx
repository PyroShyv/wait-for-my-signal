import { createFileRoute } from "@tanstack/react-router";
import { Repeat } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/PageHeader";

export const Route = createFileRoute("/_protected/habitos")({
  head: () => ({
    meta: [
      { title: "Hábitos — Meu Cantinho" },
      { name: "description", content: "Acompanhe seus hábitos diários no Meu Cantinho." },
      { property: "og:title", content: "Hábitos — Meu Cantinho" },
      { property: "og:description", content: "Acompanhe seus hábitos diários no Meu Cantinho." },
    ],
  }),
  component: HabitsPage,
});

function HabitsPage() {
  return (
    <div>
      <PageHeader title="Hábitos" subtitle="Pequenos passos, todos os dias." />
      <EmptyState
        icon={<Repeat className="size-6" />}
        text="Tela de hábitos pronta para concluir a migração assim que houver créditos disponíveis."
      />
    </div>
  );
}