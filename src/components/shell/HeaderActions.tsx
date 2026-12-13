import { cn } from "@/lib/utils";
import { UiIcon } from "./NavIcon";
import { badgeText, focusRing, type Counter } from "./types";

const iconButton = cn(
  "relative inline-flex size-9 flex-none items-center justify-center rounded-shell-item text-shell-ink transition-colors duration-200 hover:bg-nav-hover",
  focusRing,
);

/**
 * Notifications (cloche + compteur or) et Aide, dans le coin droit du header et de la
 * barre du haut mobile. Pas de destination tant que ces modules n'existent pas.
 */
export function HeaderActions({
  notifications,
  notificationsLabel,
  helpLabel,
  hideBellOnMobile = false,
}: {
  notifications: Counter;
  notificationsLabel: string;
  helpLabel: string;
  /** Parcours plein écran (inscription) : la barre du haut mobile n'a que l'aide. */
  hideBellOnMobile?: boolean;
}) {
  const shown = badgeText(notifications.count);
  return (
    <div className="flex flex-none items-center gap-1">
      <button
        type="button"
        className={cn(iconButton, hideBellOnMobile && "max-lg:hidden")}
        aria-label={shown ? `${notificationsLabel} · ${notifications.label}` : notificationsLabel}
        title={notificationsLabel}
      >
        <UiIcon name="bell" />
        {shown ? (
          <span
            aria-hidden="true"
            className="absolute top-1 right-0.75 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-navy"
          >
            {shown}
          </span>
        ) : null}
      </button>
      <button type="button" className={iconButton} aria-label={helpLabel} title={helpLabel}>
        <UiIcon name="help" />
      </button>
    </div>
  );
}
