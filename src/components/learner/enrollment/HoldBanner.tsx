"use client";

import { Hourglass } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { COUNTDOWN_ANNOUNCE_MINUTES } from "@/config/enrollment";
import { formatCountdown, secondsLeft } from "@/lib/enrollment";
import { cn } from "@/lib/utils";

/**
 * Bandeau « Votre place est gardée pendant 19:42 ». Le compte à rebours n'est annoncé aux
 * lecteurs d'écran qu'à 5 min et à 1 min (`aria-live="polite"`), pas chaque seconde.
 */
export function HoldBanner({
  expiresAt,
  onExpire,
  className,
}: {
  expiresAt: string;
  onExpire?: () => void;
  className?: string;
}) {
  const t = useTranslations("pay");
  const [left, setLeft] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const expired = useRef(false);
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    expired.current = false;
    const announced = new Set<number>();
    const tick = () => {
      const s = secondsLeft(expiresAt, new Date());
      setLeft(s);
      for (const minutes of COUNTDOWN_ANNOUNCE_MINUTES) {
        if (s <= minutes * 60 && s > (minutes - 1) * 60 && !announced.has(minutes)) {
          announced.add(minutes);
          setAnnounce(t("holdAnnounce", { minutes }));
        }
      }
      if (s === 0 && !expired.current) {
        expired.current = true;
        onExpireRef.current?.();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, t]);

  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-shell-item bg-hold-banner px-3.5 py-2.5 text-[13px] text-hold-banner-ink",
        className,
      )}
    >
      <Hourglass size={16} strokeWidth={1.8} aria-hidden="true" className="flex-none" />
      <p>
        {t.rich("hold", {
          time: left === null ? "--:--" : formatCountdown(left),
          b: (chunks) => <b className="tabular-nums">{chunks}</b>,
        })}
      </p>
      <span role="status" aria-live="polite" className="sr-only">
        {announce}
      </span>
    </div>
  );
}
