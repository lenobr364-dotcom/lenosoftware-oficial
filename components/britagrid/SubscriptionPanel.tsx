"use client";

import type { ComercialSubscription } from "@/lib/comercial/types";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type Plan = {
  id: "operador_locador" | "frota_enterprise";
  name: string;
  priceMonthlyBrl: number;
  features: string[];
};

type Billing = {
  cnpj: string;
  brand: string;
  plans: Plan[];
  commission: { subscriberLabel: string; adHocLabel: string };
};

const ACTOR_KEY = "leno-britagrid-actor";

export function SubscriptionPanel() {
  const t = useTranslations("Britagrid");
  const locale = useLocale();
  const [actorId, setActorId] = useState("");
  const [billing, setBilling] = useState<Billing | null>(null);
  const [subscriptions, setSubscriptions] = useState<ComercialSubscription[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled || typeof window === "undefined") return;
      let id = window.localStorage.getItem(ACTOR_KEY);
      if (!id) {
        id = `cliente-${crypto.randomUUID()}`;
        window.localStorage.setItem(ACTOR_KEY, id);
      }
      setActorId(id);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!actorId) return;
    let cancelled = false;
    void fetch(`/api/comercial/subscriptions?actorId=${encodeURIComponent(actorId)}`).then(
      async (res) => {
        const json = (await res.json()) as {
          ok?: boolean;
          billing?: Billing;
          subscriptions?: ComercialSubscription[];
          message?: string;
        };
        if (cancelled) return;
        if (!res.ok || !json.ok || !json.billing) {
          setError(json.message ?? t("assinaturaLoadError"));
          return;
        }
        setBilling(json.billing);
        setSubscriptions(json.subscriptions ?? []);
      },
      () => {
        if (!cancelled) setError(t("assinaturaLoadError"));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [actorId, t]);

  const active = subscriptions.find((item) => item.status === "active") ?? null;

  async function subscribe(planId: Plan["id"]) {
    setBusy(true);
    setError(null);
    const response = await fetch("/api/comercial/subscriptions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actorId, planId }),
    });
    const json = (await response.json()) as { ok?: boolean; subscription?: ComercialSubscription; message?: string };
    setBusy(false);
    if (!response.ok || !json.ok || !json.subscription) {
      setError(json.message ?? t("assinaturaLoadError"));
      return;
    }
    setSubscriptions((current) => [json.subscription!, ...current.filter((item) => item.id !== json.subscription!.id)]);
  }

  async function cancel(id: string) {
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/comercial/subscriptions/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actorId }),
    });
    const json = (await response.json()) as { ok?: boolean; subscription?: ComercialSubscription; message?: string };
    setBusy(false);
    if (!response.ok || !json.ok || !json.subscription) {
      setError(json.message ?? t("assinaturaLoadError"));
      return;
    }
    setSubscriptions((current) => current.map((item) => (item.id === json.subscription!.id ? json.subscription! : item)));
  }

  const price = (value: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(value);

  return (
    <section className="cv-glass rounded-[2rem] px-6 py-10 md:px-12">
      <p className="text-[0.68rem] uppercase tracking-[0.28em] text-[#D4AF37]">{t("assinaturaEyebrow")}</p>
      <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-[#f4f1ea]">{t("assinaturaTitle")}</h1>
      <p className="mt-4 max-w-2xl text-sm leading-7 text-[#f4f1ea]/72">{t("assinaturaLead")}</p>
      {billing ? (
        <p className="mt-4 text-sm text-[#f3e2a4]">
          {billing.brand} · CNPJ {billing.cnpj} · {billing.commission.subscriberLabel} · {billing.commission.adHocLabel}
        </p>
      ) : null}
      <p className="mt-3 max-w-2xl text-sm leading-6 text-emerald-100/80">{t("assinaturaPaymentClosed")}</p>
      {error ? <p className="mt-4 text-sm text-rose-200">{error}</p> : null}
      {active ? (
        <div className="mt-8 rounded-2xl border border-[#10B981]/40 bg-black/30 px-5 py-4">
          <p className="text-xs uppercase tracking-[0.16em] text-[#10B981]">{t("assinaturaActive")}</p>
          <p className="mt-2 text-xl text-[#f4f1ea]">
            {active.planName} · {price(active.priceMonthlyBrl)}
            {t("assinaturaPerMonth")}
          </p>
          <p className="mt-1 text-sm text-white/55">{t("assinaturaUnpaid")}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void cancel(active.id)}
            className="mt-4 rounded-full border border-[#D4AF37]/50 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#D4AF37] disabled:opacity-50"
          >
            {t("assinaturaCancel")}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {(billing?.plans ?? []).map((plan) => (
            <article key={plan.id} className="rounded-2xl border border-white/10 bg-black/30 p-5">
              <h2 className="text-lg text-[#f4f1ea]">{plan.name}</h2>
              <p className="mt-2 text-3xl text-[#f3e2a4]">
                {price(plan.priceMonthlyBrl)}
                <span className="text-sm text-white/50">{t("assinaturaPerMonth")}</span>
              </p>
              <ul className="mt-4 space-y-1 text-sm text-[#f4f1ea]/70">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
              <button
                type="button"
                disabled={busy || !actorId}
                onClick={() => void subscribe(plan.id)}
                className="mt-5 rounded-full bg-[#10B981] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-black disabled:opacity-50"
              >
                {t("assinaturaSubscribe")}
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
