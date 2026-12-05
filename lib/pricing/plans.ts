export type PlanTierId = "standard" | "enterprise" | "global";

export type PricingCurrency = "USD" | "EUR" | "BRL";

export type PlanBilling = "once" | "quote";

/**
 * Licenciamento técnico não exclusivo, Brasil e exterior. Valores em USD.
 * `standard`: licença individual de 1 formulação documentada, pagamento único.
 * `global`: pacote completo das 11 formulações documentadas, pagamento único.
 * `enterprise`: implantação e consultoria industrial sob medida, a partir deste valor, sob consulta.
 */
export const PLAN_USD_MONTHLY: Record<PlanTierId, number> = {
  standard: 1_490,
  enterprise: 3_500,
  global: 12_900,
};

export const PLAN_BILLING: Record<PlanTierId, PlanBilling> = {
  standard: "once",
  enterprise: "quote",
  global: "once",
};

export function planBilling(id: PlanTierId): PlanBilling {
  return PLAN_BILLING[id];
}

export function planIds(): PlanTierId[] {
  return ["standard", "enterprise", "global"];
}
