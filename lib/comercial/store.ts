import {
  EXPECTED_LENO_CNPJ,
  LENO_EXCLUSIVITY_VERSION,
  isExpectedLenoCnpj,
  type ExclusivityAcceptanceRecord,
} from "@/lib/anti-disintermediation/exclusivity-terms";
import {
  maskContactText,
  maskPublicContactFields,
  sanitizeUserInput,
} from "@/lib/anti-disintermediation/contact-sanitize";
import { FROTA_COMERCIAL_SEED } from "@/lib/comercial/catalog";
import { isFeedMaterialId, type FeedMaterial } from "@/lib/comercial/materials";
import { readPersistedState, writePersistedState } from "@/lib/comercial/persist";
import { getComercialPlan, type ComercialPlanId } from "@/lib/comercial/plans";
import type {
  ComercialEquipment,
  ComercialMessage,
  ComercialProposal,
  ComercialSubscription,
  PublicEquipment,
} from "@/lib/comercial/types";

type StoreShape = {
  equipment: ComercialEquipment[];
  proposals: ComercialProposal[];
  messages: ComercialMessage[];
  exclusivityLog: ExclusivityAcceptanceRecord[];
  subscriptions: ComercialSubscription[];
  materials: FeedMaterial[];
};

const globalForComercial = globalThis as unknown as {
  __lenoComercialStore?: StoreShape;
};

function createStore(): StoreShape {
  const persisted = readPersistedState();
  return {
    equipment: FROTA_COMERCIAL_SEED.map((e) => ({ ...e, contactReleased: false })),
    proposals: persisted.proposals,
    messages: persisted.messages,
    exclusivityLog: persisted.exclusivityLog,
    subscriptions: persisted.subscriptions,
    materials: persisted.materials,
  };
}

function persist(): void {
  const current = store();
  writePersistedState({
    proposals: current.proposals,
    messages: current.messages,
    exclusivityLog: current.exclusivityLog,
    subscriptions: current.subscriptions,
    materials: current.materials,
  });
}

/** Sem provedor real, a ficha pública nunca trata o contato como liberado. */
function contactGateOpen(): boolean {
  return false;
}

function store(): StoreShape {
  if (!globalForComercial.__lenoComercialStore) {
    globalForComercial.__lenoComercialStore = createStore();
  }
  return globalForComercial.__lenoComercialStore;
}

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function toPublicEquipment(eq: ComercialEquipment): PublicEquipment {
  const released = contactGateOpen() && eq.contactReleased;
  const maskedFields = maskPublicContactFields(
    {
      phone: eq.phone,
      whatsapp: eq.whatsapp,
      email: eq.email,
      social: eq.social,
      website: eq.website,
    },
    released,
  );

  const description = released ? eq.description : maskContactText(eq.description).sanitized;
  const observations =
    eq.observations == null
      ? undefined
      : released
        ? eq.observations
        : maskContactText(eq.observations).sanitized;

  return {
    id: eq.id,
    codigo: eq.codigo,
    name: eq.name,
    type: eq.type,
    region: eq.region,
    capacityTph: eq.capacityTph,
    hourlyRateBrl: eq.hourlyRateBrl,
    description,
    observations,
    status: eq.status,
    ownerId: eq.ownerId,
    ownerDisplayName: eq.ownerDisplayName,
    phone: maskedFields.phone ?? null,
    whatsapp: maskedFields.whatsapp ?? null,
    email: maskedFields.email ?? null,
    social: maskedFields.social ?? null,
    website: maskedFields.website ?? null,
    contactReleased: released,
  };
}

export function listPublicEquipment(): PublicEquipment[] {
  return store().equipment.map(toPublicEquipment);
}

export function getPublicEquipment(id: string): PublicEquipment | null {
  const eq = store().equipment.find((e) => e.id === id);
  return eq ? toPublicEquipment(eq) : null;
}

export function getEquipmentRaw(id: string): ComercialEquipment | null {
  return store().equipment.find((e) => e.id === id) ?? null;
}

export type CreateProposalInput = {
  equipmentId: string;
  locatarioId: string;
  locatarioDisplayName: string;
  notes: string;
  requestedHours: number;
  estimatedTons: number;
};

