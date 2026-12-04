import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonApiError } from "@/lib/api-error-response";
import { getPixBillingConfig } from "@/lib/comercial/plans";
import { createSubscription, listSubscriptions } from "@/lib/comercial/store";

export const runtime = "nodejs";

const createSchema = z.object({
  actorId: z.string().min(1).max(80),
  planId: z.enum(["operador_locador", "frota_enterprise"]),
});

export async function GET(request: Request) {
  const actorId = new URL(request.url).searchParams.get("actorId")?.trim() ?? "";
  if (!actorId) {
    return jsonApiError(400, {
      error: "actor_required",
      message: "Informe o cliente da assinatura.",
      scope: "comercial.subscriptions.GET",
    });
  }
  return NextResponse.json({
    ok: true,
    billing: getPixBillingConfig(),
    subscriptions: listSubscriptions(actorId),
    paymentGate: "closed",
  });
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = createSchema.safeParse(json);
    if (!parsed.success) {
      return jsonApiError(400, {
        error: "invalid_payload",
        message: "Dados de assinatura inválidos.",
        scope: "comercial.subscriptions.POST",
        cause: parsed.error,
      });
    }
    const created = createSubscription(parsed.data);
    if (!created.ok) {
      return jsonApiError(created.error === "subscription_active" ? 409 : 400, {
        error: created.error,
        message: created.message,
        scope: "comercial.subscriptions.POST",
      });
    }
    return NextResponse.json({
      ok: true,
      subscription: created.subscription,
      contactsReleased: false,
      paymentConfirmed: false,
    });
  } catch (cause) {
    return jsonApiError(500, {
      error: "comercial_subscriptions_failed",
      message: "Falha ao registrar a assinatura.",
      scope: "comercial.subscriptions.POST",
      cause,
    });
  }
}
