import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { UiIcon } from "@/components/shell/NavIcon";
import { StatusPill } from "@/components/ui/Status";
import {
  buttonOutline,
  buttonPrimary,
  shellCard,
  shellCardHover,
} from "@/components/ui/shell-styles";
import { Link } from "@/i18n/navigation";
import { formatAmount, formatPeriod, formatPlaces, formatTestDate } from "@/lib/learner-home";
import { cn } from "@/lib/utils";
import type { OfferSession, ProgramOffer } from "@/server/learner/types";

/** Photos par défaut tant que l'API ne fournit pas d'image (design/assets/). */
const FALLBACK_IMAGES: Record<string, string> = {
  "cali-classic-english": "/images/programmes/classic.jpg",
  powerenglish: "/images/programmes/powerenglish.jpg",
  "toefl-gre": "/images/programmes/toefl.jpg",
};

/** Session dont l'inscription est proposée : la première ouverte, sinon la prochaine. */
function enrollSession(offer: ProgramOffer): OfferSession | null {
  if (offer.next?.registrationOpen) return offer.next;
  if (offer.current?.registrationOpen) return offer.current;
  return offer.next ?? offer.current;
}

/**
 * Carte d'un programme ouvert à l'inscription (accueil « sans programme », page Onboarding) : photo, nom,
 * description, campus et villes, session en cours et prochaine session (ou dates de
 * test), frais, puis « Voir le programme » et « S'inscrire ».
 */
export async function ProgramOfferCard({ offer }: { offer: ProgramOffer }) {
  const t = await getTranslations("home");
  const ts = await getTranslations("status");
  const locale = await getLocale();
  const test = offer.kind === "test";
  const image = offer.imageUrl ?? FALLBACK_IMAGES[offer.id] ?? "/images/programmes/classic.jpg";
  const places = formatPlaces(offer.places, t("onlineVia"));

  const sessionValue = (session: OfferSession) => {
    const date =
      test || !session.end
        ? formatTestDate(session.start, locale)
        : formatPeriod(session.start, session.end, locale);
    return session.full ? `${date} · ${ts("full")}` : date;
  };
  const sessions = [
    { label: test ? t("test.next") : t("session.current"), session: offer.current },
    { label: test ? t("test.following") : t("session.next"), session: offer.next },
  ].filter((row): row is { label: string; session: OfferSession } => row.session !== null);

  const target = enrollSession(offer);
  const enrollHref = `/apprenant/inscription?programme=${encodeURIComponent(offer.id)}${
    target ? `&session=${encodeURIComponent(target.id)}` : ""
  }`;

  return (
    <article className={cn(shellCard, shellCardHover, "group flex flex-col gap-3 p-4")}>
      <span className="relative block h-32.5 overflow-hidden rounded-shell-item lg:h-37.5">
        <Image
          src={image}
          alt={t("photoAlt", { program: offer.name })}
          fill
          sizes="(min-width: 1024px) 360px, 100vw"
          quality={70}
          className="object-cover transition-transform duration-500 ease-cali group-hover:scale-106"
        />
      </span>

      <div className="flex flex-col gap-1">
        <h3 className="font-heading text-lg font-bold text-navy">{offer.name}</h3>
        <p className="text-sm leading-normal text-shell-body">{offer.description}</p>
        <span className="mt-0.5 inline-flex items-start gap-1.5 text-xs text-shell-muted">
          <UiIcon name="pin" size={14} className="mt-px flex-none text-gold-text" />
          {test ? t("testCenter", { place: places }) : places}
        </span>
      </div>

      <dl className="flex flex-col">
        {sessions.map(({ label, session }) => (
          <div
            key={label}
            className="flex items-center justify-between gap-2 border-t border-shell-line py-2"
          >
            <div className="flex min-w-0 flex-col gap-px">
              <dt className="text-xs text-shell-muted">{label}</dt>
              <dd className="text-sm font-bold text-shell-ink">{sessionValue(session)}</dd>
            </div>
            <StatusPill tone={session.registrationOpen ? "open" : "closed"}>
              {session.registrationOpen ? ts("open") : ts("closed")}
            </StatusPill>
          </div>
        ))}
      </dl>

      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-shell-line pt-2.5">
        {offer.fees.map((fee) => (
          <span key={fee.label} className="inline-flex items-baseline gap-1.5">
            <span className="text-[13px] text-shell-muted">{t(`fee.${fee.label}`)}</span>
            <b className="text-[15px] text-navy">
              {t("fee.amount", { amount: formatAmount(fee.amount, locale) })}
            </b>
          </span>
        ))}
      </p>

      <div className="mt-auto grid grid-cols-2 gap-2">
        <Link href={offer.detailsUrl} className={buttonOutline}>
          {t("cta.details")}
        </Link>
        <Link href={enrollHref} className={buttonPrimary}>
          {t("cta.enroll")}
        </Link>
      </div>
    </article>
  );
}