export function createProposal(input: CreateProposalInput):
  | { ok: true; proposal: ComercialProposal; notesSanitized: boolean }
  | { ok: false; error: string; message: string } {
  const eq = getEquipmentRaw(input.equipmentId);
  if (!eq) {
    return { ok: false, error: "equipment_not_found", message: "Equipamento não encontrado." };
  }

  const notesResult = sanitizeUserInput(input.notes ?? "", "mask");
  const now = new Date().toISOString();
  const proposal: ComercialProposal = {
    id: newId("prop"),
    equipmentId: eq.id,
    equipmentName: eq.name,
    locadorId: eq.ownerId,
    locatarioId: input.locatarioId,
    locatarioDisplayName: input.locatarioDisplayName.trim() || "Locatário",
    notes: notesResult.sanitized,
    requestedHours: Math.max(1, Number(input.requestedHours) || 1),
    estimatedTons: Math.max(0, Number(input.estimatedTons) || 0),
    status: "enviada",
    exclusivityAccepted: false,
    exclusivityVersion: null,
    exclusivityAcceptedAt: null,
    exclusivityActorId: null,
    contactReleased: false,
    pixPaid: false,
    createdAt: now,
    updatedAt: now,
  };
  store().proposals.unshift(proposal);
  persist();
  return { ok: true, proposal: publicProposal(proposal), notesSanitized: notesResult.changed };
}

function publicProposal(p: ComercialProposal): ComercialProposal {
  const released = contactGateOpen() && p.contactReleased;
  return {
    ...p,
    contactReleased: released,
    notes: released ? p.notes : maskContactText(p.notes).sanitized,
  };
}

export function listProposals(): ComercialProposal[] {
  return store().proposals.map(publicProposal);
}

export function getProposal(id: string): ComercialProposal | null {
  const p = store().proposals.find((x) => x.id === id);
  return p ? publicProposal(p) : null;
}

export type AcceptProposalInput = {
  proposalId: string;
  actorId: string;
  actorRole: "locador" | "locatario" | "operador" | "cliente";
  acceptExclusivity: boolean;
  acknowledgeCnpj: string;
};

export function acceptProposal(input: AcceptProposalInput):
  | { ok: true; proposal: ComercialProposal; exclusivity: ExclusivityAcceptanceRecord }
  | { ok: false; error: string; message: string } {
  const raw = store().proposals.find((x) => x.id === input.proposalId);
  if (!raw) {
    return { ok: false, error: "proposal_not_found", message: "Proposta não encontrada." };
  }
  if (!input.acceptExclusivity) {
    return {
      ok: false,
      error: "exclusivity_required",
      message:
        "É obrigatório aceitar os termos de exclusividade e comissão da Leno.software para formalizar a proposta.",
    };
  }
  if (!isExpectedLenoCnpj(input.acknowledgeCnpj)) {
    return {
      ok: false,
      error: "cnpj_mismatch",
      message: `Confirme o CNPJ da Leno.software (${EXPECTED_LENO_CNPJ}) para registrar o aceite.`,
    };
  }

  const now = new Date().toISOString();
  const record: ExclusivityAcceptanceRecord = {
    accepted: true,
    version: LENO_EXCLUSIVITY_VERSION,
    acceptedAt: now,
    actorId: input.actorId,
    actorRole: input.actorRole,
    proposalId: raw.id,
    cnpjAcknowledged: EXPECTED_LENO_CNPJ,
  };

  raw.status = "aceita";
  raw.exclusivityAccepted = true;
  raw.exclusivityVersion = LENO_EXCLUSIVITY_VERSION;
  raw.exclusivityAcceptedAt = now;
  raw.exclusivityActorId = input.actorId;
  raw.updatedAt = now;
  store().exclusivityLog.push(record);
  persist();

  return { ok: true, proposal: publicProposal(raw), exclusivity: record };
}

/**
 * O gate de contato fica fechado. `formalize` e o Pix simulado não confirmam
 * pagamento e não revelam telefone, WhatsApp, e-mail, @usuário nem link.
 */
export function formalizeAndReleaseContacts(proposalId: string):
  | { ok: true; proposal: ComercialProposal; equipment: PublicEquipment }
  | { ok: false; error: string; message: string } {
  const raw = store().proposals.find((x) => x.id === proposalId);
  if (!raw) {
    return { ok: false, error: "proposal_not_found", message: "Proposta não encontrada." };
  }
  return {
    ok: false,
    error: "payment_not_confirmed",
    message:
      "Contato bloqueado. A liberação só ocorre depois de pagamento confirmado por um provedor real. Formalize e o Pix simulado não abrem o gate.",
  };
}

export type PostMessageInput = {
  proposalId: string;
  senderId: string;
  senderRole: "locador" | "locatario" | "operador" | "cliente";
  body: string;
};

