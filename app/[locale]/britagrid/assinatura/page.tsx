import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BritagridChrome } from "@/components/britagrid/BritagridChrome";
import { SubscriptionPanel } from "@/components/britagrid/SubscriptionPanel";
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
    routing.locales.map((l) => [l, `${baseUrl}/${l}/britagrid/assinatura`]),
  );
  languages["x-default"] = `${baseUrl}/en/britagrid/assinatura`;
  return {
    title: t("metaTitleAssinatura"),
    description: t("metaDescriptionAssinatura"),
    alternates: { canonical: `${baseUrl}/${locale}/britagrid/assinatura`, languages },
  };
}

export default async function AssinaturaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <BritagridChrome current="assinatura">
      <SubscriptionPanel />
    </BritagridChrome>
  );
}
