import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Image as ImageIcon } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/PageHeader";

const searchSchema = z.object({ novo: z.string().optional() });

export const Route = createFileRoute("/_protected/fotos")({
  validateSearch: (search) => searchSchema.parse(search),
  head: () => ({
    meta: [
      { title: "Minhas Fotos — Meu Cantinho" },
      { name: "description", content: "Guarde suas lembranças e álbuns no Meu Cantinho." },
      { property: "og:title", content: "Minhas Fotos — Meu Cantinho" },
      { property: "og:description", content: "Guarde suas lembranças e álbuns no Meu Cantinho." },
    ],
  }),
  component: PhotosPage,
});

function PhotosPage() {
  return (
    <div>
      <PageHeader title="Minhas fotos" subtitle="Lembranças que valem guardar." />
      <EmptyState
        icon={<ImageIcon className="size-6" />}
        text="Tela de fotos e álbuns pronta para concluir a migração assim que houver créditos disponíveis."
      />
    </div>
  );
}