export function postMessage(input: PostMessageInput):
  | { ok: true; message: ComercialMessage }
  | { ok: false; error: string; message: string } {
  const proposal = store().proposals.find((p) => p.id === input.proposalId);
  if (!proposal) {
    return { ok: false, error: "proposal_not_found", message: "Proposta não encontrada." };
  }

  const result = sanitizeUserInput(input.body ?? "", "mask");
  if (!result.sanitized.trim() && result.blocked) {
    return {
      ok: false,
      error: "contact_blocked",
      message:
        "Mensagem bloqueada: remova telefones, WhatsApp, e-mails, @usuários e links externos. Use apenas o fluxo intermediado da plataforma.",
    };
  }

  const msg: ComercialMessage = {
    id: newId("msg"),
    proposalId: input.proposalId,
    senderId: input.senderId,
    senderRole: input.senderRole,
    body: result.sanitized,
    createdAt: new Date().toISOString(),
    sanitized: result.changed,
    blockedAttempt: result.blocked,
  };
  store().messages.push(msg);
  persist();
  return { ok: true, message: msg };
}

export function listMessages(proposalId: string): ComercialMessage[] {
  return store()
    .messages.filter((m) => m.proposalId === proposalId)
    .map((m) => ({
      ...m,
      body: maskContactText(m.body).sanitized,
    }));
}

export function listMaterials(): FeedMaterial[] {
  return store().materials.map((item) => ({ ...item }));
}

export function updateMaterialDensity(id: string, densityTPerM3: number):
  | { ok: true; material: FeedMaterial }
  | { ok: false; error: string; message: string } {
  if (!isFeedMaterialId(id)) {
    return { ok: false, error: "material_not_found", message: "Minério não cadastrado." };
  }
  const density = Number(densityTPerM3);
  if (!Number.isFinite(density) || density <= 0 || density > 30) {
    return { ok: false, error: "invalid_density", message: "Informe uma densidade aparente maior que zero." };
  }
  const material = store().materials.find((item) => item.id === id);
  if (!material) {
    return { ok: false, error: "material_not_found", message: "Minério não cadastrado." };
  }
  material.densityTPerM3 = Math.round(density * 1000) / 1000;
  persist();
  return { ok: true, material: { ...material } };
}

export function listSubscriptions(actorId: string): ComercialSubscription[] {
  return store()
    .subscriptions.filter((item) => item.actorId === actorId)
    .map((item) => ({ ...item, paymentConfirmed: false }));
}

export function createSubscription(input: { actorId: string; planId: ComercialPlanId }):
  | { ok: true; subscription: ComercialSubscription }
  | { ok: false; error: string; message: string; subscription?: ComercialSubscription } {
  const actorId = input.actorId.trim();
  if (!actorId) {
    return { ok: false, error: "actor_required", message: "Identifique o cliente para registrar a assinatura." };
  }
  let plan;
  try {
    plan = getComercialPlan(input.planId);
  } catch {
    return { ok: false, error: "unknown_plan", message: "Plano comercial desconhecido." };
  }
  const current = store().subscriptions.find((item) => item.actorId === actorId && item.status === "active");
  if (current) {
    return {
      ok: false,
      error: "subscription_active",
      message: "Já existe uma assinatura ativa. Cancele a recorrência antes de registrar outra.",
      subscription: { ...current, paymentConfirmed: false },
    };
  }
  const now = new Date().toISOString();
  const subscription: ComercialSubscription = {
    id: newId("sub"),
    actorId,
    planId: plan.id,
    planName: plan.name,
    priceMonthlyBrl: plan.priceMonthlyBrl,
    status: "active",
    paymentConfirmed: false,
    createdAt: now,
    canceledAt: null,
  };
  store().subscriptions.unshift(subscription);
  persist();
  return { ok: true, subscription };
}

export function cancelSubscription(input: { actorId: string; subscriptionId: string }):
  | { ok: true; subscription: ComercialSubscription }
  | { ok: false; error: string; message: string } {
  const subscription = store().subscriptions.find(
    (item) => item.id === input.subscriptionId && item.actorId === input.actorId,
  );
  if (!subscription) {
    return { ok: false, error: "subscription_not_found", message: "Assinatura não encontrada para este cliente." };
  }
  if (subscription.status !== "canceled") {
    subscription.status = "canceled";
    subscription.canceledAt = new Date().toISOString();
    subscription.paymentConfirmed = false;
    persist();
  }
  return { ok: true, subscription: { ...subscription, paymentConfirmed: false } };
}

export function resetComercialStoreForTests(): void {
  globalForComercial.__lenoComercialStore = undefined;
}

export function listExclusivityLog(): ExclusivityAcceptanceRecord[] {
  return [...store().exclusivityLog];
}
