"use client";

import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import { Field, inputClass } from "@/components/forms/Field";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cleanNationalNumber, countries, findCountry } from "@/content/countries";
import { channels, type Channel, type IdentityValues } from "@/lib/schemas/identity";

/** Exemple lisible d'un numéro : « 81 234 5678 » pour la RDC. */
export function formatExample(iso: string) {
  const example = findCountry(iso)?.example ?? "";
  return example.replace(/^(\d{2})(\d{3})(\d+)$/, "$1 $2 $3");
}

/**
 * Choix SMS / e-mail puis le champ correspondant. Téléphone : indicatif pays
 * + suite du numéro, chiffres uniquement (frappe, collage et saisie
 * automatique filtrés). E-mail : champ e-mail standard.
 */
export function IdentifierField({ form }: { form: UseFormReturn<IdentityValues> }) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const { control, register, setValue, clearErrors, formState } = form;
  const channel = useWatch({ control, name: "channel" });
  const country = useWatch({ control, name: "country" });
  const current = findCountry(country) ?? countries[0];

  const regionNames = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const sortedCountries = useMemo(
    () =>
      [...countries].sort((a, b) =>
        a.iso === "CD"
          ? -1
          : b.iso === "CD"
            ? 1
            : (regionNames.of(a.iso) ?? a.iso).localeCompare(
                regionNames.of(b.iso) ?? b.iso,
                locale,
              ),
      ),
    [regionNames, locale],
  );

  const nationalError = formState.errors.national?.message
    ? t("errors.phone", { example: formatExample(current.iso) })
    : undefined;
  const emailError = formState.errors.email?.message ? t("errors.email") : undefined;

  const switchChannel = (next: Channel) => {
    setValue("channel", next);
    setValue("national", "");
    setValue("email", "");
    clearErrors();
  };

  return (
    <Tabs value={channel} onValueChange={(v) => switchChannel(v as Channel)} className="gap-5">
      <TabsList
        aria-label={t("channelLabel")}
        className="grid h-auto w-full grid-cols-2 rounded-field bg-segment p-1 group-data-horizontal/tabs:h-auto"
      >
        {channels.map((c) => (
          <TabsTrigger
            key={c}
            value={c}
            className="h-auto rounded-lg p-[11px] text-base font-semibold text-navy data-active:bg-white data-active:text-navy"
          >
            {t(c)}
          </TabsTrigger>
        ))}
      </TabsList>

      <TabsContent value={channel} className="[font-size:inherit]">
        {channel === "sms" ? (
          <Field id="national" label={t("phoneLabel")} error={nationalError}>
            <span className="flex overflow-hidden rounded-lg border-[1.5px] border-stone bg-white focus-within:border-glory focus-within:ring-3 focus-within:ring-glory/20 has-aria-invalid:border-danger">
              <span className="relative flex shrink-0 items-center gap-1 border-r border-stone-line bg-paper px-3 font-medium">
                <span aria-hidden>+{current.dial}</span>
                <ChevronDown aria-hidden className="size-4 text-muted" />
                <Controller
                  control={control}
                  name="country"
                  render={({ field }) => (
                    <select
                      aria-label={t("countryLabel")}
                      autoComplete="tel-country-code"
                      value={field.value}
                      onChange={(e) => {
                        field.onChange(e.target.value);
                        setValue(
                          "national",
                          cleanNationalNumber(e.target.value, form.getValues("national")),
                        );
                      }}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    >
                      {sortedCountries.map((c) => (
                        <option key={c.iso} value={c.iso}>
                          {regionNames.of(c.iso)} (+{c.dial})
                        </option>
                      ))}
                    </select>
                  )}
                />
              </span>
              <Controller
                control={control}
                name="national"
                render={({ field }) => (
                  <input
                    id="national"
                    ref={field.ref}
                    name={field.name}
                    value={field.value}
                    onBlur={field.onBlur}
                    onChange={(e) => field.onChange(cleanNationalNumber(country, e.target.value))}
                    onBeforeInput={(e) => {
                      // Refuse dès la frappe tout caractère qui n'est pas un chiffre.
                      const data = (e.nativeEvent as InputEvent).data;
                      if (data && /\D/.test(data)) e.preventDefault();
                    }}
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="tel-national"
                    maxLength={16}
                    placeholder={formatExample(current.iso)}
                    aria-invalid={!!nationalError}
                    aria-describedby={nationalError ? "national-error" : undefined}
                    className="min-w-0 flex-1 px-3.5 py-[13px] text-base outline-none placeholder:text-dim"
                  />
                )}
              />
            </span>
          </Field>
        ) : (
          <Field id="email" label={t("emailLabel")} error={emailError}>
            <Input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={254}
              placeholder={t("emailPlaceholder")}
              aria-invalid={!!emailError}
              aria-describedby={emailError ? "email-error" : undefined}
              className={inputClass}
              {...register("email")}
            />
          </Field>
        )}
        <p className="mt-2 text-sm text-muted">{t(channel === "sms" ? "smsHelp" : "emailHelp")}</p>
      </TabsContent>
    </Tabs>
  );
}
