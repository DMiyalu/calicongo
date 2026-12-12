"use client";

import { Mail, Smartphone } from "lucide-react";
import { useTranslations } from "next-intl";
import { Tabs } from "radix-ui";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  cleanNationalNumber,
  findCountry,
  isValidNationalNumber,
  pastedNationalNumber,
} from "@/content/countries";
import { channels, isValidEmail, type Channel, type IdentityValues } from "@/lib/schemas/identity";
import { cn } from "@/lib/utils";
import { FieldError, FormError, PrimaryButton } from "./AuthPrimitives";
import { fieldClass, hintClass, labelClass } from "./authStyles";
import { CountryPicker } from "./CountryPicker";

const channelIcons = { sms: Smartphone, email: Mail } as const;

/** L'identifiant (numéro ou e-mail) est-il complet et valide ? */
export function isIdentityValid(v: IdentityValues): boolean {
  return v.channel === "sms" ? isValidNationalNumber(v.country, v.national) : isValidEmail(v.email);
}

interface IdentifierStepProps {
  value: IdentityValues;
  onChange: (value: IdentityValues) => void;
  /** Bloque l'envoi tant qu'il manque autre chose (ex. le profil à la création). */
  blocked?: boolean;
  pending: boolean;
  error: string | null;
  /** Contenu entre l'identifiant et le bouton (case « Rester connecté »). */
  beforeSubmit?: ReactNode;
  /** Contenu sous le bouton (mentions légales). */
  afterSubmit?: ReactNode;
  /** Libellés propres à l'écran (identifiant oublié) ; par défaut, ceux de l'envoi du code. */
  channelLabel?: string;
  submitLabel?: string;
  onSubmit: () => void;
}

/**
 * Choix du canal (SMS / e-mail) puis l'identifiant. Téléphone : chiffres
 * uniquement, filtrés à la frappe et au collage. Les erreurs s'affichent
 * après la perte du focus.
 */
export function IdentifierStep({
  value,
  onChange,
  blocked = false,
  pending,
  error,
  beforeSubmit,
  afterSubmit,
  channelLabel,
  submitLabel,
  onSubmit,
}: IdentifierStepProps) {
  const t = useTranslations("authFlow");
  const [touched, setTouched] = useState(false);
  const country = findCountry(value.country);
  const [min, max] = country?.length ?? [0, 15];
  const dial = `+${country?.dial ?? ""}`;

  const phoneError =
    touched && value.national.length > 0 && !isValidNationalNumber(value.country, value.national)
      ? t("phone.incomplete", {
          count: min === max ? `${min}` : t("phone.range", { min, max }),
          dial,
        })
      : null;
  const emailError =
    touched && value.email.length > 0 && !isValidEmail(value.email) ? t("email.invalid") : null;

  const canSend = isIdentityValid(value) && !blocked && !pending;

  const switchChannel = (channel: Channel) => {
    setTouched(false);
    onChange({ ...value, channel });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (canSend) onSubmit();
  };

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-[22px]">
      <Tabs.Root
        value={value.channel}
        onValueChange={(v) => switchChannel(v as Channel)}
        className="flex flex-col gap-[22px]"
      >
        <div className="flex flex-col gap-2.5">
          <span id="channel-label" className={labelClass}>
            {channelLabel ?? t("channel.label")}
          </span>
          <Tabs.List
            aria-labelledby="channel-label"
            className="flex gap-1 rounded-full bg-mist p-1"
          >
            {channels.map((c) => {
              const Icon = channelIcons[c];
              return (
                <Tabs.Trigger
                  key={c}
                  value={c}
                  className="flex h-[46px] flex-1 items-center justify-center gap-2 rounded-full text-[15px] font-semibold text-muted transition-[background-color,color] duration-250 hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glory data-[state=active]:bg-white data-[state=active]:text-navy data-[state=active]:shadow-segment"
                >
                  <Icon aria-hidden className="size-[17px]" strokeWidth={2} />
                  {t(`channel.${c}`)}
                </Tabs.Trigger>
              );
            })}
          </Tabs.List>
        </div>

        <Tabs.Content value="sms" className="flex flex-col gap-2 outline-none">
          <span id="phone-label" className={labelClass}>
            {t("phone.label")}
          </span>
          <div role="group" aria-labelledby="phone-label" className="flex gap-2">
            <CountryPicker
              value={value.country}
              onChange={(iso) => {
                setTouched(false);
                onChange({ ...value, country: iso, national: "" });
              }}
            />
            <input
              id="national"
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="tel-national"
              aria-label={t("phone.national")}
              aria-invalid={!!phoneError}
              aria-describedby="phone-hint"
              maxLength={max}
              placeholder={country?.example}
              value={value.national}
              onChange={(e) =>
                onChange({ ...value, national: cleanNationalNumber(value.country, e.target.value) })
              }
              onPaste={(e) => {
                e.preventDefault();
                const pasted = pastedNationalNumber(value.country, e.clipboardData.getData("text"));
                onChange({ ...value, national: pasted });
              }}
              onBlur={() => setTouched(true)}
              className={cn(fieldClass, "flex-1 font-medium tracking-[0.04em]")}
            />
          </div>
          {phoneError ? (
            <FieldError id="phone-hint">{phoneError}</FieldError>
          ) : (
            <p id="phone-hint" className={hintClass}>
              {t("phone.hint")}
            </p>
          )}
        </Tabs.Content>

        <Tabs.Content value="email" className="flex flex-col gap-2 outline-none">
          <label htmlFor="email" className={labelClass}>
            {t("email.label")}
          </label>
          <input
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            placeholder={t("email.placeholder")}
            aria-invalid={!!emailError}
            aria-describedby={emailError ? "email-error" : undefined}
            value={value.email}
            onChange={(e) => onChange({ ...value, email: e.target.value })}
            onBlur={() => setTouched(true)}
            className={cn(fieldClass, "font-medium")}
          />
          {emailError && <FieldError id="email-error">{emailError}</FieldError>}
        </Tabs.Content>
      </Tabs.Root>

      {beforeSubmit}
      {error && <FormError>{error}</FormError>}

      <PrimaryButton type="submit" disabled={!canSend}>
        {submitLabel ?? t("sendCode")}
      </PrimaryButton>
      {afterSubmit}
    </form>
  );
}
