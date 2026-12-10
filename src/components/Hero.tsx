import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowLink } from "./ArrowLink";

/**
 * Hero inspiré de stanford.edu/academics : photo plein écran, titre géant qui
 * chevauche la limite entre la photo et le bandeau bleu nuit.
 */
export async function Hero() {
  const t = await getTranslations("hero");
  return (
    <>
      <section className="relative h-[min(800px,100svh)] min-h-[540px] overflow-hidden bg-black">
        <Image
          src="/images/photos/students.jpg"
          alt={t("imageAlt")}
          fill
          preload
          loading="eager"
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-[center_35%]"
        />
        <span aria-hidden className="absolute inset-0 veil-hero" />
        <div className="absolute inset-x-0 bottom-0">
          <div className="container-cali">
            <p className="mb-1.5 animate-rise text-caption font-semibold tracking-eyebrow text-gold-light uppercase md:text-small">
              {t("eyebrow")}
            </p>
            <h1 className="-mb-[0.14em] animate-rise-late text-display font-extrabold text-white">
              {t("title")}
              <span className="text-gold">.</span>
            </h1>
          </div>
        </div>
      </section>

      <section className="bg-navy text-white">
        <div className="container-cali flex flex-wrap items-end justify-between gap-x-20 gap-y-10 pt-16 pb-16 md:pt-20 md:pb-[72px]">
          <p className="flex-[1_1_560px] text-lead text-white/88">{t("intro")}</p>
          <div className="flex flex-col gap-[18px]">
            <ArrowLink href="#programmes" variant="light">
              {t("ctaPrograms")}
            </ArrowLink>
            <ArrowLink href="#test" variant="light">
              {t("ctaTest")}
            </ArrowLink>
          </div>
        </div>
      </section>
    </>
  );
}
