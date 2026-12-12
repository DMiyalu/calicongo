"use client";
/* eslint-disable jsx-a11y/anchor-is-valid -- liens href="#" en attente des écrans/API correspondants (à remplacer, puis retirer cette exception) */

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { ChoiceCard, ChoiceGroup, ChoicePill } from "@/components/forms/ChoiceGroup";
import { Field, inputClass, PhonePrefix } from "@/components/forms/Field";
import { OtpInput } from "@/components/forms/OtpInput";
import { CheckIcon } from "@/components/icons";
import { Input } from "@/components/ui/input";
import { campuses } from "@/content/campuses";
import {
  demoReference,
  paymentMethods,
  registrationPrograms,
  registrationSlots,
} from "@/content/registration";
import { Link } from "@/i18n/navigation";
import { formatHour } from "@/lib/dates";
import {
  registrationDefaults,
  registrationSchema,
  registrationSteps,
  type RegistrationValues,
} from "@/lib/schemas/registration";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "cali-inscription";
const TOTAL = registrationSteps.length;

type Form = UseFormReturn<RegistrationValues>;

/** Préremplit le programme et le campus depuis l'URL (?programme=…&campus=…). */
function PrefillFromQuery({ form }: { form: Form }) {
  const params = useSearchParams();
  useEffect(() => {
    const program = params.get("programme");
    const campus = params.get("campus");
    if (registrationPrograms.some((p) => p.id === program)) {
      form.setValue("program", program as RegistrationValues["program"]);
    }
    if (campuses.some((c) => c.slug === campus)) form.setValue("campus", campus as string);
  }, [params, form]);
  return null;
}

/**
 * Inscription en 4 étapes (programme, campus et vacation, coordonnées,
 * paiement). Les réponses sont gardées dans le navigateur à chaque étape.
 * Le paiement et l'envoi du SMS sont FACTICES pour l'instant.
 */
