"use client";

import {
  BarChart3,
  CalendarDays,
  Clock,
  CreditCard,
  Info,
  MapPin,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { focusRing } from "@/components/shell/types";
import { OPERATOR_INFO, OPERATORS, type Operator } from "@/config/mobile-money";
import { cn } from "@/lib/utils";
import type {
  CampusOption,
  EnrollmentOffer,
  PaymentMethod,
  SlotOption,
} from "@/server/learner/enrollment-types";
import { AvailabilityPill } from "./Availability";
import { useEnrollLabels } from "./labels";
import { Option, OptionGroup, RadioDot } from "./OptionGroup";

/** Titre et sous-titre d'une étape. */
export function StepTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="font-heading text-xl font-bold text-navy">{title}</h2>
      <p className="text-sm text-shell-muted">{sub}</p>
    </div>
  );
}

/* --- 1. Session ------------------------------------------------------------------ */

export function SessionStep({
  offer,
  value,
  onChange,
}: {
  offer: EnrollmentOffer & { grantedLevel: NonNullable<EnrollmentOffer["grantedLevel"]> };
  value: string | null;
  onChange: (id: string) => void;
}) {
  const t = useTranslations("enroll");
  const l = useEnrollLabels();
  const { program, grantedLevel } = offer;
  return (
    <div className="flex flex-col gap-4.5">
      <StepTitle title={t("sessionTitle")} sub={t("sessionSub")} />
      <div className="flex flex-col gap-3 rounded-shell-card border border-shell-line px-4.5 py-4 lg:flex-row lg:items-center lg:gap-4.5">
        <div className="flex flex-1 flex-col gap-0.75">
          <span className="text-[13px] font-semibold text-gold-text">{program.name}</span>
          <b className="font-heading text-[22px] text-navy">{grantedLevel.label}</b>
          <span className="text-[13px] text-shell-muted">
            {t("levelNote", {
              levels: program.levels,
              first: program.firstLevel,
              lastNumber: program.lastLevel.replace(/\D+/g, ""),
              weeks: program.weeksPerLevel,
            })}
          </span>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-shell-item bg-nav-hover px-3 py-2 text-[13px] text-shell-ink lg:self-auto">
          <BarChart3 size={16} strokeWidth={1.8} aria-hidden="true" className="text-gold" />
          {t("levelGranted", { date: l.day(grantedLevel.grantedAt, "Africa/Kinshasa") })}
        </span>
      </div>
      <div className="flex flex-col gap-2.5">
        <b className="text-sm text-navy">{t("chooseSession")}</b>
        {offer.sessions.length === 0 ? (
          <p className="text-sm text-shell-muted">{t("noSession")}</p>
        ) : (
          <OptionGroup
            label={t("chooseSession")}
            value={value}
            onValueChange={onChange}
            className="flex flex-col gap-2.5"
          >
            {offer.sessions.map((s) => (
              <Option key={s.id} value={s.id} selected={value === s.id} className="px-4 py-3">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <b className="text-[15px] text-navy">{l.sessionName(s)}</b>
                  <span className="text-[13px] text-shell-muted">
                    {l.sessionDates(s)} · {t("weeks", { n: s.weeks })}
                  </span>
                </span>
                <AvailabilityPill remaining={99} label={t("open")} className="max-lg:hidden" />
              </Option>
            ))}
          </OptionGroup>
        )}
      </div>
    </div>
  );
}

/* --- 2. Ville et campus ---------------------------------------------------------- */

