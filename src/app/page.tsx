import { getPublicData } from "@/lib/public-data";
import { PublicSite } from "@/components/PublicSite";
export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const { lang } = await searchParams;
  const data = await getPublicData();
  const demo =
    process.env.NODE_ENV !== "production" && process.env.DEMO_MODE === "true";
  return (
    <PublicSite language={lang === "en" ? "en" : "ar"} demo={demo} {...data} />
  );
}
