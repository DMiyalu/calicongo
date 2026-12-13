import { BarChart3 } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonOutline, buttonPrimary, shellCard } from "@/components/ui/shell-styles";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Sans level accordé : pas de parcours, le test de niveau d'abord. */
export async function NoLevelState({ program }: { program: string }) {
  const t = await getTranslations("enroll");
  return (
    <div
      className={cn(
        shellCard,
        "mx-auto flex max-w-140 flex-col items-center gap-3.5 px-6 py-10 text-center",
      )}
    >
      <span
        aria-hidden="true"
        className="inline-flex size-14 items-center justify-center rounded-full bg-gold-tint text-gold-text"
      >
        <BarChart3 size={26} strokeWidth={1.8} />
      </span>
      <span className="text-[13px] font-semibold text-gold-text">{program}</span>
      <h2 className="font-heading text-xl font-bold text-navy">{t("noLevelTitle")}</h2>
      <p className="max-w-105 text-sm leading-[1.55] text-shell-muted">{t("noLevel")}</p>
      <div className="mt-1 flex flex-col gap-2.5 lg:flex-row">
        <Link href="/apprenant/test-de-niveau" className={buttonPrimary}>
          {t("bookTest")}
        </Link>
        <Link href="/apprenant" className={buttonOutline}>
          {t("backHome")}
        </Link>
      </div>
    </div>
  );
}
