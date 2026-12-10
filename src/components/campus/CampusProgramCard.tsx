import Image from "next/image";
import type { ReactNode } from "react";
import { ArrowLink } from "../ArrowLink";

interface CampusProgramCardProps {
  image: string;
  imageAlt: string;
  heading: ReactNode;
  badges: string[];
  tone: "sand" | "sky";
  text: string;
  slots: ReactNode;
  href: string;
  linkLabel: ReactNode;
}

/** Programme proposé dans un campus : photo, badges, texte, créneaux. */
export function CampusProgramCard({
  image,
  imageAlt,
  heading,
  badges,
  tone,
  text,
  slots,
  href,
  linkLabel,
}: CampusProgramCardProps) {
  return (
    <article className="group/lift flex flex-wrap gap-7 rounded-block border border-sand-line bg-white p-4 transition-[transform,box-shadow] duration-350 hover:-translate-y-1.5 hover:shadow-card-hover">
      <div className="relative min-h-60 flex-[1_1_320px] overflow-hidden rounded-[14px]">
        <Image
          src={image}
          alt={imageAlt}
          fill
          sizes="(max-width: 900px) 100vw, 400px"
          className="object-cover transition-transform duration-800 group-hover/lift:scale-106"
        />
      </div>
      <div className="flex flex-[2_1_480px] flex-col gap-3.5 px-2 py-3">
        <div className="flex flex-wrap items-center gap-2">
          {heading}
          {badges.map((b) => (
            <span
              key={b}
              className={
                tone === "sand"
                  ? "rounded-full bg-sand px-2.5 py-[5px] text-xs font-bold text-bronze-deep"
                  : "rounded-full bg-sky px-2.5 py-[5px] text-xs font-bold text-sky-ink"
              }
            >
              {b}
            </span>
          ))}
        </div>
        <p className="leading-[1.55] text-body">{text}</p>
        {slots}
        <ArrowLink href={href} className="mt-1 self-start">
          {linkLabel}
        </ArrowLink>
      </div>
    </article>
  );
}
