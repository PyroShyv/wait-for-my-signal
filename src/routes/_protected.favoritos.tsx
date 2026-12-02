import { createFileRoute } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/PageHeader";

export const Route = createFileRoute("/_protected/favoritos")({
  head: () => ({
    meta: [
      { title: "Favoritos — Meu Cantinho" },
      { name: "description", content: "Frases, links e inspirações no Meu Cantinho." },
      { property: "og:title", content: "Favoritos — Meu Cantinho" },
      { property: "og:description", content: "Frases, links e inspirações no Meu Cantinho." },
    ],
  }),
  component: FavoritesPage,
});

function FavoritesPage() {
  return (
    <div>
      <PageHeader title="Favoritos" subtitle="Frases, links e inspirações para guardar." />
      <EmptyState
        icon={<Heart className="size-6" />}
        text="Tela de favoritos pronta para concluir a migração assim que houver créditos disponíveis."
      />
    </div>
  );
}