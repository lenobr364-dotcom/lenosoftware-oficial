import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonApiError } from "@/lib/api-error-response";
import { EXPECTED_LENO_CNPJ } from "@/lib/anti-disintermediation/exclusivity-terms";
import {
  COMERCIAL_PLANS,
  calculateCommissionBrl,
  type CommissionKind,
} from "@/lib/comercial/plans";
import { getProposal } from "@/lib/comercial/store";

export const runtime = "nodejs";

/**
 * Pix do fluxo comercial Leno.Software.
 * Sem provedor real, a cobrança não é confirmada e o contato não é liberado.
 */
const pixSchema = z.object({
  proposalId: z.string().min(1),
  valor: z.number().positive().max(10_000_000),
  descricao: z.string().min(1).max(500),
  clienteEmail: z.string().email().max(320),
  planId: z.enum(["operador_locador", "frota_enterprise"]).optional(),
  commissionKind: z.enum(["subscriber", "adhoc"]).optional().default("subscriber"),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = pixSchema.safeParse(json);
    if (!parsed.success) {
      return jsonApiError(400, {
        error: "invalid_payload",
        message: "Dados Pix inválidos.",
        scope: "comercial.pix.POST",
        cause: parsed.error,
      });
    }

    const proposal = getProposal(parsed.data.proposalId);
    if (!proposal) {
      return jsonApiError(404, {
        error: "proposal_not_found",
        message: "Proposta não encontrada.",
        scope: "comercial.pix.POST",
      });
    }
    if (!proposal.exclusivityAccepted) {
      return jsonApiError(403, {
        error: "exclusivity_required",
        message:
          "Aceite os termos de exclusividade/comissão Leno.software antes de gerar o Pix.",
        scope: "comercial.pix.POST",
      });
    }

    const plan = parsed.data.planId
      ? COMERCIAL_PLANS.find((p) => p.id === parsed.data.planId) ?? null
      : null;
    const commissionKind = (parsed.data.commissionKind ?? "subscriber") as CommissionKind;
    const commissionBrl = calculateCommissionBrl(parsed.data.valor, commissionKind);

    return NextResponse.json({
      ok: true,
      status: "pagamento_nao_confirmado",
      agente_emissor: "Leno.Software",
      canal: "Santander PJ · Pix",
      cnpj: EXPECTED_LENO_CNPJ,
      plan,
      commission: {
        kind: commissionKind,
        rate: commissionKind === "subscriber" ? 0.025 : 0.04,
        amountBrl: commissionBrl,
      },
      proposal,
      contactsReleased: false,
      message:
        "Não há provedor de pagamento real. O Pix simulado não confirma a cobrança e não libera telefone, WhatsApp, e-mail, @usuário nem links.",
      timestamp: new Date().toISOString(),
    });
  } catch (cause) {
    return jsonApiError(500, {
      error: "comercial_pix_failed",
      message: "Falha ao gerar cobrança Pix.",
      scope: "comercial.pix.POST",
      cause,
    });
  }
}
