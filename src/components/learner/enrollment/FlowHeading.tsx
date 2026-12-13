import { HeaderSubtitle, HeaderTitle } from "@/components/shell/AppHeader";

/**
 * Titre « Inscription » du header : sous-titre long à droite (ordinateur), court en dessous
 * (mobile : « Classic English · Level 3 »).
 */
export function FlowHeading({
  title,
  subtitle,
  short,
}: {
  title: string;
  subtitle: string | null;
  short: string | null;
}) {
  return (
    <div className="flex min-w-0 flex-col lg:flex-row lg:items-baseline lg:gap-3.5">
      <HeaderTitle>{title}</HeaderTitle>
      {short ? <p className="truncate text-xs text-shell-muted lg:hidden">{short}</p> : null}
      {subtitle ? <HeaderSubtitle>{subtitle}</HeaderSubtitle> : null}
    </div>
  );
}
