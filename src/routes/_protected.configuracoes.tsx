import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/PageHeader";

export const Route = createFileRoute("/_protected/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações — Meu Cantinho" },
      { name: "description", content: "Gerencie seu perfil, senha e privacidade." },
      { property: "og:title", content: "Configurações — Meu Cantinho" },
      { property: "og:description", content: "Gerencie seu perfil, senha e privacidade." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div>
      <PageHeader title="Configurações" subtitle="Perfil, senha e privacidade." />
      <EmptyState
        icon={<Settings className="size-6" />}
        text="Tela de configurações pronta para concluir a migração assim que houver créditos disponíveis."
      />
    </div>
  );
}