import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowLink } from "@/components/ArrowLink";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <main
      id="contenu"
      className="flex min-h-svh flex-col items-center justify-center gap-6 bg-navy px-6 text-center text-white"
    >
      <Image
        src="/images/brand/logo-cali-blanc.png"
        alt="CALI"
        width={552}
        height={66}
        sizes="240px"
        className="h-8 w-auto"
      />
      <h1 className="text-section font-extrabold">
        {t("title")}
        <span className="text-gold">.</span>
      </h1>
      <p className="max-w-md text-lg text-white/75">{t("text")}</p>
      <ArrowLink href="/" variant="light">
        {t("home")}
      </ArrowLink>
    </main>
  );
}
