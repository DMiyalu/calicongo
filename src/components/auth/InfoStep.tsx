"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { communeGroups, OTHER_CITY } from "@/content/communes";
import type { AuthResult } from "@/lib/actions/auth";
import {
  birthYears,
  isValidBirthDate,
  NAME_MAX,
  profileDefaults,
  profileSchema,
  type ProfileValues,
} from "@/lib/schemas/signup";
import { cn } from "@/lib/utils";
import { AuthSelect, FieldError, FormError, PrimaryButton } from "./AuthPrimitives";
import { fieldClass, introClass, labelClass, titleClass } from "./authStyles";
import { useAuthError } from "./useAuthError";

type TextField = "firstName" | "lastName" | "postName";

/**
 * Étape 2 de la création de compte : prénom, nom, post-nom (facultatif),
 * date de naissance (3 listes) et commune. Le bouton reste désactivé tant
 * qu'un champ obligatoire manque ou que la date n'existe pas.
 */
export function InfoStep({
  destination,
  steps,
  onSubmit,
  onExpired,
}: {
  destination: string;
  steps: ReactNode;
  onSubmit: (values: ProfileValues) => Promise<AuthResult>;
  onExpired: () => void;
}) {
  const t = useTranslations("authFlow.info");
  const te = useTranslations("authFlow.errors");
  const locale = useLocale();
  const message = useAuthError();
  const [result, setResult] = useState<AuthResult | null>(null);
  const [pending, startTransition] = useTransition();

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: profileDefaults,
    mode: "onTouched",
  });
  const { control, register, formState } = form;
  const v = useWatch({ control });

  // Rendu seulement après la vérification du code (dans le navigateur) : l'année courante est sûre ici.
  const years = useMemo(() => birthYears(), []);
  const months = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
    return Array.from({ length: 12 }, (_, i) => format.format(new Date(Date.UTC(2000, i, 1))));
  }, [locale]);

  const dateComplete = !!(v.birthDay && v.birthMonth && v.birthYear);
  const dateImpossible =
    dateComplete &&
    !isValidBirthDate(Number(v.birthDay), Number(v.birthMonth), Number(v.birthYear));
  const complete = !!(v.firstName?.trim() && v.lastName?.trim() && dateComplete && v.commune);

  const err = (name: keyof ProfileValues) => {
    const key = formState.errors[name]?.message;
    return key ? te(key as "required") : undefined;
  };

  const submit = form.handleSubmit((values) => {
    setResult(null);
    startTransition(async () => {
      const res = await onSubmit(values);
      if (res.error === "expired") onExpired();
      setResult(res);
    });
  });

  const text = (name: TextField, autoComplete: string, first = false) => {
    const error = err(name);
    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={name} className={labelClass}>
          {t(name)}
          {name === "postName" && <span className="font-normal text-muted"> {t("optional")}</span>}
        </label>
        <input
          id={name}
          type="text"
          autoComplete={autoComplete}
          maxLength={NAME_MAX}
          placeholder={t(`${name}Placeholder`)}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : undefined}
          data-autofocus={first || undefined}
          className={cn(fieldClass, "font-medium")}
          {...register(name)}
        />
        {error && <FieldError id={`${name}-error`}>{error}</FieldError>}
      </div>
    );
  };

  const serverError = message(result);
  const dateError = dateImpossible ? te("birthDate") : undefined;

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <div>
        <h1
          tabIndex={-1}
          className={cn(titleClass, "mb-2 text-[34px] leading-[1.1] tracking-[-0.025em]")}
        >
          {t("title")}
        </h1>
        <p className={introClass}>
          {t.rich("intro", {
            dest: destination,
            b: (chunks) => <b className="text-navy">{chunks}</b>,
          })}
        </p>
      </div>

      {steps}

      {text("firstName", "given-name", true)}
      {text("lastName", "family-name")}
      {text("postName", "additional-name")}

      <fieldset aria-describedby={dateError ? "birth-error" : undefined}>
        <legend className={cn(labelClass, "mb-2")}>{t("birthDate")}</legend>
        <div className="grid grid-cols-[0.8fr_1.4fr_1fr] gap-2">
          <AuthSelect
            aria-label={t("day")}
            autoComplete="bday-day"
            aria-invalid={!!dateError}
            {...register("birthDay")}
          >
            <option value="">{t("day")}</option>
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i} value={String(i + 1)}>
                {i + 1}
              </option>
            ))}
          </AuthSelect>
          <AuthSelect
            aria-label={t("month")}
            autoComplete="bday-month"
            aria-invalid={!!dateError}
            {...register("birthMonth")}
          >
            <option value="">{t("month")}</option>
            {months.map((name, i) => (
              <option key={name} value={String(i + 1)}>
                {name}
              </option>
            ))}
          </AuthSelect>
          <AuthSelect
            aria-label={t("year")}
            autoComplete="bday-year"
            aria-invalid={!!dateError}
            {...register("birthYear")}
          >
            <option value="">{t("year")}</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </AuthSelect>
        </div>
        {dateError && (
          <div className="mt-2">
            <FieldError id="birth-error">{dateError}</FieldError>
          </div>
        )}
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="commune" className={labelClass}>
          {t("commune")}
        </label>
        <AuthSelect
          id="commune"
          autoComplete="address-level2"
          aria-invalid={!!err("commune")}
          {...register("commune")}
        >
          <option value="">{t("communePlaceholder")}</option>
          {communeGroups.map((group) => (
            <optgroup key={group.id} label={t(`groups.${group.id}`)}>
              {group.communes.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </optgroup>
          ))}
          <optgroup label={t("groups.elsewhere")}>
            <option value={OTHER_CITY}>{t("otherCity")}</option>
          </optgroup>
        </AuthSelect>
      </div>

      {serverError && <FormError>{serverError}</FormError>}

      <PrimaryButton type="submit" disabled={pending || !complete || dateImpossible}>
        {t("submit")}
      </PrimaryButton>
    </form>
  );
}
