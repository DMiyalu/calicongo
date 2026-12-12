"use client";
/* eslint-disable jsx-a11y/anchor-is-valid -- liens href="#" en attente des écrans/API correspondants (à remplacer, puis retirer cette exception) */

import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { fetchLearnerDashboard, queryKeys, type LearnerDashboard as Data } from "@/lib/mock-api";
import { cn } from "@/lib/utils";

const todoTone: Record<Data["todo"][number]["kind"], string> = {
  homework: "bg-sky text-navy",
  test: "bg-sand text-bronze-deep",
  payment: "bg-danger-soft text-danger-ink",
  practice: "bg-success-soft text-success",
};

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border border-stone-line bg-white p-6", className)}>
      {children}
    </div>
  );
}

const smallButton = "rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors";

/** Espace apprenant PROVISOIRE (maquette EspaceApprenant / EspaceMobile). */
export function LearnerDashboard() {
  const tm = useTranslations("mycali");
  const levels = tm.raw("levels") as string[];
  const { data, isPending, isError } = useQuery({
    queryKey: queryKeys.learnerDashboard,
    queryFn: fetchLearnerDashboard,
  });

  if (isPending)
    return (
      <p className="text-muted" role="status">
        {tm("learner.loading")}
      </p>
    );
  if (isError)
    return (
      <p role="alert" className="text-danger">
        {tm("learner.error")}
      </p>
    );

  const rate = Math.round((data.attendance.present / data.attendance.total) * 100);
  const levelsLeft = 6 - data.level; // diplôme CALI au niveau 6

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy md:text-[34px]">
            {tm("learner.hello", { name: data.firstName })}
          </h1>
          <p className="mt-1 text-muted">
            {tm("learner.program", {
              program: data.program,
              level: data.level,
              levelName: levels[data.level - 1] ?? "",
              slot: data.slot,
            })}
          </p>
        </div>
        <span
          aria-hidden
          className="flex size-11 items-center justify-center rounded-full bg-gold-light font-heading font-bold text-navy"
        >
          {data.initials}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand px-5 py-4">
        <span>{tm.rich("learner.reenrol", { b: (c) => <b>{c}</b> })}</span>
        <Link
          href="/inscription/cours"
          className={cn(smallButton, "bg-navy text-white hover:bg-glory")}
        >
          {tm("learner.reenrolCta")}
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-navy bg-navy text-white">
          <span className="text-caption font-semibold tracking-eyebrow text-gold-light uppercase">
            {tm("learner.nextClass")}
          </span>
          <b className="mt-2 block font-heading text-2xl">{data.nextClass.time}</b>
          <span className="mt-1 block text-sm text-white/80">
            {data.nextClass.unit}
            <br />
            {data.nextClass.room} · {data.nextClass.teacher}
          </span>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href="#" className={cn(smallButton, "bg-white text-navy hover:bg-gold-light")}>
              {tm("learner.courseMaterial")}
            </a>
            <a
              href="#"
              className={cn(smallButton, "border border-white/40 text-white hover:bg-white/10")}
            >
              {tm("learner.reportAbsence")}
            </a>
          </div>
        </Card>
        <Card>
          <b className="block font-heading text-xl text-navy">
            {tm("learner.week", { current: data.week.current, total: data.week.total })}
          </b>
          <div
            className="my-3 h-2 overflow-hidden rounded-full bg-segment"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={data.week.total}
            aria-valuenow={data.week.current}
            aria-label={tm("learner.week", { current: data.week.current, total: data.week.total })}
          >
            <span
              className="block h-full bg-navy"
              style={{ width: `${(data.week.current / data.week.total) * 100}%` }}
            />
          </div>
          <ul className="flex flex-col gap-1.5 text-sm">
            <li>
              {tm.rich("learner.attendance", {
                rate,
                present: data.attendance.present,
                total: data.attendance.total,
                b: (c) => <b>{c}</b>,
              })}
            </li>
            <li>{tm.rich("learner.average", { score: data.average, b: (c) => <b>{c}</b> })}</li>
            <li>{tm("learner.finalTest")}</li>
          </ul>
        </Card>
        <Card>
          <div className="flex justify-between gap-2 text-caption font-semibold">
            <span className="tracking-eyebrow text-muted uppercase">{tm("learner.practice")}</span>
            <span className="text-success">{tm("learner.streak", { days: data.streakDays })}</span>
          </div>
          <b className="mt-2 block text-lg text-navy">{data.practice.title}</b>
          <span className="text-sm text-muted">{data.practice.meta}</span>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href="#" className={cn(smallButton, "bg-navy text-white hover:bg-glory")}>
              {tm("learner.start")}
            </a>
            <a
              href="#"
              className={cn(smallButton, "border border-stone text-navy hover:bg-select")}
            >
              {tm("learner.practicePepe")}
            </a>
          </div>
        </Card>
      </div>

      <Card>
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-sans text-xl font-bold text-navy">{tm("learner.pathTitle")}</h2>
          <span className="text-sm text-muted">
            {tm("learner.pathLeft", { count: levelsLeft })}
          </span>
        </div>
        <ol className="grid grid-cols-7 gap-1.5">
          {levels.map((name, i) => {
            const done = i < data.level - 1;
            const current = i === data.level - 1;
            const diploma = i === 5;
            return (
              <li
                key={name}
                aria-current={current ? "step" : undefined}
                aria-label={`${tm("learner.levelLabel", { n: i + 1, name })}${done ? ` · ${tm("learner.doneLabel")}` : current ? ` · ${tm("learner.current")}` : ""}`}
                className="flex flex-col items-center gap-2 text-center"
              >
                <span
                  aria-hidden
                  className={cn(
                    "h-1.5 w-full rounded-full",
                    done ? "bg-navy" : current ? "bg-navy/50" : "bg-segment",
                  )}
                />
                <span
                  aria-hidden
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full border-2 text-sm font-bold",
                    done && "border-navy bg-navy text-white",
                    current && "border-navy bg-white text-navy",
                    !done &&
                      !current &&
                      (diploma
                        ? "border-gold bg-gold text-navy"
                        : "border-stone-line bg-white text-navy"),
                  )}
                >
                  {i + 1}
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "hidden text-xs sm:block",
                    current || diploma ? "font-bold text-navy" : "text-muted",
                  )}
                >
                  {name}
                </span>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-sans text-xl font-bold text-navy">{tm("learner.todo")}</h2>
          <ul className="flex flex-col divide-y divide-stone-line">
            {data.todo.map((item) => (
              <li key={item.title} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <b className="block text-sm">{item.title}</b>
                  <span className="text-caption text-muted">{item.meta}</span>
                </span>
                <span
                  className={cn("rounded-full px-2.5 py-1 text-xs font-bold", todoTone[item.kind])}
                >
                  {tm(`learner.kinds.${item.kind}`)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-4 font-sans text-xl font-bold text-navy">
            {tm("learner.gradesTitle", { level: data.level })}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-stone-line text-muted">
                  {(tm.raw("learner.gradeCols") as string[]).map((col, i) => (
                    <th
                      key={col}
                      scope="col"
                      className={cn("pb-2 font-medium", i === 2 && "text-right")}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.grades.map((g) => (
                  <tr key={g.name} className="border-b border-stone-line last:border-0">
                    <td className="py-2.5">{g.name}</td>
                    <td className="py-2.5 text-muted">{g.date}</td>
                    <td className="py-2.5 text-right font-semibold">{g.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 rounded-lg bg-cream p-3 text-sm">
            <b>{tm("learner.teacherComment")}</b> {data.teacherComment}
          </p>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex items-center gap-4">
          <Image
            src="/images/brand/sceau-cali.png"
            alt=""
            width={166}
            height={172}
            sizes="56px"
            className="size-14 flex-none rounded-full object-contain"
          />
          <span className="text-sm">
            {tm.rich("learner.certificates", { b: (c) => <b>{c}</b> })} ·{" "}
            <a href="#" className="font-semibold text-navy underline">
              {tm("learner.download")}
            </a>
            <span className="mt-1 block text-caption text-muted">{tm("learner.qr")}</span>
          </span>
        </Card>
        <Card className="text-sm">
          {tm.rich("learner.payments", { b: (c) => <b>{c}</b> })} ·{" "}
          <a href="#" className="font-semibold text-navy underline">
            {tm("learner.receipt")}
          </a>
        </Card>
      </div>
    </div>
  );
}
