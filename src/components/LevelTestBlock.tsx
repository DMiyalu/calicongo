import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowLink } from "./ArrowLink";

/** Test de niveau : photo et pastille « 10 $ », puis 3 étapes sur fond `glory`. */
export async function LevelTestBlock() {
  const t = await getTranslations("levelTest");
  const steps = t.raw("steps") as { title: string; text: string }[];
  return (
    <section id="test" className="bg-glory text-white" aria-labelledby="test-title">
      <div className="flex flex-wrap">
        <div className="group/zoom relative min-h-[380px] flex-[1_1_560px] overflow-hidden md:min-h-[640px]">
          <Image
            src="/images/photos/toefl.jpg"
            alt={t("imageAlt")}
            fill
            sizes="(max-width: 1120px) 100vw, 50vw"
            className="object-cover transition-transform duration-800 group-hover/zoom:scale-106"
          />
          <span className="absolute top-5 left-5 flex size-28 flex-col items-center justify-center rounded-full bg-gold text-white shadow-badge md:top-8 md:left-8 md:size-[132px]">
            <b className="font-heading text-4xl leading-none font-extrabold md:text-[46px]">
              {t("badgePrice")}
            </b>
            <span className="text-xs font-semibold md:text-caption">{t("badgeLabel")}</span>
          </span>
        </div>
        <div className="flex flex-[1_1_560px] flex-col justify-center px-5 py-16 md:px-[72px] md:py-24">
          <h2 id="test-title" className="mb-5 text-section-sm font-extrabold">
            {t("title")}
          </h2>
          <p className="mb-10 max-w-[560px] text-lg leading-[1.6] text-white/80 md:text-xl">
            {t("intro")}
          </p>
          <ol className="mb-11 flex flex-col">
            {steps.map((step, i) => (
              <li
                key={step.title}
                className="flex items-baseline gap-6 border-t border-white/18 py-[18px] last:border-b"
              >
                <b aria-hidden className="min-w-11 font-heading text-3xl text-gold-light">
                  {String(i + 1).padStart(2, "0")}
                </b>
                <span className="text-lg leading-normal">
                  <b>{step.title}</b>
                  <br />
                  <span className="text-white/72">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>
          <ArrowLink href="/inscription/cours?programme=levelTest" variant="light">
            {t("cta")}
          </ArrowLink>
        </div>
      </div>
    </section>
  );
}
