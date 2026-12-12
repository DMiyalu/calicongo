"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { UnderlineLink } from "@/components/UnderlineLink";
import { Link } from "@/i18n/navigation";
import {
  completeSignup,
  recoverIdentifier,
  requestLoginCode,
  requestSignupCode,
  verifyLoginCode,
  verifySignupCode,
  type AuthResult,
} from "@/lib/actions/auth";
import type { Role } from "@/lib/roles";
import {
  displayIdentifier,
  identityDefaults,
  normalizeCaliId,
  type IdentityValues,
} from "@/lib/schemas/identity";
import { cn } from "@/lib/utils";
import { ExistingAccount, SignupDone } from "./AccountIdentifier";
import { BackArrow, PrimaryButton } from "./AuthPrimitives";
import { introClass, titleClass } from "./authStyles";
import { CaliIdStep } from "./CaliIdStep";
import { IdentifierStep } from "./IdentifierStep";
import { InfoStep } from "./InfoStep";
import { OtpStep } from "./OtpStep";
import { ProfilePicker } from "./ProfilePicker";
import { StepIndicator } from "./StepIndicator";
import { useAuthError } from "./useAuthError";

export type AuthMode = "login" | "signup";
export type Step = "id" | "otp" | "info" | "existing" | "done" | "recover" | "recovered";

/** Délai avant de pouvoir renvoyer un code : l'API accepte 1 code par minute. */
const DEFAULT_RESEND = 60;

/** Lit `?next=` (posé par le proxy) et `?identifiant=` sans bloquer le rendu statique. */
function QueryParams({ onParams }: { onParams: (next: string, identifier: string) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    onParams(params.get("next") ?? "", params.get("identifiant") ?? "");
  }, [params, onParams]);
  return null;
}

/**
 * Connexion et création de compte par code (SMS ou e-mail), sans mot de passe.
 *   login  : identifiant CALI → code → redirection vers l'espace
 *            (identifiant oublié : contact → identifiant renvoyé à ce contact)
 *   signup : profil + contact → code → informations → identifiant CALI → espace
 *            (contact déjà inscrit : identifiant proposé, sans session)
 * Les redirections sont faites par les actions serveur (`?next=` interne seulement).
 */
