"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { primaryButton } from "@/components/auth/authStyles";
import { CodeForm } from "@/components/auth/CodeForm";
import { IdentityForm } from "@/components/auth/IdentityForm";
import { useAuthError } from "@/components/auth/useAuthError";
import { ChoiceCard, ChoiceGroup } from "@/components/forms/ChoiceGroup";
import { Field, inputClass } from "@/components/forms/Field";
import { Input } from "@/components/ui/input";
import { cities, communesOf } from "@/content/places";
import { Link } from "@/i18n/navigation";
import { completeSignup, requestCode, verifySignupCode, type AuthResult } from "@/lib/actions/auth";
import { roles, type Role } from "@/lib/roles";
import type { IdentityValues } from "@/lib/schemas/identity";
import {
  MAX_AGE,
  MIN_AGE,
  profileDefaults,
  profileSchema,
  type ProfileValues,
} from "@/lib/schemas/signup";
import { cn } from "@/lib/utils";

const TOTAL = 2;

const selectClass = cn(inputClass, "w-full appearance-none bg-white pr-9");

function NextFromQuery({ onNext }: { onNext: (next: string) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    onNext(params.get("next") ?? "");
  }, [params, onNext]);
  return null;
}

/**
 * Création de compte en 2 étapes : (1) profil et vérification du téléphone ou
 * de l'e-mail par code, (2) informations personnelles. Rien n'est gardé dans
 * le navigateur : la vérification est portée par un cookie signé côté serveur.
 */
export function SignupWizard() {
  const t = useTranslations("signup");
  const locale = useLocale();
  const [next, setNext] = useState("");
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<Role>("apprenant");
  const [identity, setIdentity] = useState<IdentityValues | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const goTo = (n: number) => {
    setStep(n);
    requestAnimationFrame(() => headingRef.current?.focus());
  };

  const loginHref = next ? { pathname: "/connexion", query: { next } } : "/connexion";

  return (
    <div className="mx-auto max-w-[620px] px-5 pt-10 pb-16 md:px-6">
      <Suspense fallback={null}>
        <NextFromQuery onNext={setNext} />
      </Suspense>

      <h1 className="mb-1.5 text-3xl font-bold text-navy md:text-[32px]">{t("title")}</h1>
      <p className="mb-6 text-muted">{t("intro")}</p>

      <ol aria-label={t("stepsLabel")} className="mb-7 grid grid-cols-2 gap-2">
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
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      <div className="rounded-2xl border border-stone-line bg-white p-5 md:p-7">
        <p className="sr-only" aria-live="polite">
          {t("stepStatus", { current: step, total: TOTAL })}
        </p>

        {step === 1 && (
          <StepShell title={t("step1.title")} intro={t("step1.intro")} headingRef={headingRef}>
            {identity && codeSent ? (
              <CodeForm
                identity={identity}
                submitLabel={t("step1.verify")}
                onVerify={(code) => verifySignupCode(locale, code, next)}
                onResend={() => requestCode("signup", identity, role)}
                onEdit={() => setCodeSent(false)}
                onVerified={() => goTo(2)}
              />
            ) : (
              <IdentityForm
                defaultValues={identity ?? undefined}
                before={<RolePicker value={role} onChange={setRole} />}
                onSubmit={(values) => requestCode("signup", values, role)}
                onSent={(values) => {
                  setIdentity(values);
                  setCodeSent(true);
                }}
              />
            )}
          </StepShell>
        )}

        {step === 2 && (
          <StepShell title={t("step2.title")} intro={t("step2.intro")} headingRef={headingRef}>
            <ProfileForm
              onSubmit={(values) => completeSignup(locale, values, next)}
              onExpired={() => {
                setCodeSent(false);
                goTo(1);
              }}
            />
          </StepShell>
        )}
      </div>

      <p className="mt-7 text-center text-small">
        {t("hasAccount")}{" "}
        <Link
          href={loginHref}
          className="font-semibold text-navy underline-offset-2 hover:text-bronze hover:underline"
        >
          {t("signIn")}
        </Link>
      </p>
    </div>
  );
}

function RolePicker({ value, onChange }: { value: Role; onChange: (role: Role) => void }) {
  const t = useTranslations("signup");
  return (
    <div>
      <p id="role-label" className="mb-2.5 text-sm font-semibold">
        {t("iAm")}
      </p>
      <ChoiceGroup
        value={value}
        onValueChange={(v) => onChange(v as Role)}
        aria-labelledby="role-label"
        orientation="horizontal"
        className="grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {roles.map((role) => (
          <ChoiceCard key={role} value={role} className="px-3 py-3 text-navy sm:text-center">
            <b className="block text-sm">{t(`roles.${role}.name`)}</b>
            <span className="text-xs text-muted">{t(`roles.${role}.note`)}</span>
          </ChoiceCard>
        ))}
      </ChoiceGroup>
    </div>
  );
}