export function CampusStep({
  cities,
  campuses,
  city,
  campusId,
  onCity,
  onCampus,
}: {
  cities: string[];
  campuses: CampusOption[];
  city: string | null;
  campusId: string | null;
  onCity: (city: string) => void;
  onCampus: (id: string) => void;
}) {
  const t = useTranslations("enroll");
  const shown = campuses.filter((c) => c.city === city);
  return (
    <div className="flex flex-col gap-4.5">
      <StepTitle title={t("cityCampus")} sub={t("cityCampusSub")} />
      <RadioGroupPrimitive.Root
        aria-label={t("city")}
        value={city ?? ""}
        onValueChange={onCity}
        className="inline-flex gap-0.5 self-start rounded-shell-item bg-nav-hover p-0.75"
      >
        {cities.map((c) => (
          <RadioGroupPrimitive.Item
            key={c}
            value={c}
            className={cn(
              "h-8.5 rounded-shell-btn px-4 text-sm font-semibold transition-colors",
              city === c
                ? "bg-surface text-navy shadow-[0_1px_2px_rgba(13,19,45,0.12)]"
                : "text-shell-muted hover:text-navy",
              focusRing,
            )}
          >
            {c}
          </RadioGroupPrimitive.Item>
        ))}
      </RadioGroupPrimitive.Root>
      <OptionGroup
        label={t("cityCampus")}
        value={campusId}
        onValueChange={onCampus}
        className="grid gap-3 lg:grid-cols-2"
      >
        {shown.map((c) => {
          const full = c.remaining <= 0;
          const name = t("campusOf", { name: c.name });
          return (
            <Option
              key={c.id}
              value={c.id}
              selected={campusId === c.id}
              disabled={full}
              disabledLabel={t("fullReason", { name })}
              className="items-start px-4 py-3.5"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-start justify-between gap-2">
                  <b className="text-[15px] text-navy">{name}</b>
                  <AvailabilityPill
                    remaining={c.remaining}
                    label={t("seats", { n: c.remaining })}
                  />
                </span>
                <span className="flex gap-1.5 text-[13px] text-shell-muted">
                  <MapPin
                    size={14}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className="mt-0.5 flex-none text-gold"
                  />
                  {c.address}, {c.city}
                </span>
              </span>
            </Option>
          );
        })}
      </OptionGroup>
    </div>
  );
}

/* --- 3. Créneau ------------------------------------------------------------------ */

export function SlotStep({
  campusName,
  sessionMonth,
  slots,
  value,
  onChange,
}: {
  campusName: string;
  sessionMonth: string;
  slots: SlotOption[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const t = useTranslations("enroll");
  const l = useEnrollLabels();
  return (
    <div className="flex flex-col gap-4.5">
      <StepTitle
        title={t("slot")}
        sub={t("slotSub", { campus: campusName, month: sessionMonth })}
      />
      <OptionGroup
        label={t("slot")}
        value={value}
        onValueChange={onChange}
        className="flex flex-col gap-2.5"
      >
        {slots.map((s) => {
          const full = s.remaining <= 0;
          const label = `${l.period(s)} · ${l.days(s)} · ${l.hours(s)}`;
          return (
            <Option
              key={s.id}
              value={s.id}
              selected={value === s.id}
              disabled={full}
              disabledLabel={t("fullReason", { name: label })}
              className="px-4 py-3"
            >
              {/* Ordinateur : période, jours, heures en colonnes. */}
              <span className="hidden min-w-0 flex-1 items-center lg:flex">
                <b className="w-[29%] text-sm text-navy">{l.period(s)}</b>
                <span className="flex w-[30%] items-center gap-2 text-sm text-shell-ink">
                  <CalendarDays
                    size={15}
                    strokeWidth={1.8}
                    aria-hidden="true"
                    className="text-gold"
                  />
                  {l.days(s)}
                </span>
                <span className="flex flex-1 items-center gap-2 text-sm text-shell-ink">
                  <Clock size={15} strokeWidth={1.8} aria-hidden="true" className="text-gold" />
                  {l.hours(s)}
                </span>
              </span>
              {/* Mobile : heures en gras, puis « période · jours ». */}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5 lg:hidden">
                <b className="text-[15px] text-navy">{l.hours(s)}</b>
                <span className="text-[13px] text-shell-muted">
                  {l.period(s)} · {l.days(s)}
                </span>
              </span>
              <AvailabilityPill remaining={s.remaining} label={t("seats", { n: s.remaining })} />
            </Option>
          );
        })}
      </OptionGroup>
      <p className="flex gap-2 text-[13px] text-shell-muted">
        <Info size={16} strokeWidth={1.8} aria-hidden="true" className="flex-none" />
        {t("assignedLater")}
      </p>
    </div>
  );
}

/* --- 4. Paiement ----------------------------------------------------------------- */

export function MethodChoice({
  value,
  onChange,
}: {
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
}) {
  const t = useTranslations("pay");
  const methods = [
    { id: "mobile_money" as const, label: t("mobileMoney"), Icon: Smartphone },
    { id: "card" as const, label: t("card"), Icon: CreditCard },
  ];
  return (
    <OptionGroup
      label={t("method")}
      value={value}
      onValueChange={(v) => onChange(v as PaymentMethod)}
      className="flex flex-col gap-2.5 lg:flex-row"
    >
      {methods.map(({ id, label, Icon }) => (
        <Option key={id} value={id} selected={value === id} className="flex-1 px-4 py-3">
          <Icon size={18} strokeWidth={1.8} aria-hidden="true" className="text-navy" />
          <b className="text-[15px] text-navy">{label}</b>
        </Option>
      ))}
    </OptionGroup>
  );
}

export function OperatorChoice({
  value,
  onChange,
}: {
  value: Operator | null;
  onChange: (op: Operator) => void;
}) {
  const t = useTranslations("pay");
  return (
    <div className="flex flex-col gap-2">
      <b className="text-sm text-navy">{t("operator")}</b>
      <OptionGroup
        label={t("operator")}
        value={value}
        onValueChange={(v) => onChange(v as Operator)}
        className="grid grid-cols-2 gap-2.5 lg:grid-cols-4"
      >
        {OPERATORS.map((op) => {
          const info = OPERATOR_INFO[op];
          return (
            <Option
              key={op}
              value={op}
              selected={value === op}
              dot={false}
              className="relative flex-col items-start gap-2 p-3"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "inline-flex size-7.5 items-center justify-center rounded-shell-btn text-[13px] font-bold text-white",
                  info.tileClass,
                )}
              >
                {info.initial}
              </span>
              <span className="flex flex-col">
                <b className="text-[15px] text-navy">{info.name}</b>
                <span className="text-xs text-shell-muted">{info.network}</span>
              </span>
              <RadioDot checked={value === op} className="absolute top-3 right-3" />
            </Option>
          );
        })}
      </OptionGroup>
    </div>
  );
}

