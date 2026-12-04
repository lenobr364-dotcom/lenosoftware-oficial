import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { FleetBoard } from "@/components/britagrid/FleetBoard";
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
    routing.locales.map((l) => [l, `${baseUrl}/${l}/britagrid`]),
  );
  languages["x-default"] = `${baseUrl}/en/britagrid`;
  return {
    title: t("metaTitleHub"),
    description: t("metaDescriptionHub"),
    alternates: { canonical: `${baseUrl}/${locale}/britagrid`, languages },
  };
}

export default async function BritagridPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <FleetBoard mode="hub" />;
}
