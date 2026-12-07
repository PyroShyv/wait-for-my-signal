import { createFileRoute } from "@tanstack/react-router";
import { ImagePlus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { useCustomization } from "@/context/CustomizationContext";
import {
  BODY_FONTS,
  DEFAULT_LAYOUT,
  HEAD_FONTS,
  PRESET_BRAND_ICONS,
  THEMES,
  type ThemeKey,
} from "@/lib/customization";
import { removeFiles, uploadImage } from "@/lib/storage";
import { SignedImg } from "@/components/SignedImg";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_protected/personalizar")({
  head: () => ({
    meta: [
      { title: "Personalização — Meu Cantinho" },
      { name: "description", content: "Personalize temas, cores, fontes e papel de parede." },
      { property: "og:title", content: "Personalização — Meu Cantinho" },
      {
        property: "og:description",
        content: "Personalize temas, cores, fontes e papel de parede.",
      },
    ],
  }),
  component: CustomizePage,
});

function CustomizePage() {
  const { user } = useAuth();
  const { cfg, save, status } = useCustomization();
  const lc = cfg.layout_config;
  const themeSpec = THEMES[cfg.theme] ?? THEMES.vintage;

  const handleWallpaper = async (file?: File) => {
    if (!file || !user) return;
    try {
      const path = await uploadImage(user.id, file, "papel-de-parede");
      if (cfg.background_url) void removeFiles(cfg.background_url);
      save({ background_url: path });
      toast.success("Papel de parede atualizado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar papel de parede.");
    }
  };

  const handleAddSticker = async (file?: File) => {
    if (!file || !user) return;
    try {
      const path = await uploadImage(user.id, file, "figurinhas");
      const next = [
        ...lc.customStickers,
        { id: crypto.randomUUID(), label: file.name.replace(/\.[^.]+$/, ""), path },
      ];
      save({ layout_config: { customStickers: next } });
      toast.success("Figurinha adicionada à sua coleção.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar figurinha.");
    }
  };

  const handleRemoveSticker = (id: string, path: string) => {
    void removeFiles(path);
    save({
      layout_config: { customStickers: lc.customStickers.filter((s) => s.id !== id) },
    });
    toast.success("Figurinha removida.");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Personalização"
        subtitle="As mudanças aparecem na hora e ficam salvas na sua conta."
      >
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {status === "saving"
            ? "Salvando…"
            : status === "saved"
              ? "Salvo ✓"
              : status === "error"
                ? "Erro ao salvar"
                : ""}
        </span>
      </PageHeader>

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-3 p-5">
          <h3 className="font-display text-lg font-semibold">Tema</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(Object.entries(THEMES) as [ThemeKey, (typeof THEMES)[ThemeKey]][]).map(([k, th]) => (
              <button
                key={k}
                type="button"
                onClick={() =>
                  save({
                    theme: k,
                    primary_color: null,
                    secondary_color: null,
                    font_family: null,
                  })
                }
                style={{
                  backgroundColor: th.bg,
                  color: th.text,
                  fontFamily: `'${th.head}', Georgia, serif`,
                }}
                className={cn(
                  "flex flex-col gap-2 rounded-2xl border-2 p-3.5 text-left text-base font-medium transition-all",
                  cfg.theme === k
                    ? "border-primary ring-2 ring-primary/35"
                    : "border-border hover:scale-[1.01]",
                )}
              >
                <span className="flex">
                  <i
                    className="-mr-1.5 size-5 rounded-full border border-black/15"
                    style={{ backgroundColor: th.primary }}
                  />
                  <i
                    className="-mr-1.5 size-5 rounded-full border border-black/15"
                    style={{ backgroundColor: th.secondary }}
                  />
                  <i
                    className="size-5 rounded-full border border-black/15"
                    style={{ backgroundColor: th.card }}
                  />
                </span>
                <span>{th.label}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-4 p-5">
          <h3 className="font-display text-lg font-semibold">Cores</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="color-primary">Cor principal</Label>
              <div className="flex items-center gap-2">
                <input
                  id="color-primary"
                  type="color"
                  value={cfg.primary_color || themeSpec.primary}
                  onChange={(e) => save({ primary_color: e.target.value })}
                  className="h-10 w-14 cursor-pointer rounded-xl border bg-transparent p-1"
                />
                {cfg.primary_color && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => save({ primary_color: null })}
                  >
                    Usar a do tema
                  </Button>
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="color-secondary">Cor secundária</Label>
              <div className="flex items-center gap-2">
                <input
                  id="color-secondary"
                  type="color"
                  value={cfg.secondary_color || themeSpec.secondary}
                  onChange={(e) => save({ secondary_color: e.target.value })}
                  className="h-10 w-14 cursor-pointer rounded-xl border bg-transparent p-1"
                />
                {cfg.secondary_color && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    onClick={() => save({ secondary_color: null })}
                  >
                    Usar a do tema
                  </Button>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-4 p-5">
          <h3 className="font-display text-lg font-semibold">Fontes e tamanho</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Títulos (serifada elegante)</Label>
              <Select
                value={cfg.font_family || themeSpec.head}
                onValueChange={(v) => save({ font_family: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HEAD_FONTS.map((f) => (
                    <SelectItem key={f} value={f} style={{ fontFamily: f }}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Textos</Label>
              <Select
                value={lc.bodyFont || "Nunito"}
                onValueChange={(v) => save({ layout_config: { bodyFont: v } })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BODY_FONTS.map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Tamanho do texto: {Math.round((lc.fontScale || 1) * 100)}%</Label>
            <Slider
              min={0.85}
              max={1.2}
              step={0.05}
              value={[lc.fontScale || 1]}
              onValueChange={(vals) => save({ layout_config: { fontScale: vals[0] ?? 1 } })}
            />
          </div>
          <p className="font-display text-2xl text-foreground">Assim ficam seus títulos ♡</p>
        </CardContent>
      </Card>

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-3 p-5">
          <h3 className="font-display text-lg font-semibold">Formato dos cartões</h3>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["square", "Retos"],
                ["soft", "Suaves"],
                ["round", "Bem redondos"],
              ] as const
            ).map(([k, label]) => (
              <Button
                key={k}
                variant={lc.cardStyle === k ? "default" : "outline"}
                size="sm"
                className="rounded-full"
                onClick={() => save({ layout_config: { cardStyle: k } })}
              >
                {label}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-4 p-5">
          <h3 className="font-display text-lg font-semibold">Ícone e figurinhas próprias</h3>
          <div className="space-y-2">
            <Label>Ícone do seu cantinho (aparece no menu)</Label>
            <div className="flex flex-wrap gap-2">
              {PRESET_BRAND_ICONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => save({ layout_config: { brandIcon: icon } })}
                  aria-label={`Escolher ícone ${icon}`}
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl border text-xl transition-transform hover:scale-105",
                    lc.brandIcon === icon
                      ? "border-primary bg-secondary ring-2 ring-primary/30"
                      : "bg-card",
                  )}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 pt-2">
            <Label>Sua coleção de figurinhas (use no widget Figurinha da tela inicial)</Label>
            <div className="flex flex-wrap items-center gap-3">
              {lc.customStickers.map((st) => (
                <div
                  key={st.id}
                  className="relative size-20 overflow-hidden rounded-xl border bg-secondary/40 p-1"
                >
                  <SignedImg path={st.path} alt={st.label} className="size-full object-contain" />
                  <button
                    type="button"
                    onClick={() => handleRemoveSticker(st.id, st.path)}
                    aria-label={`Remover figurinha ${st.label}`}
                    className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black/60 text-white"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>
              ))}
              <label className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-xs text-muted-foreground hover:border-primary hover:text-primary">
                <ImagePlus className="size-5" />
                <span>Enviar</span>
                <input
                  type="file"
                  hidden
                  accept="image/png,image/webp,image/gif,image/jpeg"
                  onChange={(e) => {
                    void handleAddSticker(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="cantinho-card border bg-card">
        <CardContent className="space-y-3 p-5">
          <h3 className="font-display text-lg font-semibold">Papel de parede</h3>
          {cfg.background_url && (
            <SignedImg
              path={cfg.background_url}
              alt="Papel de parede atual"
              className="max-h-48 w-full rounded-xl object-cover"
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              <ImagePlus className="size-4" />
              Enviar imagem
              <input
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  void handleWallpaper(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {cfg.background_url && (
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => {
                  void removeFiles(cfg.background_url);
                  save({ background_url: null });
                }}
              >
                Remover papel de parede
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">JPG, PNG ou WEBP até 5 MB.</p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          variant="outline"
          className="rounded-full"
          onClick={() => {
            save({ layout_config: { widgets: DEFAULT_LAYOUT.widgets } });
            toast.success("Widgets padrão restaurados.");
          }}
        >
          <RotateCcw className="mr-1.5 size-4" /> Restaurar widgets padrão
        </Button>
      </div>
    </div>
  );
}
