"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, useTransition } from "react";
import { UnderlineLink } from "@/components/UnderlineLink";
import { Link } from "@/i18n/navigation";
import {
  completeSignup,
  requestCode,
  verifyLoginCode,
  verifySignupCode,
  type AuthResult,
} from "@/lib/actions/auth";
import type { Role } from "@/lib/roles";
import { displayIdentifier, identityDefaults, type IdentityValues } from "@/lib/schemas/identity";
import { cn } from "@/lib/utils";
import { introClass, titleClass } from "./authStyles";
import { IdentifierStep } from "./IdentifierStep";
import { InfoStep } from "./InfoStep";
import { OtpStep } from "./OtpStep";
import { ProfilePicker } from "./ProfilePicker";
import { StepIndicator } from "./StepIndicator";
import { useAuthError } from "./useAuthError";

export type AuthMode = "login" | "signup";
export type Step = "id" | "otp" | "info";

/** Délai par défaut avant de pouvoir renvoyer un code (le serveur peut en donner un autre). */
const DEFAULT_RESEND = 45;

/** Lit `?next=` (posé par le proxy) sans bloquer le rendu statique. */
function NextFromQuery({ onNext }: { onNext: (next: string) => void }) {
  const params = useSearchParams();
  useEffect(() => {
    onNext(params.get("next") ?? "");
  }, [params, onNext]);
  return null;
}

/**
 * Connexion et création de compte par code (SMS ou e-mail), sans mot de passe.
 *   login  : id → otp → redirection vers l'espace
 *   signup : id → otp → info → redirection
 * Les redirections sont faites par les actions serveur (`?next=` interne seulement).
 */
export function AuthFlow({ mode }: { mode: AuthMode }) {
  const t = useTranslations("authFlow");
  const locale = useLocale();
  const message = useAuthError();
  const [next, setNext] = useState("");
  const [step, setStep] = useState<Step>("id");
  const [identity, setIdentity] = useState<IdentityValues>(identityDefaults);
  const [profile, setProfile] = useState<Role | null>(null);
  const [remember, setRemember] = useState(true);
  const [resendIn, setResendIn] = useState(DEFAULT_RESEND);
  const [sendResult, setSendResult] = useState<AuthResult | null>(null);
  const [pending, startTransition] = useTransition();
  const stepRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const isSignup = mode === "signup";

  // Focus sur le premier champ à chaque changement d'étape (pas au premier affichage).
  useEffect(() => {
    if (!moved.current) return;
    const root = stepRef.current;
    const target =
      root?.querySelector<HTMLElement>("[data-autofocus]") ??
      root?.querySelector<HTMLElement>(
        "input:not([type=hidden]), select, button[role=radio], button[role=tab][aria-selected=true]",
      );
    target?.focus();
  }, [step]);

  const goTo = (s: Step) => {
    moved.current = true;
    setStep(s);
  };

  const send = () =>
    requestCode(mode, identity, isSignup ? (profile ?? undefined) : undefined, remember, locale);

  const submitIdentity = () => {
    setSendResult(null);
    startTransition(async () => {
      const res = await send();
      if (res.ok) {
        setResendIn(res.resendIn ?? DEFAULT_RESEND);
        goTo("otp");
      } else setSendResult(res);
    });
  };

  const destination = displayIdentifier(identity);
  const switchPath = isSignup ? "/connexion" : "/creer-un-compte";
  const switchHref = next ? { pathname: switchPath, query: { next } } : switchPath;

  return (
    <div>
      <Suspense fallback={null}>
        <NextFromQuery onNext={setNext} />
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
            {isSignup && <StepIndicator current={1} />}
            {isSignup && <ProfilePicker value={profile} onChange={setProfile} />}
            <IdentifierStep
              value={identity}
              onChange={(value) => {
                setIdentity(value);
                if (sendResult) setSendResult(null);
              }}
              blocked={isSignup && !profile}
              pending={pending}
              error={message(sendResult)}
              beforeSubmit={
                !isSignup && (
                  <label className="flex min-h-11 items-center gap-2.5 text-[15px] text-slate">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="size-5 accent-navy"
                    />
                    {t("remember")}
                  </label>
                )
              }
              afterSubmit={
                isSignup && (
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
                        <UnderlineLink href="/confidentialite" className="font-semibold text-glory">
                          {chunks}
                        </UnderlineLink>
                      ),
                    })}
                  </p>
                )
              }
              onSubmit={submitIdentity}
            />
          </div>
        )}

        {step === "otp" && (
          <OtpStep
            channel={identity.channel}
            destination={destination}
            submitLabel={isSignup ? t("otp.signup") : t("otp.login")}
            resendIn={resendIn}
            steps={isSignup ? <StepIndicator current={1} /> : undefined}
            onBack={() => goTo("id")}
            onVerify={(code) =>
              isSignup ? verifySignupCode(locale, code, next) : verifyLoginCode(locale, code, next)
            }
            onResend={send}
            onVerified={isSignup ? () => goTo("info") : undefined}
          />
        )}

        {step === "info" && (
          <InfoStep
            destination={destination}
            steps={<StepIndicator current={2} />}
            onSubmit={(values) => completeSignup(locale, values, next)}
            onExpired={() => goTo("id")}
          />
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
