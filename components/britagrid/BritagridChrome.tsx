import { AntiDisintermediationBanner } from "@/components/comercial/AntiDisintermediationBanner";
import { LenoSeal } from "@/app/components/executive/LenoSeal";
import { LocaleSwitch } from "@/app/components/executive/LocaleSwitch";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

export type BritagridSection = "hub" | "frota" | "custos" | "assinatura";

const linkClass = (active: boolean, tone: "gold" | "emerald") => {
  if (active && tone === "gold") return "border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#f3e2a4]";
  if (active) return "border-[#10B981]/70 bg-[#10B981]/15 text-emerald-100";
  if (tone === "gold") return "border-white/10 text-[#f4f1ea]/70 hover:border-[#D4AF37]/50 hover:text-[#D4AF37]";
  return "border-white/10 text-[#f4f1ea]/70 hover:border-[#10B981]/50 hover:text-emerald-200";
};

export async function BritagridChrome({
  current,
  children,
}: {
  current: BritagridSection;
  children: ReactNode;
}) {
  const t = await getTranslations("Britagrid");
  const item = (href: "/britagrid" | "/frota" | "/britagrid/custos" | "/britagrid/assinatura", section: BritagridSection, label: string, tone: "gold" | "emerald") => (
    <Link
      href={href}
      aria-current={current === section ? "page" : undefined}
      className={`rounded-full border px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] transition ${linkClass(current === section, tone)}`}
    >
      {label}
    </Link>
  );

  return (
    <div className="cv-executive min-h-screen">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-6">
        <div>
          <p className="text-xs uppercase tracking-[0.32em] text-[#10B981]">{t("brandLine")}</p>
          <LenoSeal className="mt-2" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <nav className="flex flex-wrap items-center gap-2" aria-label={t("navAria")}>
            <Link
              href="/"
              className="rounded-full border border-white/10 px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-[#f4f1ea]/70 transition hover:border-[#D4AF37]/50 hover:text-[#D4AF37]"
            >
              {t("navHome")}
            </Link>
            {item("/britagrid", "hub", t("navHub"), "gold")}
            {item("/frota", "frota", t("navFrota"), "emerald")}
            {item("/britagrid/custos", "custos", t("navCustos"), "gold")}
            {item("/britagrid/assinatura", "assinatura", t("navAssinatura"), "emerald")}
          </nav>
          <LocaleSwitch />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 pb-20">
        <AntiDisintermediationBanner />
        {children}
      </main>
    </div>
  );
}
