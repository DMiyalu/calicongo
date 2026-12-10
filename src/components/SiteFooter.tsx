import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { campuses } from "@/content/campuses";
import { programHref } from "@/content/programs";
import { site } from "@/content/site";
import { SocialIcon } from "./icons";
import { UnderlineLink } from "./UnderlineLink";

/** Footer style harvard.edu : liens grisés, 4 colonnes centrées. */
export async function SiteFooter() {
  const t = await getTranslations("footer");
  const tc = await getTranslations("common");

  const columns = [
    {
      title: t("programs"),
      links: [
        { label: t("links.classic"), href: programHref("classic") },
        { label: t("links.power"), href: programHref("power") },
        { label: t("links.online"), href: programHref("online") },
        { label: t("links.toefl"), href: programHref("toefl") },
      ],
    },
    {
      title: t("campuses"),
      links: campuses.map((c) => ({ label: c.name, href: `/campus/${c.slug}` })),
    },
    {
      title: t("discover"),
      // [À CONFIRMER] : pages À propos, Actualités et Galerie à créer.
      links: [
        { label: t("links.about"), href: "#" },
        { label: t("links.news"), href: "#" },
        { label: t("links.partners"), href: "/#ecoles" },
        { label: t("links.gallery"), href: "#" },
      ],
    },
    {
      title: t("contact"),
      links: [
        ...site.phones.map((p) => ({ label: p.display, href: `tel:${p.tel}` })),
        { label: site.email, href: `mailto:${site.email}` },
        { label: t("links.mycali"), href: "/connexion" },
      ],
    },
  ];

  return (
    <footer className="bg-navy-deep text-footer-link">
      <div className="container-cali pt-20 pb-[52px] md:pt-[88px]">
        <div className="grid grid-cols-2 justify-center gap-x-8 gap-y-11 text-center text-base md:flex md:flex-wrap md:gap-x-[88px]">
          {columns.map((col) => (
            <nav
              key={col.title}
              aria-label={col.title}
              className="flex flex-col items-center gap-3.5"
            >
              <h2 className="mb-2 font-sans text-base font-semibold text-white/86">{col.title}</h2>
              {col.links.map((link) => (
                <UnderlineLink
                  key={link.label}
                  href={link.href}
                  className="text-footer-link hover:text-white/92"
                >
                  {link.label}
                </UnderlineLink>
              ))}
            </nav>
          ))}
        </div>

        <div className="mt-[72px] flex flex-wrap items-center justify-between gap-8 border-t border-white/8 pt-10">
          <p className="flex-[1_1_260px] text-center text-sm leading-[1.7] md:text-left">
            {t("copyright", { year: site.copyrightYear })}
            <br />
            {t("accel")}
          </p>
          <div className="flex flex-[1_1_260px] flex-col items-center gap-3.5">
            <Image
              src="/images/brand/logotype-cali.png"
              alt="CALI"
              width={266}
              height={92}
              sizes="120px"
              className="h-[38px] w-auto opacity-90"
            />
            <span className="text-xs tracking-[0.2em] text-white/70">{t("fullName")}</span>
            <Image
              src="/images/brand/sceau-cali.png"
              alt={tc("sealAlt")}
              width={166}
              height={172}
              sizes="60px"
              className="size-[60px] rounded-full bg-white/90 object-contain"
            />
          </div>
          <div className="flex flex-[1_1_260px] justify-center gap-[22px] md:justify-end">
            {site.socials.map((s) => (
              <a
                key={s.id}
                href={s.href}
                aria-label={s.label}
                className="inline-flex text-footer-link transition-[color,transform] duration-300 hover:-translate-y-0.5 hover:text-gold-light"
              >
                <SocialIcon
                  id={s.id}
                  size={s.id === "youtube" ? 26 : s.id === "instagram" ? 24 : 22}
                />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
