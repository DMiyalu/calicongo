"use client";

import { Building2, GraduationCap, Monitor, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { RadioGroup } from "radix-ui";
import { roles, signupRoles, type Role } from "@/lib/roles";

const icons: Record<Role, LucideIcon> = {
  apprenant: GraduationCap,
  formateur: Monitor,
  entreprise: Building2,
};

/**
 * « Je suis » : 3 cartes radio (Radix RadioGroup : flèches du clavier,
 * `aria-checked`). Aucun profil n'est choisi au départ. Les profils qui ne peuvent pas
 * encore créer leur compte (src/lib/roles.ts, `signupRoles`) restent visibles, désactivés.
 */
export function ProfilePicker({
  value,
  onChange,
}: {
  value: Role | null;
  onChange: (role: Role) => void;
}) {
  const t = useTranslations("authFlow.profiles");
  return (
    <fieldset className="flex flex-col">
      <legend id="profile-legend" className="mb-2.5 text-sm font-semibold text-navy">
        {t("legend")}
      </legend>
      <RadioGroup.Root
        value={value ?? ""}
        onValueChange={(v) => onChange(v as Role)}
        aria-labelledby="profile-legend"
        className="flex flex-col gap-2.5"
      >
        {roles.map((role) => {
          const Icon = icons[role];
          const available = signupRoles.includes(role);
          return (
            <RadioGroup.Item
              key={role}
              value={role}
              disabled={!available}
              className="group/pf flex min-h-11 items-center gap-3.5 rounded-[14px] border-[1.5px] border-field bg-white px-4 py-3.5 text-left text-navy transition-[border-color,background-color] duration-250 hover:border-glory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glory data-[state=checked]:border-navy data-[state=checked]:bg-mist data-disabled:cursor-not-allowed data-disabled:opacity-55 data-disabled:hover:border-field"
            >
              <span className="inline-flex size-11 flex-none items-center justify-center rounded-full bg-mist text-slate transition-colors group-data-[state=checked]/pf:bg-navy group-data-[state=checked]/pf:text-gold-light">
                <Icon aria-hidden className="size-[22px]" strokeWidth={1.9} />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-[15px]">{t(`${role}.name`)}</b>
                <span className="text-[13px] text-muted">
                  {available ? t(`${role}.note`) : t("soon")}
                </span>
              </span>
              <span
                aria-hidden
                className="size-5 flex-none rounded-full border-[1.5px] border-radio group-data-[state=checked]/pf:border-[6px] group-data-[state=checked]/pf:border-navy"
              />
            </RadioGroup.Item>
          );
        })}
      </RadioGroup.Root>
    </fieldset>
  );
}
