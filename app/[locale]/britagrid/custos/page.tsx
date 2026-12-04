import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BritagridChrome } from "@/components/britagrid/BritagridChrome";
import { CostCalculator } from "@/components/britagrid/CostCalculator";
import { routing } from "@/i18n/routing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Britagrid" });
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const languages: Record<string, string> = Object.fromEntries(
    routing.locales.map((l) => [l, `${baseUrl}/${l}/britagrid/custos`]),
  );
  languages["x-default"] = `${baseUrl}/en/britagrid/custos`;
  return {
    title: t("metaTitleCustos"),
    description: t("metaDescriptionCustos"),
    alternates: { canonical: `${baseUrl}/${locale}/britagrid/custos`, languages },
  };
}

export default async function CustosPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <BritagridChrome current="custos">
      <CostCalculator />
    </BritagridChrome>
  );
}