function ProfileForm({
  onSubmit,
  onExpired,
}: {
  onSubmit: (values: ProfileValues) => Promise<AuthResult>;
  onExpired: () => void;
}) {
  const t = useTranslations("signup");
  const ta = useTranslations("auth");
  const locale = useLocale();
  const message = useAuthError();
  const [result, setResult] = useState<AuthResult | null>(null);
  const [pending, startTransition] = useTransition();

  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: profileDefaults,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const { control, register, formState, setValue } = form;
  const city = useWatch({ control, name: "city" });

  const err = (name: keyof ProfileValues) => {
    const key = formState.errors[name]?.message;
    return key ? ta(`errors.${key}` as "errors.required") : undefined;
  };
  const birthError = err("birthDay") ?? err("birthMonth") ?? err("birthYear");

  // Rendu seulement après l'étape 1 (côté navigateur) : l'année courante est sûre ici.
  const years = useMemo(() => {
    const current = new Date().getFullYear();
    return Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => String(current - MIN_AGE - i));
  }, []);
  const months = useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
    return Array.from({ length: 12 }, (_, i) => format.format(new Date(Date.UTC(2000, i, 1))));
  }, [locale]);

  const submit = form.handleSubmit((values) => {
    setResult(null);
    startTransition(async () => {
      const res = await onSubmit(values);
      if (res.error === "expired") onExpired();
      setResult(res);
    });
  });

  const text = (name: "firstName" | "lastName" | "postName", autoComplete: string) => (
    <Field
      id={name}
      label={t(`step2.${name}`)}
      hint={name === "postName" ? t("step2.optional") : undefined}
      error={err(name)}
    >
      <Input
        id={name}
        autoComplete={autoComplete}
        maxLength={50}
        aria-invalid={!!err(name)}
        aria-describedby={err(name) ? `${name}-error` : undefined}
        className={inputClass}
        {...register(name)}
      />
    </Field>
  );

  const error = message(result);

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {text("firstName", "given-name")}
        {text("lastName", "family-name")}
        {text("postName", "additional-name")}
      </div>

      <fieldset aria-describedby={birthError ? "birth-error" : undefined}>
        <legend className="mb-1.5 text-sm font-semibold">{t("step2.birthDate")}</legend>
        <div className="grid grid-cols-[1fr_2fr_1.3fr] gap-2">
          <Select
            label={t("step2.day")}
            invalid={!!birthError}
            autoComplete="bday-day"
            {...register("birthDay")}
          >
            <option value="">{t("step2.day")}</option>
            {Array.from({ length: 31 }, (_, i) => (
              <option key={i} value={String(i + 1)}>
                {i + 1}
              </option>
            ))}
          </Select>
          <Select
            label={t("step2.month")}
            invalid={!!birthError}
            autoComplete="bday-month"
            {...register("birthMonth")}
          >
            <option value="">{t("step2.month")}</option>
            {months.map((name, i) => (
              <option key={name} value={String(i + 1)}>
                {name}
              </option>
            ))}
          </Select>
          <Select
            label={t("step2.year")}
            invalid={!!birthError}
            autoComplete="bday-year"
            {...register("birthYear")}
          >
            <option value="">{t("step2.year")}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
        </div>
        {birthError && (
          <p id="birth-error" className="mt-1.5 text-sm font-medium text-danger">
            {birthError}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">{t("step2.residence")}</legend>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          <Field id="city" label={t("step2.city")} error={err("city")}>
            <Controller
              control={control}
              name="city"
              render={({ field }) => (
                <Select
                  id="city"
                  invalid={!!err("city")}
                  describedBy={err("city") ? "city-error" : undefined}
                  autoComplete="address-level2"
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    setValue("commune", "");
                  }}
                >
                  <option value="">{t("step2.choose")}</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              )}
            />
          </Field>
          <Field id="commune" label={t("step2.commune")} error={err("commune")}>
            <Select
              id="commune"
              disabled={!city}
              invalid={!!err("commune")}
              describedBy={err("commune") ? "commune-error" : undefined}
              autoComplete="address-level3"
              {...register("commune")}
            >
              <option value="">{city ? t("step2.choose") : t("step2.chooseCityFirst")}</option>
              {communesOf(city).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-3 text-sm text-danger-ink">
          {error}
        </p>
      )}

      <button type="submit" disabled={pending} className={primaryButton}>
        {t("step2.submit")}
      </button>
    </form>
  );
}

type SelectProps = React.ComponentProps<"select"> & {
  label?: string;
  invalid?: boolean;
  describedBy?: string | undefined;
};

function Select({ label, invalid, describedBy, className, children, ...props }: SelectProps) {
  return (
    <span className="relative block">
      <select
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={cn(selectClass, "disabled:bg-paper disabled:text-dim", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted"
      />
    </span>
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
    <section>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mb-1 font-sans text-[22px] font-bold outline-none"
      >
        {title}
      </h2>
      <p className="mb-6 text-muted">{intro}</p>
      {children}
    </section>
  );
}