export function AuthFlow({ mode }: { mode: AuthMode }) {
  const t = useTranslations("authFlow");
  const locale = useLocale();
  const message = useAuthError();
  const [next, setNext] = useState("");
  const [step, setStep] = useState<Step>("id");
  const [identity, setIdentity] = useState<IdentityValues>(identityDefaults);
  const [caliId, setCaliId] = useState("");
  const [profile, setProfile] = useState<Role | null>(null);
  const [remember, setRemember] = useState(true);
  const [resendIn, setResendIn] = useState(DEFAULT_RESEND);
  const [sendResult, setSendResult] = useState<AuthResult | null>(null);
  const [account, setAccount] = useState<{ identifier: string; href: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const stepRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const prefilled = useRef(false);

  const isSignup = mode === "signup";

  const onParams = useCallback((nextParam: string, identifierParam: string) => {
    setNext(nextParam);
    // Identifiant prérempli une seule fois (lien « Se connecter avec cet identifiant »).
    if (!prefilled.current && identifierParam) {
      prefilled.current = true;
      setCaliId(identifierParam.slice(0, 20));
    }
  }, []);

  // Focus sur le premier champ à chaque changement d'étape (pas au premier affichage).
  useEffect(() => {
    if (!moved.current) return;
    const root = stepRef.current;
    const target =
      root?.querySelector<HTMLElement>("[data-autofocus]") ??
      root?.querySelector<HTMLElement>(
        "input:not([type=hidden]), select, button[role=radio], button[role=tab][aria-selected=true], h1",
      );
    target?.focus();
  }, [step]);

  const goTo = (s: Step) => {
    moved.current = true;
    setSendResult(null);
    setStep(s);
  };

  const send = () =>
    isSignup
      ? requestSignupCode(identity, profile ?? "apprenant")
      : requestLoginCode(caliId, remember);

  const submitFirstStep = () => {
    setSendResult(null);
    startTransition(async () => {
      const res = await send();
      if (res.ok) {
        setResendIn(res.resendIn ?? DEFAULT_RESEND);
        goTo("otp");
      } else setSendResult(res);
    });
  };

  const submitRecover = () => {
    setSendResult(null);
    startTransition(async () => {
      const res = await recoverIdentifier(identity);
      if (res.ok) goTo("recovered");
      else setSendResult(res);
    });
  };

  const clearError = () => {
    if (sendResult) setSendResult(null);
  };

  const destination = displayIdentifier(identity);
  const switchPath = isSignup ? "/connexion" : "/creer-un-compte";
  const switchHref = next ? { pathname: switchPath, query: { next } } : switchPath;

  const rememberBox = (
    <label className="flex min-h-11 items-center gap-2.5 text-[15px] text-slate">
      <input
        type="checkbox"
        checked={remember}
        onChange={(e) => setRemember(e.target.checked)}
        className="size-5 accent-navy"
      />
      {t("remember")}
    </label>
  );

  const backToLogin = (
    <button
      type="button"
      onClick={() => goTo("id")}
      className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-muted transition-colors hover:text-navy"
    >
      <BackArrow />
      {t("recover.back")}
    </button>
  );

  const stepTitle = cn(titleClass, "mb-2 text-[34px] leading-[1.1] tracking-[-0.025em]");

  return (
    <div>
      <Suspense fallback={null}>
        <QueryParams onParams={onParams} />
      </Suspense>

      <div ref={stepRef} key={step} className="animate-rise-step">
        {step === "id" && (
          <div className="flex flex-col gap-[22px]">
            <div>
              <h1
                tabIndex={-1}
                className={cn(
                  titleClass,
                  "text-[40px] leading-[1.05] tracking-[-0.03em]",
                  isSignup && "mb-2",
                )}
              >
                {isSignup ? t("signupTitle") : t("loginTitle")}
              </h1>
              {isSignup && <p className={introClass}>{t("signupIntro")}</p>}
            </div>
            {isSignup ? (
              <>
                <StepIndicator current={1} />
                <ProfilePicker value={profile} onChange={setProfile} />
                <IdentifierStep
                  value={identity}
                  onChange={(value) => {
                    setIdentity(value);
                    clearError();
                  }}
                  blocked={!profile}
                  pending={pending}
                  error={message(sendResult)}
                  afterSubmit={
                    <p className="-mt-1.5 text-[13px] leading-[1.55] text-muted">
                      {t.rich("terms", {
                        terms: (chunks) => (
                          <UnderlineLink
                            href="/conditions-utilisation"
                            className="font-semibold text-glory"
                          >
                            {chunks}
                          </UnderlineLink>
                        ),
                        privacy: (chunks) => (
                          <UnderlineLink
                            href="/confidentialite"
                            className="font-semibold text-glory"
                          >
                            {chunks}
                          </UnderlineLink>
                        ),
                      })}
                    </p>
                  }
                  onSubmit={submitFirstStep}
                />
              </>
            ) : (
              <CaliIdStep
                value={caliId}
                onChange={(value) => {
                  setCaliId(value);
                  clearError();
                }}
                pending={pending}
                error={message(sendResult)}
                beforeSubmit={rememberBox}
                onSubmit={submitFirstStep}
                onForgot={() => goTo("recover")}
              />
            )}
          </div>
        )}

        {step === "otp" && (
          <OtpStep
            channel={isSignup ? identity.channel : null}
            destination={isSignup ? destination : (normalizeCaliId(caliId) ?? caliId)}
            submitLabel={isSignup ? t("otp.signup") : t("otp.login")}
            resendIn={resendIn}
            steps={isSignup ? <StepIndicator current={1} /> : undefined}
            onBack={() => goTo("id")}
            onVerify={(code) =>
              isSignup ? verifySignupCode(code) : verifyLoginCode(locale, code, next)
            }
            onResend={send}
            onVerified={
              isSignup
                ? (res) => {
                    if (res.existing) {
                      setCaliId(res.existing);
                      goTo("existing");
                    } else goTo("info");
                  }
                : undefined
            }
          />
        )}

        {step === "info" && (
          <InfoStep
            destination={destination}
            steps={<StepIndicator current={2} />}
            onSubmit={async (values) => {
              const res = await completeSignup(locale, values, next);
              if (res.ok && res.identifier && res.href) {
                setAccount({ identifier: res.identifier, href: res.href });
                goTo("done");
              }
              return res;
            }}
            onExpired={() => goTo("id")}
          />
        )}

        {step === "existing" && (
          <ExistingAccount
            destination={destination}
            identifier={caliId}
            loginHref={{
              pathname: "/connexion",
              query: next ? { identifiant: caliId, next } : { identifiant: caliId },
            }}
          />
        )}

        {step === "done" && account && (
          <SignupDone identifier={account.identifier} href={account.href} />
        )}

        {step === "recover" && (
          <div className="flex flex-col gap-[22px]">
            {backToLogin}
            <div>
              <h1 tabIndex={-1} className={stepTitle}>
                {t("recover.title")}
              </h1>
              <p className={introClass}>{t("recover.intro")}</p>
            </div>
            <IdentifierStep
              value={identity}
              onChange={(value) => {
                setIdentity(value);
                clearError();
              }}
              pending={pending}
              error={message(sendResult)}
              channelLabel={t("recover.channel")}
              submitLabel={t("recover.submit")}
              onSubmit={submitRecover}
            />
          </div>
        )}

        {step === "recovered" && (
          <div className="flex flex-col gap-[22px]">
            <div>
              <h1 tabIndex={-1} className={stepTitle}>
                {t("recover.sentTitle")}
              </h1>
              <p role="status" className={introClass}>
                {t.rich("recover.sent", {
                  dest: destination,
                  b: (chunks) => <b className="whitespace-nowrap text-navy">{chunks}</b>,
                })}
              </p>
            </div>
            <PrimaryButton type="button" onClick={() => goTo("id")}>
              {t("recover.back")}
            </PrimaryButton>
          </div>
        )}
      </div>

      {step === "id" && (
        <p className="mt-8 border-t border-line pt-6 text-[15px] text-slate">
          {isSignup ? t("switch.toLogin") : t("switch.toSignup")}{" "}
          <Link
            href={switchHref}
            className="u-grow pb-[3px] font-bold text-glory [--u-d:0.5s] [--u-h:1.5px] hover:text-navy"
          >
            {isSignup ? t("switch.toLoginCta") : t("switch.toSignupCta")}
          </Link>
        </p>
      )}
    </div>
  );
}
