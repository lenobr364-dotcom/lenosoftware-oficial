import { BritagridChrome } from "@/components/britagrid/BritagridChrome";
import { MaskedText } from "@/components/comercial/MaskedText";
import { Link } from "@/i18n/navigation";
import { listPublicEquipment } from "@/lib/comercial/store";
import type { EquipmentStatus, PublicEquipment } from "@/lib/comercial/types";
import { getLocale, getTranslations } from "next-intl/server";

const STATUS_TONE: Record<EquipmentStatus, string> = {
  disponivel: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  operacional: "border-emerald-400/40 bg-emerald-400/10 text-emerald-200",
  em_operacao: "border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#f3e2a4]",
  reservado: "border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#f3e2a4]",
  alerta: "border-amber-400/40 bg-amber-400/10 text-amber-100",
  em_manutencao: "border-white/15 bg-white/5 text-white/70",
};

function money(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

export async function FleetBoard({ mode }: { mode: "hub" | "frota" }) {
  const t = await getTranslations("Britagrid");
  const locale = await getLocale();
  const equipment = listPublicEquipment();
  const crushing = equipment.filter((item) => item.type.startsWith("britador") || item.type === "conjunto_fechado").length;
  const screening = equipment.length - crushing;

  return (
    <BritagridChrome current={mode}>
        <section className="cv-glass rounded-[2rem] px-6 py-12 md:px-12 md:py-16">
          <p className="text-[0.68rem] uppercase tracking-[0.28em] text-[#D4AF37]">
            {mode === "hub" ? t("hubEyebrow") : t("frotaEyebrow")}
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-[#f4f1ea] md:text-6xl">
            {mode === "hub" ? t("hubTitle") : t("frotaTitle")}
          </h1>
          <p className="mt-6 max-w-2xl text-sm leading-7 text-[#f4f1ea]/72 md:text-base">
            {mode === "hub" ? t("hubLead") : t("frotaLead")}
          </p>
          <dl className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 backdrop-blur-md">
              <dt className="text-[0.62rem] uppercase tracking-[0.16em] text-[#D4AF37]/80">{t("statSets")}</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#f4f1ea]">{equipment.length}</dd>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 backdrop-blur-md">
              <dt className="text-[0.62rem] uppercase tracking-[0.16em] text-[#10B981]/80">{t("statCrushing")}</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#f4f1ea]">{crushing}</dd>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 backdrop-blur-md">
              <dt className="text-[0.62rem] uppercase tracking-[0.16em] text-[#10B981]/80">{t("statScreening")}</dt>
              <dd className="mt-1 text-2xl font-semibold text-[#f4f1ea]">{screening}</dd>
            </div>
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            {mode === "hub" ? (
              <Link
                href="/frota"
                className="rounded-full bg-[#10B981] px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-black transition hover:bg-[#34d399]"
              >
                {t("hubCta")}
              </Link>
            ) : (
              <Link
                href="/britagrid"
                className="rounded-full border border-[#D4AF37]/50 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#D4AF37] transition hover:border-[#D4AF37]"
              >
                {t("frotaCta")}
              </Link>
            )}
          </div>
        </section>

        {equipment.length === 0 ? (
          <p className="cv-glass rounded-3xl px-6 py-10 text-sm text-[#f4f1ea]/70">{t("empty")}</p>
        ) : (
          <ul className="grid gap-5 md:grid-cols-2">
            {equipment.map((item) => (
              <li key={item.id}>
                <FleetCard item={item} locale={locale} />
              </li>
            ))}
          </ul>
        )}
    </BritagridChrome>
  );
}

async function FleetCard({ item, locale }: { item: PublicEquipment; locale: string }) {
  const t = await getTranslations("Britagrid");
  const name = t(`sets.${item.id}.name`);
  const description = t(`sets.${item.id}.description`);
  const typeLabel = t(`types.${item.type}`);
  const regionLabel = t(`regions.${item.region}`);
  const statusLabel = t(`status_${item.status}`);

  return (
    <article className="cv-glass flex h-full flex-col rounded-[1.6rem] p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-[#D4AF37]">{item.codigo}</p>
        <span className={`rounded-full border px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] ${STATUS_TONE[item.status]}`}>
          {statusLabel}
        </span>
      </div>
      <h2 className="mt-3 text-xl font-semibold tracking-tight text-[#f4f1ea]">{name}</h2>
      <p className="mt-1 text-xs uppercase tracking-[0.16em] text-[#10B981]">{typeLabel}</p>
      <p className="mt-4 text-sm leading-6 text-[#f4f1ea]/75">
        <MaskedText text={description} released={item.contactReleased} />
      </p>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[0.62rem] uppercase tracking-[0.14em] text-white/40">{t("capacity")}</dt>
          <dd className="mt-1 text-[#f4f1ea]">{t("capacityValue", { value: item.capacityTph })}</dd>
        </div>
        <div>
          <dt className="text-[0.62rem] uppercase tracking-[0.14em] text-white/40">{t("circuit")}</dt>
          <dd className="mt-1 text-[#f4f1ea]">{regionLabel}</dd>
        </div>
        <div>
          <dt className="text-[0.62rem] uppercase tracking-[0.14em] text-white/40">{t("hourReference")}</dt>
          <dd className="mt-1 text-[#f3e2a4]">{money(locale, item.hourlyRateBrl)}</dd>
        </div>
        <div>
          <dt className="text-[0.62rem] uppercase tracking-[0.14em] text-white/40">{t("operator")}</dt>
          <dd className="mt-1 text-[#f4f1ea]">{item.ownerDisplayName}</dd>
        </div>
      </dl>
      <div className="mt-5 rounded-2xl border border-[#D4AF37]/25 bg-black/35 px-4 py-3">
        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-[#D4AF37]">{t("contactLockedTitle")}</p>
        <p className="mt-1 text-xs leading-5 text-[#f4f1ea]/65">{t("contactLockedBody")}</p>
      </div>
    </article>
  );
}
