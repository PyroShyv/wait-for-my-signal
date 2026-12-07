import { describe, expect, it } from "vitest";
import {
  DEFAULT_LAYOUT,
  normalizeCustomization,
  readableForeground,
  THEMES,
  themeCssVars,
} from "@/lib/customization";

describe("saved customization", () => {
  it("falls back to the default look when nothing was saved", () => {
    const state = normalizeCustomization(null);
    expect(state.theme).toBe("vintage");
    expect(state.layout_config).toEqual(DEFAULT_LAYOUT);
  });

  it("ignores an unknown theme and broken layout data", () => {
    const state = normalizeCustomization({ theme: "neon", layout_config: "quebrado" });
    expect(state.theme).toBe("vintage");
    expect(state.layout_config.widgets).toEqual(DEFAULT_LAYOUT.widgets);
  });

  it("keeps what was saved and fills only the gaps", () => {
    const state = normalizeCustomization({
      theme: "dark",
      primary_color: "#123456",
      layout_config: { fontScale: 1.1, widgets: [] },
    });
    expect(state.theme).toBe("dark");
    expect(state.primary_color).toBe("#123456");
    expect(state.layout_config.widgets).toEqual([]);
    expect(state.layout_config.fontScale).toBe(1.1);
    expect(state.layout_config.bodyFont).toBe(DEFAULT_LAYOUT.bodyFont);
    expect(state.layout_config.customStickers).toEqual([]);
  });
});

describe("theme colors", () => {
  it("picks dark text on light colors and white text on dark colors", () => {
    expect(readableForeground("#ffffff")).toBe("#241913");
    expect(readableForeground("#F8D7E0")).toBe("#241913");
    expect(readableForeground("#222222")).toBe("#ffffff");
    expect(readableForeground("não é cor")).toBe("#ffffff");
  });

  it("uses the theme colors unless the user chose their own", () => {
    const base = normalizeCustomization({ theme: "coquette" });
    expect(themeCssVars(base)["--primary"]).toBe(THEMES.coquette.primary);
    const custom = themeCssVars({ ...base, primary_color: "#000000" });
    expect(custom["--primary"]).toBe("#000000");
    expect(custom["--primary-foreground"]).toBe("#ffffff");
    expect(custom["--background"]).toBe(THEMES.coquette.bg);
  });
});
