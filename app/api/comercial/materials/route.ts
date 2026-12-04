import { NextResponse } from "next/server";
import { z } from "zod";

import { jsonApiError } from "@/lib/api-error-response";
import { listMaterials, updateMaterialDensity } from "@/lib/comercial/store";

export const runtime = "nodejs";

const patchSchema = z.object({
  id: z.string().min(1),
  densityTPerM3: z.number().positive().max(30),
});

export async function GET() {
  return NextResponse.json({ ok: true, materials: listMaterials() });
}

export async function PATCH(request: Request) {
  try {
    const json = await request.json();
    const parsed = patchSchema.safeParse(json);
    if (!parsed.success) {
      return jsonApiError(400, {
        error: "invalid_payload",
        message: "Densidade inválida.",
        scope: "comercial.materials.PATCH",
        cause: parsed.error,
      });
    }
    const updated = updateMaterialDensity(parsed.data.id, parsed.data.densityTPerM3);
    if (!updated.ok) {
      return jsonApiError(400, {
        error: updated.error,
        message: updated.message,
        scope: "comercial.materials.PATCH",
      });
    }
    return NextResponse.json({ ok: true, material: updated.material });
  } catch (cause) {
    return jsonApiError(500, {
      error: "comercial_materials_failed",
      message: "Falha ao atualizar o minério.",
      scope: "comercial.materials.PATCH",
      cause,
    });
  }
}
