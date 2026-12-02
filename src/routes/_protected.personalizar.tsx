import { createFileRoute } from "@tanstack/react-router";
import { Palette } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/PageHeader";

export const Route = createFileRoute("/_protected/personalizar")({
  head: () => ({
    meta: [
      { title: "Personalização — Meu Cantinho" },
      { name: "description", content: "Personalize temas, cores, fontes e papel de parede." },
      { property: "og:title", content: "Personalização — Meu Cantinho" },
      { property: "og:description", content: "Personalize temas, cores, fontes e papel de parede." },
    ],
  }),
  component: CustomizePage,
});

function CustomizePage() {
  return (
    <div>
      <PageHeader title="Personalização" subtitle="Deixe seu cantinho com a sua cara." />
      <EmptyState
        icon={<Palette className="size-6" />}
        text="Tela de personalização pronta para concluir a migração assim que houver créditos disponíveis."
      />
    </div>
  );
}