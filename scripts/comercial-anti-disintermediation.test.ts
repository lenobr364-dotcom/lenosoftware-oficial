/**
 * Testes da camada anti-desintermediação no fluxo comercial existente.
 * Uso: npx tsx scripts/comercial-anti-disintermediation.test.ts
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  calculateCostPerCubicMeter,
  calculateCostPerTon,
  calculateDetailedProposalCost,
  calculateMachineHourCost,
  calculateProductionCost,
} from "../lib/anti-disintermediation/calculators";
import {
  CONTACT_MASK,
  HANDLE_MASK,
  LINK_MASK,
  containsBlockedContact,
  maskContactText,
  sanitizeUserInput,
} from "../lib/anti-disintermediation/contact-sanitize";
import {
  COMERCIAL_PLANS,
  MARKETPLACE_COMMISSION,
  calculateCommissionBrl,
  getPixBillingConfig,
} from "../lib/comercial/plans";
import {
  acceptProposal,
  cancelSubscription,
  createProposal,
  createSubscription,
  formalizeAndReleaseContacts,
  getPublicEquipment,
  listMaterials,
  listPublicEquipment,
  listSubscriptions,
  resetComercialStoreForTests,
  updateMaterialDensity,
} from "../lib/comercial/store";

const stateFile = path.join(os.tmpdir(), `leno-comercial-test-${process.pid}.json`);
process.env.COMERCIAL_STATE_FILE = stateFile;
fs.rmSync(stateFile, { force: true });

function section(name: string) {
  console.log(`\n✓ ${name}`);
}

section("mascara telefone, whatsapp, email, @handle e links");
{
  const raw =
    "Me liga (66) 99999-1122 ou whatsapp 66988887777 email dono@pedreira.com @pedreiranorte https://fora.invalid e www.escape.invalid";
  const result = maskContactText(raw);
  assert.equal(result.blocked, true);
  assert.equal(result.changed, true);
  assert.ok(result.sanitized.includes(CONTACT_MASK));
  assert.ok(result.sanitized.includes(LINK_MASK) || result.sanitized.includes(HANDLE_MASK));
  assert.ok(!result.sanitized.includes("99999-1122"));
  assert.ok(!result.sanitized.includes("dono@pedreira.com"));
  assert.ok(!result.sanitized.includes("https://fora.invalid"));
}

section("reject mode esvazia texto com contato");
{
  const rejected = sanitizeUserInput("zap +55 11 98888-7777", "reject");
  assert.equal(rejected.blocked, true);
  assert.equal(rejected.sanitized, "");
}

section("texto limpo passa");
{
  const clean = maskContactText("Lote de Solupan disponível para licenciamento em Barra do Garças.");
  assert.equal(clean.blocked, false);
  assert.equal(clean.changed, false);
  assert.equal(containsBlockedContact(clean.original), false);
}

section("catálogo público lista conjuntos móveis e oculta contato");
{
  const list = listPublicEquipment();
  assert.ok(list.length >= 6);
  for (const item of list) {
    assert.equal(item.contactReleased, false);
    assert.equal(item.phone, null);
    assert.equal(item.whatsapp, null);
    assert.equal(item.email, null);
    assert.equal(item.social, null);
    assert.equal(item.website, null);
    assert.equal(containsBlockedContact(item.description), false);
    assert.equal(
      /barra do garças|cuiabá|cuiaba|são paulo|sao paulo/i.test(
        `${item.region} ${item.name} ${item.description} ${item.ownerDisplayName}`,
      ),
      false,
    );
  }
  assert.ok(list.some((item) => item.type.startsWith("britador") || item.type === "conjunto_fechado"));
  assert.ok(list.some((item) => item.type.startsWith("peneira") || item.type === "scalper"));
  assert.equal(getPublicEquipment("eq-exc-01"), null);
  const missing = createProposal({
    equipmentId: "eq-exc-01",
    locatarioId: "loc-1",
    locatarioDisplayName: "Obra X",
    notes: "Retorno no whatsapp 65999998888 por favor",
    requestedHours: 10,
    estimatedTons: 300,
  });
  assert.equal(missing.ok, false);
  if (missing.ok) throw new Error("fleet equipment must stay out of ChemVault");
  assert.equal(missing.error, "equipment_not_found");
}

section("calculadoras custo/t e hora-máquina intactas");
{
  const ton = calculateCostPerTon({ totalCostBrl: 10000, tons: 250 });
  assert.equal(ton.costPerTonBrl, 40);
  const hour = calculateMachineHourCost({
    rentalCostBrl: 8000,
    machineHours: 10,
    extrasBrl: 2000,
  });
  assert.equal(hour.costPerMachineHourBrl, 1000);
  assert.equal(calculateCostPerTon({ totalCostBrl: 10, tons: 0 }).costPerTonBrl, null);
}

section("planos Pix Santander PJ e comissão marketplace");
{
  assert.equal(COMERCIAL_PLANS.length, 2);
  assert.equal(COMERCIAL_PLANS[0]!.priceMonthlyBrl, 497);
  assert.equal(COMERCIAL_PLANS[1]!.priceMonthlyBrl, 1490);
  assert.equal(MARKETPLACE_COMMISSION.subscriberRate, 0.025);
  assert.equal(MARKETPLACE_COMMISSION.adHocRate, 0.04);
  assert.equal(calculateCommissionBrl(10000, "subscriber"), 250);
  assert.equal(calculateCommissionBrl(10000, "adhoc"), 400);
  const billing = getPixBillingConfig();
  assert.equal(billing.cnpj, "36.962.878/0001-55");
  assert.equal(billing.channel, "Santander PJ · Pix");
}

section("cálculo detalhado de custo permanece sem catálogo de britagem");
{
  const costs = calculateDetailedProposalCost({
    dryMachineHourBrl: 480,
    machineHours: 10,
    tons: 200,
    lithology: "granito",
    mobilizationBrl: 2500,
    demobilizationBrl: 1800,
  });
  assert.ok(costs.wearFactor > 1);
  assert.ok(costs.totalBrl > costs.dryMachineTotalBrl);
  assert.ok(costs.costPerTonBrl != null);
}

section("gate de contato permanece fechado sem provedor real");
{
  const created = createProposal({
    equipmentId: "set-mj-250",
    locatarioId: "loc-gate",
    locatarioDisplayName: "Obra",
    notes: "sem contato direto",
    requestedHours: 8,
    estimatedTons: 200,
  });
  assert.equal(created.ok, true);
  if (!created.ok) throw new Error("proposal");
  const accepted = acceptProposal({
    proposalId: created.proposal.id,
    actorId: "loc-gate",
    actorRole: "locatario",
    acceptExclusivity: true,
    acknowledgeCnpj: "36.962.878/0001-55",
  });
  assert.equal(accepted.ok, true);
  const released = formalizeAndReleaseContacts(created.proposal.id);
  assert.equal(released.ok, false);
  if (released.ok) throw new Error("gate");
  assert.equal(released.error, "payment_not_confirmed");
  const pub = getPublicEquipment("set-mj-250");
  assert.equal(pub?.phone, null);
  assert.equal(pub?.email, null);
  assert.equal(pub?.contactReleased, false);
}

section("R$/m³ usa a densidade e os minérios cadastrados");
{
  assert.equal(calculateCostPerCubicMeter({ costPerTonBrl: 40, densityTPerM3: 2.5 }).costPerCubicMeterBrl, 100);
  assert.equal(calculateCostPerCubicMeter({ costPerTonBrl: 40, densityTPerM3: 0 }).costPerCubicMeterBrl, null);
  const production = calculateProductionCost({
    rentalCostBrl: 8000,
    extrasBrl: 2000,
    machineHours: 10,
    tons: 250,
    densityTPerM3: 2,
  });
  assert.equal(production.costPerMachineHourBrl, 1000);
  assert.equal(production.costPerTonBrl, 40);
  assert.equal(production.costPerCubicMeterBrl, 80);
  const names = listMaterials().map((item) => item.name);
  assert.equal(names.length, 5);
  for (const name of ["Hematita", "Fosfato", "Manganês", "Terras raras", "Ouro"]) {
    assert.ok(names.includes(name), name);
  }
}

section("assinatura persiste o restart e o cancelamento não libera contato");
{
  const created = createSubscription({ actorId: "cliente-teste", planId: "operador_locador" });
  assert.equal(created.ok, true);
  if (!created.ok) throw new Error("sub");
  assert.equal(created.subscription.priceMonthlyBrl, 497);
  assert.equal(created.subscription.planName, "Operador/Locador");
  assert.equal(created.subscription.paymentConfirmed, false);
  resetComercialStoreForTests();
  const loaded = listSubscriptions("cliente-teste");
  assert.equal(loaded[0]?.status, "active");
  assert.equal(loaded[0]?.paymentConfirmed, false);
  const canceled = cancelSubscription({
    actorId: "cliente-teste",
    subscriptionId: created.subscription.id,
  });
  assert.equal(canceled.ok, true);
  if (!canceled.ok) throw new Error("cancel");
  assert.equal(canceled.subscription.status, "canceled");
  resetComercialStoreForTests();
  assert.equal(listSubscriptions("cliente-teste")[0]?.status, "canceled");
  const enterprise = createSubscription({ actorId: "cliente-teste", planId: "frota_enterprise" });
  assert.equal(enterprise.ok, true);
  if (!enterprise.ok) throw new Error("enterprise");
  assert.equal(enterprise.subscription.priceMonthlyBrl, 1490);
  assert.equal(enterprise.subscription.planName, "Frota Enterprise");
  const updated = updateMaterialDensity("hematita", 3.8);
  assert.equal(updated.ok, true);
  resetComercialStoreForTests();
  assert.equal(listMaterials().find((item) => item.id === "hematita")?.densityTPerM3, 3.8);
  assert.equal(getPublicEquipment("set-mj-250")?.contactReleased, false);
}

console.log("\nAll comercial anti-disintermediation tests passed.\n");