export function NumberField({
  operator,
  value,
  error,
  onChange,
}: {
  operator: Operator;
  value: string;
  error: boolean;
  onChange: (v: string) => void;
}) {
  const t = useTranslations("pay");
  const id = "numero-mobile-money";
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-navy">
        {t("number", { operator: OPERATOR_INFO[operator].name })}
      </label>
      <div className="flex max-w-105 gap-2">
        <span
          aria-label={t("countryCode")}
          className="inline-flex h-11 flex-none items-center gap-1.5 rounded-shell-btn border border-shell-line bg-nav-hover px-3 text-sm text-shell-ink"
        >
          <span aria-hidden="true">🇨🇩</span> +243
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error || undefined}
          aria-describedby={`${id}-aide`}
          placeholder="81 234 5678"
          className={cn(
            "h-11 min-w-0 flex-1 rounded-shell-btn border bg-surface px-3 text-[15px] text-navy placeholder:text-placeholder",
            error ? "border-error" : "border-button-line",
            focusRing,
          )}
        />
      </div>
      <p id={`${id}-aide`} className={cn("text-xs", error ? "text-error" : "text-shell-muted")}>
        {error ? t("numberInvalid") : t("numberHelp")}
      </p>
    </div>
  );
}

export function CardInfo() {
  const t = useTranslations("pay");
  return (
    <div className="flex items-start gap-3 rounded-shell-card border border-shell-line bg-row-hover px-4 py-3.5">
      <ShieldCheck
        size={20}
        strokeWidth={1.8}
        aria-hidden="true"
        className="flex-none text-glory"
      />
      <div className="flex flex-col gap-1">
        <b className="text-sm text-navy">{t("cardTitle")}</b>
        <p className="text-[13px] leading-normal text-shell-muted">{t("cardInfo")}</p>
      </div>
    </div>
  );
}
