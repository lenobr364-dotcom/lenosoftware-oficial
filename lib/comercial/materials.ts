/**
 * Minérios cadastrados para a conversão R$/t → R$/m³.
 * A densidade é a aparente do minério alimentado (t/m³), não a do metal puro.
 * Ouro aqui é o minério, não o metal nativo. O campo da tela pode ajustar o valor.
 */
export type FeedMaterialId = "hematita" | "fosfato" | "manganes" | "terras_raras" | "ouro";

export type FeedMaterial = {
  id: FeedMaterialId;
  name: string;
  densityTPerM3: number;
};

export const FEED_MATERIAL_SEED: readonly FeedMaterial[] = [
  { id: "hematita", name: "Hematita", densityTPerM3: 3.5 },
  { id: "fosfato", name: "Fosfato", densityTPerM3: 1.7 },
  { id: "manganes", name: "Manganês", densityTPerM3: 2.2 },
  { id: "terras_raras", name: "Terras raras", densityTPerM3: 2.8 },
  { id: "ouro", name: "Ouro", densityTPerM3: 2.65 },
] as const;

export function isFeedMaterialId(value: string): value is FeedMaterialId {
  return FEED_MATERIAL_SEED.some((item) => item.id === value);
}

export function mergeFeedMaterials(saved: FeedMaterial[] | undefined): FeedMaterial[] {
  const byId = new Map(FEED_MATERIAL_SEED.map((item) => [item.id, { ...item }]));
  for (const item of saved ?? []) {
    const canonical = byId.get(item.id);
    const density = Number(item.densityTPerM3);
    if (!canonical || !Number.isFinite(density) || density <= 0) continue;
    byId.set(item.id, { ...canonical, densityTPerM3: Math.round(density * 1000) / 1000 });
  }
  return FEED_MATERIAL_SEED.map((item) => byId.get(item.id)!);
}
