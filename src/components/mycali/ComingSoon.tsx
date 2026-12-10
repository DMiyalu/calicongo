import { getTranslations } from "next-intl/server";
import type { Role } from "@/lib/session";

export async function ComingSoon({ role }: { role: Role }) {
  const t = await getTranslations("mycali");
  return (
    <div className="max-w-xl">
      <h1 className="mb-3 text-3xl font-bold text-navy first-letter:uppercase">
        {t("soon.title", { role: t(`roles.${role}`) })}
      </h1>
      <p className="text-muted">{t("soon.text")}</p>
    </div>
  );
}