export function RegistrationWizard() {
  const t = useTranslations("registration");
  const locale = useLocale();
  const [step, setStep] = useState(1);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const form = useForm<RegistrationValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: registrationDefaults,
    // Validation à l'envoi de l'étape, puis correction en direct pendant la saisie :
    // pas de revalidation au blur, qui décalerait le bouton sous le doigt.
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const { control, register, formState, trigger, reset, getValues } = form;
  const values = useWatch({ control });

  // Reprise d'une inscription commencée (connexion coupée, onglet fermé…).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as {
        step: number;
        values: Partial<RegistrationValues>;
      } | null;
      if (!saved) return;
      reset({ ...registrationDefaults, ...saved.values, code: "" });
      // Synchronisation depuis un stockage externe au montage : usage légitime d'un effet.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStep(Math.min(Math.max(1, saved.step), TOTAL));
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [reset]);

  useEffect(() => {
    if (step > TOTAL) return;
    const rest = { ...values };
    delete rest.code; // le code SMS n'est jamais conservé
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ step, values: rest }));
  }, [values, step]);

  const goTo = (next: number) => {
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const onNext = async () => {
    const valid = await trigger(registrationSteps[step - 1], { shouldFocus: true });
    if (!valid) return;
    if (step === TOTAL) {
      // [À CONFIRMER] : appel au prestataire de paiement, création de l'inscription.
      localStorage.removeItem(STORAGE_KEY);
    }
    goTo(step + 1);
  };

  const err = (name: keyof RegistrationValues) => {
    const message = formState.errors[name]?.message;
    return message ? t(`errors.${message}` as "errors.required") : undefined;
  };

  const program =
    registrationPrograms.find((p) => p.id === values.program) ?? registrationPrograms[0];
  const campus = campuses.find((c) => c.slug === values.campus) ?? campuses[0];
  const slot = registrationSlots.find((s) => s.id === values.slot) ?? registrationSlots[0];
  const method = paymentMethods.find((m) => m.id === values.method) ?? paymentMethods[0];
  const isTest = program.id === "levelTest";
  const slotName = (hour: number) => t("step2.slotName", { hour });
  const slotTime = (hour: number) =>
    t("step2.slotTime", {
      start: formatHour(hour, 0, locale),
      end: formatHour(hour + 1, 50, locale),
    });
  const methodName = t(`step4.methods.${method.id}.name`);

  const nextLabel =
    step === TOTAL
      ? method.kind === "share"
        ? t("sendLink")
        : method.kind === "desk"
          ? t("reserve")
          : t("pay", { price: program.price })
      : t("continue");

  const done = step > TOTAL;

  return (
    <div className="mx-auto flex max-w-[1120px] flex-wrap items-start gap-8 px-5 pt-10 pb-16 md:px-6">
      <Suspense fallback={null}>
        <PrefillFromQuery form={form} />
      </Suspense>

      <div className="min-w-0 flex-[999_1_560px]">
        {!done && (
          <>
            <h1 className="mb-1.5 text-3xl font-bold text-navy md:text-[32px]">{t("title")}</h1>
            <p className="mb-6 text-muted">{t("saved")}</p>
            <ol aria-label={t("stepsLabel")} className="mb-7 grid grid-cols-4 gap-2">
              {(t.raw("steps") as string[]).map((label, i) => (
                <li
                  key={label}
                  aria-current={i + 1 === step ? "step" : undefined}
                  className="flex flex-col gap-2"
                >
                  <span
                    aria-hidden
                    className={cn("h-1.5 rounded-[3px]", i < step ? "bg-navy" : "bg-stone-line")}
                  />
                  <span
                    className={cn(
                      "text-caption",
                      i < step ? "text-navy" : "text-muted",
                      i + 1 === step ? "font-bold" : "font-medium",
                    )}
                  >
                    <span className="sm:hidden">{i + 1}</span>
                    <span className="hidden sm:inline">
                      {i + 1}. {label}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}

        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            void onNext();
          }}
          className="rounded-2xl border border-stone-line bg-white p-5 md:p-7"
        >
          <p className="sr-only" aria-live="polite">
            {!done && t("stepStatus", { current: step, total: TOTAL })}
          </p>

          {step === 1 && (
            <StepShell title={t("step1.title")} intro={t("step1.intro")} headingRef={headingRef}>
              <Controller
                control={control}
                name="program"
                render={({ field }) => (
                  <ChoiceGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    aria-label={t("step1.title")}
                  >
                    {registrationPrograms.map((p) => (
                      <ChoiceCard
                        key={p.id}
                        value={p.id}
                        className="flex items-center justify-between gap-4 px-[18px]"
                      >
                        <span>
                          <b className="block text-base">{t(`step1.programs.${p.id}.name`)}</b>
                          <span className="text-sm text-muted">
                            {t(`step1.programs.${p.id}.detail`)}
                          </span>
                        </span>
                        <b className="whitespace-nowrap">{p.price}</b>
                      </ChoiceCard>
                    ))}
                  </ChoiceGroup>
                )}
              />
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand px-[18px] py-4">
                <span>
                  <b>{t("step1.testResult")}</b>
                  <span className="block text-sm text-muted">{t("step1.testResultDetail")}</span>
                </span>
                <button
                  type="button"
                  onClick={() => form.setValue("program", "levelTest")}
                  className="text-sm font-semibold text-navy underline underline-offset-2 hover:text-bronze"
                >
                  {t("step1.noTest")}
                </button>
              </div>
            </StepShell>
          )}

          {step === 2 && (
            <StepShell title={t("step2.title")} intro={t("step2.session")} headingRef={headingRef}>
              <p id="campus-label" className="mb-2 text-sm font-semibold">
                {t("step2.campusLabel")}
              </p>
              <Controller
                control={control}
                name="campus"
                render={({ field }) => (
                  <ChoiceGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    aria-labelledby="campus-label"
                    orientation="horizontal"
                    className="mb-5 flex flex-wrap gap-2"
                  >
                    {campuses.map((c) => (
                      <ChoicePill key={c.slug} value={c.slug}>
                        {c.name}
                      </ChoicePill>
                    ))}
                  </ChoiceGroup>
                )}
              />
              {!isTest && (
                <>
                  <p id="slot-label" className="mb-2 text-sm font-semibold">
                    {t("step2.slotLabel")}
                  </p>
                  <Controller
                    control={control}
                    name="slot"
                    render={({ field }) => (
                      <ChoiceGroup
                        value={field.value}
                        onValueChange={field.onChange}
                        aria-labelledby="slot-label"
                        className="grid-cols-[repeat(auto-fit,minmax(220px,1fr))]"
                      >
                        {registrationSlots.map((s) => {
                          const full = s.left === 0;
                          return (
                            <ChoiceCard key={s.id} value={s.id} disabled={full}>
                              <b className="block">{slotName(s.hour)}</b>
                              <span className="mt-1 mb-2.5 block text-sm">{slotTime(s.hour)}</span>
                              <span
                                className={cn(
                                  "text-caption font-semibold",
                                  full ? "text-danger" : "text-success",
                                )}
                              >
                                {full ? t("step2.full") : t("step2.left", { count: s.left })}
                              </span>
                            </ChoiceCard>
                          );
                        })}
                      </ChoiceGroup>
                    )}
                  />
                  {err("slot") && (
                    <p className="mt-2 text-sm font-medium text-danger">{err("slot")}</p>
                  )}
                </>
              )}
            </StepShell>
          )}

          {step === 3 && (
            <StepShell title={t("step3.title")} intro={t("step3.intro")} headingRef={headingRef}>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
                <Field id="firstName" label={t("step3.firstName")} error={err("firstName")}>
                  <Input
                    id="firstName"
                    autoComplete="given-name"
                    aria-invalid={!!err("firstName")}
                    aria-describedby={err("firstName") ? "firstName-error" : undefined}
                    className={inputClass}
                    {...register("firstName")}
                  />
                </Field>
                <Field id="lastName" label={t("step3.lastName")} error={err("lastName")}>
                  <Input
                    id="lastName"
                    autoComplete="family-name"
                    aria-invalid={!!err("lastName")}
                    aria-describedby={err("lastName") ? "lastName-error" : undefined}
                    className={inputClass}
                    {...register("lastName")}
                  />
                </Field>
                <Field id="phone" label={t("step3.phone")} error={err("phone")}>
                  <PhonePrefix>
                    <input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder={t("step3.phonePlaceholder")}
                      aria-invalid={!!err("phone")}
                      aria-describedby={err("phone") ? "phone-error" : undefined}
                      className="min-w-0 flex-1 px-3.5 py-[13px] text-base outline-none placeholder:text-dim"
                      {...register("phone")}
                    />
                  </PhonePrefix>
                </Field>
                <Field
                  id="email"
                  label={t("step3.email")}
                  hint={t("step3.optional")}
                  error={err("email")}
                >
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder={t("step3.emailPlaceholder")}
                    aria-invalid={!!err("email")}
                    aria-describedby={err("email") ? "email-error" : undefined}
                    className={inputClass}
                    {...register("email")}
                  />
                </Field>
              </div>
              <div className="mt-6 rounded-xl border border-dashed border-stone p-[18px]">
                <label htmlFor="code" className="mb-3 block font-semibold">
                  {t("step3.codeSent", { phone: values.phone || "…" })}
                </label>
                <Controller
                  control={control}
                  name="code"
                  render={({ field }) => (
                    <OtpInput
                      idPrefix="code"
                      value={field.value}
                      onChange={field.onChange}
                      invalid={!!err("code")}
                      describedBy={err("code") ? "code-error" : undefined}
                      digitLabel={(index) => t("step3.codeDigit", { index })}
                    />
                  )}
                />
                {err("code") && (
                  <p id="code-error" className="mt-2 text-sm font-medium text-danger">
                    {err("code")}
                  </p>
                )}
                <p className="mt-3 text-sm text-muted">
                  {t("step3.codeHelp")}{" "}
                  <a href="#" className="font-semibold text-navy underline underline-offset-2">
                    {t("step3.resend")}
                  </a>{" "}
                  · {t("step3.resendIn")}
                </p>
              </div>
            </StepShell>
          )}

          {step === 4 && (
            <StepShell title={t("step4.title")} intro={t("step4.intro")} headingRef={headingRef}>
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <ChoiceGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    aria-label={t("step4.title")}
                    className="grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5"
                  >
                    {paymentMethods.map((m) => (
                      <ChoiceCard key={m.id} value={m.id} className="min-h-[72px] p-3.5">
                        <b className="block">{t(`step4.methods.${m.id}.name`)}</b>
                        <span className="text-caption text-muted">
                          {t(`step4.methods.${m.id}.note`)}
                        </span>
                      </ChoiceCard>
                    ))}
                  </ChoiceGroup>
                )}
              />
              {method.kind === "mobile" && (
                <Field
                  id="payerPhone"
                  label={t("step4.mobileNumber", { method: methodName })}
                  error={err("payerPhone")}
                  className="mt-5 max-w-[360px]"
                >
                  <PhonePrefix>
                    <input
                      id="payerPhone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder={t("step3.phonePlaceholder")}
                      aria-invalid={!!err("payerPhone")}
                      aria-describedby={err("payerPhone") ? "payerPhone-error" : "payerPhone-help"}
                      className="min-w-0 flex-1 px-3.5 py-[13px] text-base outline-none placeholder:text-dim"
                      {...register("payerPhone")}
                    />
                  </PhonePrefix>
                  <p id="payerPhone-help" className="mt-1 text-sm text-muted">
                    {t("step4.mobileHelp")}
                  </p>
                </Field>
              )}
              {method.kind !== "mobile" && (
                <p className="mt-5 rounded-field bg-paper px-4 py-3.5 text-sm">
                  {method.kind === "card" && t("step4.cardHelp")}
                  {method.kind === "share" && t("step4.shareHelp")}
                  {method.kind === "desk" &&
                    t.rich("step4.deskHelp", { reference: demoReference, b: (c) => <b>{c}</b> })}
                </p>
              )}
            </StepShell>
          )}

          {done && (
            <div className="px-2 py-6 text-center">
              <span className="inline-flex size-16 items-center justify-center rounded-full bg-success-soft text-success">
                <CheckIcon />
              </span>
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="mt-4 mb-2 text-3xl font-bold text-navy outline-none"
              >
                {t("done.title", { firstName: getValues("firstName") })}
              </h1>
              <p className="mx-auto mb-6 max-w-[460px] leading-[1.6] text-muted">
                {t.rich("done.text", { reference: demoReference, b: (c) => <b>{c}</b> })}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  href="/connexion"
                  className="rounded-lg bg-navy px-[22px] py-3.5 font-semibold text-white hover:bg-glory"
                >
                  {t("done.space")}
                </Link>
                <a
                  href="#"
                  className="rounded-lg border-[1.5px] border-navy px-[22px] py-3.5 font-semibold text-navy hover:bg-select"
                >
                  {t("done.receipt")}
                </a>
              </div>
            </div>
          )}

          {!done && (
            <div className="mt-7 flex flex-wrap justify-between gap-3">
              <button
                type="button"
                onClick={() => goTo(step - 1)}
                className={cn("px-2 py-3.5 font-semibold text-navy", step === 1 && "invisible")}
              >
                {t("back")}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-navy px-7 py-3.5 text-base font-semibold text-white transition-colors hover:bg-glory"
              >
                {nextLabel}
              </button>
            </div>
          )}
        </form>
      </div>

      <aside
        aria-labelledby="summary-title"
        className="flex-[1_1_300px] rounded-2xl border border-stone-line bg-white p-6 lg:sticky lg:top-6"
      >
        <h2 id="summary-title" className="mb-4 text-link font-bold">
          {t("summary.title")}
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
          <SummaryRow label={t("summary.program")} value={t(`step1.programs.${program.id}.name`)} />
          <SummaryRow label={t("summary.level")} value={t("summary.levelValue")} />
          <SummaryRow label={t("summary.campus")} value={campus?.name ?? ""} />
          {!isTest && (
            <SummaryRow
              label={t("summary.slot")}
              value={`${slotName(slot.hour)} · ${slotTime(slot.hour)}`}
            />
          )}
          <SummaryRow label={t("summary.session")} value={t("summary.sessionValue")} />
        </dl>
        <div className="mt-5 flex items-baseline justify-between border-t border-sand-line pt-4">
          <span className="font-semibold">{t("summary.total")}</span>
          <span className="text-right">
            <b className="font-heading text-[26px]">{program.price}</b>
            <span className="block text-caption text-muted">{t("summary.cdf")}</span>
          </span>
        </div>
        <p className="mt-4 text-caption leading-normal text-muted">{t("summary.note")}</p>
      </aside>
    </div>
  );
}

function StepShell({
  title,
  intro,
  headingRef,
  children,
}: {
  title: string;
  intro: string;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  children: ReactNode;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{title}</legend>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mb-1 font-sans text-[22px] font-bold outline-none"
      >
        {title}
      </h2>
      <p className="mb-5 text-muted">{intro}</p>
      {children}
    </fieldset>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </>
  );
}
