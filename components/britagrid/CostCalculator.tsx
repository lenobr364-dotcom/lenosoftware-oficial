"use client";

import type { FeedMaterial } from "@/lib/comercial/materials";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type ProductionResult = {
  totalBrl: number;
  costPerMachineHourBrl: number | null;
  costPerTonBrl: number | null;
  costPerCubicMeterBrl: number | null;
  densityTPerM3: number;
};

function money(locale: string, value: number | null): string {
  if (value == null) return "—";
  return new Intl.NumberFormat(locale, { style: "currency", currency: "BRL" }).format(value);
}

export function CostCalculator() {
  const t = useTranslations("Britagrid");
  const locale = useLocale();
  const [materials, setMaterials] = useState<FeedMaterial[]>([]);
  const [materialId, setMaterialId] = useState("hematita");
  const [density, setDensity] = useState("3.5");
  const [rental, setRental] = useState("10000");
  const [extras, setExtras] = useState("0");
  const [hours, setHours] = useState("10");
  const [tons, setTons] = useState("250");
  const [result, setResult] = useState<ProductionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/comercial/materials").then(
      async (res) => {
        const json = (await res.json()) as { ok?: boolean; materials?: FeedMaterial[] };
        if (cancelled || !json.ok || !json.materials?.length) return;
        setMaterials(json.materials);
        const first = json.materials[0]!;
        setMaterialId(first.id);
        setDensity(String(first.densityTPerM3));
      },
      () => {
        if (!cancelled) setError(t("custosLoadError"));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [t]);

  function onMaterial(id: string) {
    setMaterialId(id);
    const found = materials.find((item) => item.id === id);
    if (found) setDensity(String(found.densityTPerM3));
    setNotice(null);
  }

  async function onCalculate(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    const response = await fetch("/api/comercial/calc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "production_cost",
        rentalCostBrl: Number(rental),
        extrasBrl: Number(extras || 0),
        machineHours: Number(hours),
        tons: Number(tons),
        densityTPerM3: Number(density),
        materialId,
      }),
    });
    const json = (await response.json()) as { ok?: boolean; result?: ProductionResult; message?: string };
    if (!response.ok || !json.ok || !json.result) {
      setError(json.message ?? t("custosInvalid"));
      setResult(null);
      return;
    }
    setResult(json.result);
  }

  async function onSaveDensity() {
    setError(null);
    setNotice(null);
    const response = await fetch("/api/comercial/materials", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: materialId, densityTPerM3: Number(density) }),
    });
    const json = (await response.json()) as { ok?: boolean; material?: FeedMaterial; message?: string };
    if (!response.ok || !json.ok || !json.material) {
      setError(json.message ?? t("custosInvalid"));
      return;
    }
    setMaterials((current) => current.map((item) => (item.id === json.material!.id ? json.material! : item)));
    setNotice(t("custosSaved"));
  }

  return (
    <section className="cv-glass rounded-[2rem] px-6 py-10 md:px-12">
      <p className="text-[0.68rem] uppercase tracking-[0.28em] text-[#D4AF37]">{t("custosEyebrow")}</p>
      <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-[#f4f1ea]">{t("custosTitle")}</h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-[#f4f1ea]/72">{t("custosLead")}</p>
      <form onSubmit={(event) => void onCalculate(event)} className="mt-8 grid gap-4 md:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs uppercase tracking-[0.14em] text-white/50">
          {t("custosMaterial")}
          <select
            value={materialId}
            onChange={(event) => onMaterial(event.target.value)}
            className="rounded-xl border border-white/15 bg-black/40 px-3 py-3 text-sm normal-case tracking-normal text-[#f4f1ea]"
          >
            {materials.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs uppercase tracking-[0.14em] text-white/50">
          {t("custosDensity")}
          <input
            inputMode="decimal"
            value={density}
            onChange={(event) => setDensity(event.target.value)}
            className="rounded-xl border border-[#D4AF37]/30 bg-black/40 px-3 py-3 text-sm normal-case tracking-normal text-[#f3e2a4]"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs uppercase tracking-[0.14em] text-white/50">
          {t("custosRental")}
          <input value={rental} onChange={(event) => setRental(event.target.value)} inputMode="decimal" className="rounded-xl border border-white/15 bg-black/40 px-3 py-3 text-sm normal-case tracking-normal text-[#f4f1ea]" />
        </label>
        <label className="flex flex-col gap-1 text-xs uppercase tracking-[0.14em] text-white/50">
          {t("custosExtras")}
          <input value={extras} onChange={(event) => setExtras(event.target.value)} inputMode="decimal" className="rounded-xl border border-white/15 bg-black/40 px-3 py-3 text-sm normal-case tracking-normal text-[#f4f1ea]" />
        </label>
        <label className="flex flex-col gap-1 text-xs uppercase tracking-[0.14em] text-white/50">
          {t("custosHours")}
          <input value={hours} onChange={(event) => setHours(event.target.value)} inputMode="decimal" className="rounded-xl border border-white/15 bg-black/40 px-3 py-3 text-sm normal-case tracking-normal text-[#f4f1ea]" />
        </label>
        <label className="flex flex-col gap-1 text-xs uppercase tracking-[0.14em] text-white/50">
          {t("custosTons")}
          <input value={tons} onChange={(event) => setTons(event.target.value)} inputMode="decimal" className="rounded-xl border border-white/15 bg-black/40 px-3 py-3 text-sm normal-case tracking-normal text-[#f4f1ea]" />
        </label>
        <div className="flex flex-wrap gap-3 md:col-span-2">
          <button type="submit" className="rounded-full bg-[#10B981] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-black">
            {t("custosSubmit")}
          </button>
          <button type="button" onClick={() => void onSaveDensity()} className="rounded-full border border-[#D4AF37]/50 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#D4AF37]">
            {t("custosSaveDensity")}
          </button>
        </div>
      </form>
      {error ? <p className="mt-4 text-sm text-rose-200">{error}</p> : null}
      {notice ? <p className="mt-4 text-sm text-emerald-200">{notice}</p> : null}
      {result ? (
        <dl className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3">
            <dt className="text-[0.62rem] uppercase tracking-[0.16em] text-white/45">{t("custosTotal")}</dt>
            <dd className="mt-1 text-xl text-[#f4f1ea]">{money(locale, result.totalBrl)}</dd>
          </div>
          <div className="rounded-2xl border border-[#10B981]/30 bg-black/30 px-4 py-3">
            <dt className="text-[0.62rem] uppercase tracking-[0.16em] text-[#10B981]">{t("custosPerHour")}</dt>
            <dd className="mt-1 text-xl text-[#f4f1ea]">{money(locale, result.costPerMachineHourBrl)}</dd>
          </div>
          <div className="rounded-2xl border border-[#10B981]/30 bg-black/30 px-4 py-3">
            <dt className="text-[0.62rem] uppercase tracking-[0.16em] text-[#10B981]">{t("custosPerTon")}</dt>
            <dd className="mt-1 text-xl text-[#f4f1ea]">{money(locale, result.costPerTonBrl)}</dd>
          </div>
          <div className="rounded-2xl border border-[#D4AF37]/40 bg-black/30 px-4 py-3">
            <dt className="text-[0.62rem] uppercase tracking-[0.16em] text-[#D4AF37]">{t("custosPerCubic")}</dt>
            <dd className="mt-1 text-xl text-[#f3e2a4]">{money(locale, result.costPerCubicMeterBrl)}</dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
