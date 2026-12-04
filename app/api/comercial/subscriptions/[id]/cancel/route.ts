import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonApiError } from "@/lib/api-error-response";
import { cancelSubscription } from "@/lib/comercial/store";

export const runtime = "nodejs";

const bodySchema = z.object({
  actorId: z.string().min(1).max(80),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return jsonApiError(400, {
        error: "invalid_payload",
        message: "Dados de cancelamento inválidos.",
        scope: "comercial.subscriptions.cancel.POST",
        cause: parsed.error,
      });
    }
    const canceled = cancelSubscription({
      actorId: parsed.data.actorId,
      subscriptionId: id,
    });
    if (!canceled.ok) {
      return jsonApiError(404, {
        error: canceled.error,
        message: canceled.message,
        scope: "comercial.subscriptions.cancel.POST",
      });
    }
    return NextResponse.json({
      ok: true,
      subscription: canceled.subscription,
      contactsReleased: false,
      paymentConfirmed: false,
    });
  } catch (cause) {
    return jsonApiError(500, {
      error: "comercial_subscriptions_cancel_failed",
      message: "Falha ao cancelar a recorrência.",
      scope: "comercial.subscriptions.cancel.POST",
      cause,
    });
  }
}
