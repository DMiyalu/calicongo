import { getTranslations } from "next-intl/server";
import { schoolsRowA, schoolsRowB, type PartnerSchool } from "@/content/schools";
import { cn } from "@/lib/utils";
import { ArrowLink } from "./ArrowLink";
import { SectionHeader } from "./SectionHeader";

function SchoolLogo({ school, accent }: { school: PartnerSchool; accent: "gold" | "glory" }) {
  return (
    <span className="inline-flex items-center gap-3.5 py-[18px] whitespace-nowrap text-ink/62 transition-colors duration-300 hover:text-glory">
      <svg
        width="30"
        height="34"
        viewBox="0 0 30 34"
        aria-hidden
        className={accent === "gold" ? "text-gold" : "text-glory"}
      >
        <path
          d="M15 1l13 5v10c0 8-5.6 14.2-13 17C7.6 30.2 2 24 2 16V6z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <text
          x="15"
          y="21"
          textAnchor="middle"
          fontSize="11"
          fontWeight="800"
          fill="currentColor"
          className="font-heading"
        >
          {school.initials}
        </text>
      </svg>
      <span className="flex flex-col leading-[1.1]">
        <b className="font-heading text-[21px] font-extrabold tracking-[0.02em] uppercase">
          {school.name}
        </b>
        <span className="text-xs tracking-[0.2em] text-ink/80 uppercase">{school.sub}</span>
      </span>
    </span>
  );
}

function MarqueeRow({
  schools,
  accent,
  reverse,
  label,
}: {
  schools: PartnerSchool[];
  accent: "gold" | "glory";
  reverse?: boolean;
  label: string;
}) {
  // La liste est dupliquée pour une boucle continue ; la copie est masquée aux lecteurs d'écran.
  return (
    <div className="marquee-mask overflow-hidden">
      <ul
        aria-label={label}
        className={cn(
          "marquee-track flex w-max animate-marquee gap-14",
          reverse && "[animation-direction:reverse]",
          "motion-reduce:w-auto motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-10 motion-reduce:px-5",
        )}
      >
        {[...schools, ...schools].map((school, i) => {
          const clone = i >= schools.length;
          return (
            <li
              key={`${school.name}-${i}`}
              aria-hidden={clone || undefined}
              className={cn(clone && "motion-reduce:hidden")}
            >
              <SchoolLogo school={school} accent={accent} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Les 18 écoles partenaires, sur deux bandes qui défilent en sens contraire. */
export async function SchoolsMarquee() {
  const t = await getTranslations("schools");
  return (
    <section id="ecoles" className="bg-ivory" aria-labelledby="schools-title">
      <div className="container-cali pt-20 pb-10 md:pt-[120px] md:pb-14">
        <SectionHeader id="schools-title" title={t("title")} className="mb-0 md:mb-0">
          <p className="mb-7">{t("intro")}</p>
          <ArrowLink href="/programmes/cali-partner-schools">{t("cta")}</ArrowLink>
        </SectionHeader>
      </div>
      <div className="flex flex-col gap-[30px] pt-6 pb-20 md:pb-[120px]">
        <MarqueeRow schools={schoolsRowA} accent="gold" label={t("listLabel")} />
        <MarqueeRow schools={schoolsRowB} accent="glory" reverse label={t("listLabel")} />
      </div>
    </section>
  );
}
