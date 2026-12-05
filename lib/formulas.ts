/**
 * Base de dados temporária — fórmulas licenciadas ChemVault Global.
 * (Substituir por API / base persistente quando existir.)
 */

export type LicenseStatus = "active" | "renewal" | "pending";

export type FormulaRecord = {
  id: string;
  name: string;
  code: string;
  license: LicenseStatus;
  /** ISO 8601 — última revisão técnica / COA */
  lastUpdated: string;
  composition: string;
  mixingInstructions: string;
  safetyPrecautions: string;
  /** Custo estimado por litro (EUR) — base interna */
  costPerLiter: number;
  /** Preço de venda sugerido por litro (EUR) */
  suggestedSalePrice: number;
  /** Volume em stock para cenários de KPI (litros) */
  inventoryLiters: number;
};

const SEALED =
  "Proporções de fabricação, ordem de preparo e parâmetros de processo permanecem selados até a licença. A ficha pública lista apenas os ativos principais e a diluição de uso.";

function documentedFormula(
  id: string,
  name: string,
  code: string,
  actives: string,
  usage: string,
): FormulaRecord {
  return {
    id,
    name,
    code,
    license: "active",
    lastUpdated: "2026-12-05T12:00:00.000Z",
    costPerLiter: 1.18,
    suggestedSalePrice: 2.22,
    inventoryLiters: 1_000,
    composition: `${SEALED} Ativos públicos: ${actives}.`,
    mixingInstructions: usage,
    safetyPrecautions: "Consultar a SDS harmonizada entregue com a licença. Manter EPI e descarte conforme a jurisdição de uso.",
  };
}

/** Acervo técnico oficial — as mesmas 11 formulações do catálogo público. */
export const FORMULAS: FormulaRecord[] = [
  documentedFormula(
    "sabao-oleo-reciclado",
    "Sabão em Barra com Óleo Reciclado e Dolomita",
    "CV-SAB-001",
    "óleo vegetal reciclado, soda cáustica, dolomita",
    "Pronto após cura e corte. Sem diluição em água.",
  ),
  documentedFormula(
    "sabao-alcool",
    "Sabão Transparente de Álcool",
    "CV-SAB-002",
    "sebo, soda cáustica, álcool",
    "Pronto após resfriamento. Sem diluição em água.",
  ),
  documentedFormula(
    "detergente-louca",
    "Detergente Neutro para Louças",
    "CV-GER-001",
    "ácido sulfônico, metassilicato, lauril",
    "Pronto para uso.",
  ),
  documentedFormula(
    "amaciante-roupas",
    "Amaciante para Roupas",
    "CV-GER-002",
    "quaternário de amônio",
    "Pronto para uso.",
  ),
  documentedFormula(
    "desinfetante-qualidade",
    "Desinfetante de Boa Qualidade",
    "CV-GER-003",
    "lauril, isotiazolinona",
    "Pronto para uso.",
  ),
  documentedFormula(
    "desinfetante-pinho",
    "Desinfetante Pinho Sol",
    "CV-GER-004",
    "óleo de pinho, ricinoleato de sódio, hipoclorito",
    "Pronto para uso.",
  ),
  documentedFormula(
    "xampu-veiculos",
    "Xampu para Veículos",
    "CV-AUT-001",
    "ácido sulfônico, metassilicato de sódio, tripolifosfato",
    "1 para 30 litros de água.",
  ),
  documentedFormula(
    "solupan-alcalino",
    "Solupan Alcalino Forte",
    "CV-AUT-002",
    "amido, soda cáustica, ácido sulfônico",
    "5 L de concentrado para 200 L de água.",
  ),
  documentedFormula(
    "intercap-fosforico",
    "Intercap Decapante 1:20 (Ácido Fosfórico / Muriático)",
    "CV-AUT-003",
    "ácido fosfórico, ácido sulfônico, ácido muriático",
    "1 para 20 de água.",
  ),
  documentedFormula(
    "intercap-fluoridrico",
    "Intercap Decapante Pesado (Ácido Fluorídrico / Muriático)",
    "CV-AUT-004",
    "ácido fluorídrico, ácido sulfônico, ácido muriático",
    "Diluição de uso liberada com a licença.",
  ),
  documentedFormula(
    "limpa-pneu",
    "Limpa Pneu (Pretinho)",
    "CV-AUT-005",
    "glicerina, álcool",
    "Pronto para uso.",
  ),
];

export function profitPerLiter(row: FormulaRecord): number {
  return row.suggestedSalePrice - row.costPerLiter;
}

export function marginPercent(row: FormulaRecord): number {
  if (row.suggestedSalePrice <= 0) return 0;
  return ((row.suggestedSalePrice - row.costPerLiter) / row.suggestedSalePrice) * 100;
}

export type FinanceKpis = {
  avgMarginPercent: number;
  totalInventoryCost: number;
  revenueProjection: number;
};

export function computeFinanceKpis(rows: FormulaRecord[]): FinanceKpis {
  if (rows.length === 0) {
    return { avgMarginPercent: 0, totalInventoryCost: 0, revenueProjection: 0 };
  }
  const margins = rows.map((r) => marginPercent(r));
  const avgMarginPercent = margins.reduce((a, b) => a + b, 0) / margins.length;
  const totalInventoryCost = rows.reduce((s, r) => s + r.costPerLiter * r.inventoryLiters, 0);
  const revenueProjection = rows.reduce((s, r) => s + r.suggestedSalePrice * r.inventoryLiters, 0);
  return { avgMarginPercent, totalInventoryCost, revenueProjection };
}
