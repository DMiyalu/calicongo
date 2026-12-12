"use client";
/* eslint-disable jsx-a11y/anchor-is-valid -- liens href="#" en attente des écrans/API correspondants (à remplacer, puis retirer cette exception) */

import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useTransition } from "react";
import { Controller, useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { ChoiceCard, ChoiceGroup } from "@/components/forms/ChoiceGroup";
import { Field, inputClass } from "@/components/forms/Field";
import { OtpInput } from "@/components/forms/OtpInput";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { signIn, type SignInResult } from "@/lib/actions/auth";
import { loginDefaults, loginSchema, type LoginValues } from "@/lib/schemas/login";
import { roles } from "@/lib/session";

/** Récupère `?next=` (posé par le proxy) sans bloquer le rendu statique. */
function NextFromQuery({ form }: { form: UseFormReturn<LoginValues> }) {
  const params = useSearchParams();
  useEffect(() => {
    const next = params.get("next");
    if (next) form.setValue("next", next);
    const role = roles.find((r) => next?.includes(`/${r}`));
    if (role) form.setValue("role", role);
  }, [params, form]);
  return null;
}

const primaryButton =
  "rounded-lg bg-navy p-[15px] text-center text-base font-semibold text-white transition-colors hover:bg-glory disabled:opacity-70";

export function LoginForm() {
  const t = useTranslations("login");
  const locale = useLocale();
  const [codeSent, setCodeSent] = useState(false);
  const [serverError, setServerError] = useState<SignInResult["error"] | null>(null);
  const [pending, startTransition] = useTransition();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: loginDefaults,
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const { control, register, handleSubmit, formState, setValue } = form;
  const method = useWatch({ control, name: "method" });
  const code = useWatch({ control, name: "code" });

  const err = (name: keyof LoginValues) => {
    const message = formState.errors[name]?.message;
    return message ? t(`errors.${message}` as "errors.identifier") : undefined;
  };

  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    // Code par SMS : première étape = envoi du code (FACTICE), puis saisie.
    if (values.method === "otp" && !codeSent) {
      setCodeSent(true);
      return;
    }
    startTransition(async () => {
      const result = await signIn(locale, values);
      if (result?.error) setServerError(result.error);
    });
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col">
      <Suspense fallback={null}>
        <NextFromQuery form={form} />
      </Suspense>

      <p id="role-label" className="mb-2.5 text-sm font-semibold">
        {t("iAm")}
      </p>
      <Controller
        control={control}
        name="role"
        render={({ field }) => (
          <ChoiceGroup
            value={field.value}
            onValueChange={field.onChange}
            aria-labelledby="role-label"
            orientation="horizontal"
            className="mb-6 grid-cols-3 gap-2"
          >
            {roles.map((role) => (
              <ChoiceCard key={role} value={role} className="px-2 py-3 text-center text-navy">
                <b className="block text-sm">{t(`roles.${role}.name`)}</b>
                <span className="text-xs text-muted">{t(`roles.${role}.note`)}</span>
              </ChoiceCard>
            ))}
          </ChoiceGroup>
        )}
      />

      <Tabs
        value={method}
        onValueChange={(v) => {
          setValue("method", v as LoginValues["method"]);
          setServerError(null);
        }}
        className="gap-6"
      >
        <TabsList
          aria-label={t("methodLabel")}
          className="grid h-auto w-full grid-cols-2 rounded-field bg-segment p-1 group-data-horizontal/tabs:h-auto"
        >
          {(["otp", "password"] as const).map((m) => (
            <TabsTrigger
              key={m}
              value={m}
              className="h-auto rounded-lg p-[11px] text-base font-semibold text-navy data-active:bg-white data-active:text-navy"
            >
              {t(m)}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Un seul panneau, celui de la méthode active : les champs sont communs aux deux. */}
        <TabsContent value={method} className="flex flex-col gap-[18px] [font-size:inherit]">
          <Field id="identifier" label={t("identifier")} error={err("identifier")}>
            <Input
              id="identifier"
              autoComplete="username"
              inputMode="email"
              placeholder={t("identifierPlaceholder")}
              aria-invalid={!!err("identifier")}
              aria-describedby={err("identifier") ? "identifier-error" : undefined}
              className={inputClass}
              {...register("identifier", { onChange: () => setCodeSent(false) })}
            />
          </Field>

          {method === "password" && (
            <Field
              id="password"
              label={t("passwordLabel")}
              error={err("password")}
              labelAside={
                <a href="#" className="text-sm font-semibold text-navy hover:text-bronze">
                  {t("forgot")}
                </a>
              }
            >
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                aria-invalid={!!err("password")}
                aria-describedby={err("password") ? "password-error" : undefined}
                className={inputClass}
                {...register("password")}
              />
            </Field>
          )}

          {method === "otp" && !codeSent && (
            <p className="-mt-1.5 text-sm text-muted">{t("otpHelp")}</p>
          )}

          {method === "otp" && codeSent && (
            <div>
              <label htmlFor="login-code" className="mb-2 block text-sm font-semibold">
                {t("codeLabel")}
              </label>
              <Controller
                control={control}
                name="code"
                render={({ field }) => (
                  <OtpInput
                    idPrefix="login-code"
                    value={field.value}
                    onChange={field.onChange}
                    invalid={serverError === "code"}
                    describedBy={serverError === "code" ? "login-code-error" : undefined}
                    digitLabel={(index) => `${t("codeLabel")} ${index}`}
                  />
                )}
              />
              {serverError === "code" && (
                <p id="login-code-error" className="mt-2 text-sm font-medium text-danger">
                  {t("errors.code")}
                </p>
              )}
            </div>
          )}

          <Controller
            control={control}
            name="remember"
            render={({ field }) => (
              <label className="flex items-center gap-2.5 text-small">
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(v === true)}
                  className="size-5 border-stone data-checked:border-navy data-checked:bg-navy"
                />
                {t("remember")}
              </label>
            )}
          />

          <button
            type="submit"
            disabled={pending || (codeSent && code.length < 6)}
            className={primaryButton}
          >
            {method === "otp" && !codeSent ? t("sendCode") : t("submit")}
          </button>
        </TabsContent>
      </Tabs>

      <div className="my-6 flex items-center gap-3 text-caption text-muted">
        <span className="h-px flex-1 bg-stone-line" />
        {t("or")}
        <span className="h-px flex-1 bg-stone-line" />
      </div>
      <button
        type="button"
        aria-disabled
        title={t("googleSoon")}
        className="w-full cursor-not-allowed rounded-lg border-[1.5px] border-stone bg-white p-3.5 font-semibold text-ink-soft"
      >
        {t("google")}{" "}
        <span className="text-caption font-normal text-muted">· {t("googleSoon")}</span>
      </button>

      {serverError === "notRegistered" && (
        <div
          role="alert"
          className="mt-6 rounded-lg bg-danger-soft px-3.5 py-3 text-sm leading-normal text-danger-ink"
        >
          {t.rich("notRegistered", {
            link: (chunks) => (
              <Link href="/inscription" className="font-semibold underline">
                {chunks}
              </Link>
            ),
          })}
        </div>
      )}
      {serverError === "invalid" && (
        <div
          role="alert"
          className="mt-6 rounded-lg bg-danger-soft px-3.5 py-3 text-sm text-danger-ink"
        >
          {t("errors.identifier")}
        </div>
      )}
    </form>
  );
}
