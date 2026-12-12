/** En-tête de page des espaces connectés : titre H1, sous-titre et actions optionnels. */
export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex animate-[rise_0.6s_ease_both] flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="font-heading text-[28px] leading-[1.15] font-extrabold tracking-[-0.025em] text-navy lg:text-[34px]">
          {title}
        </h1>
        {subtitle ? <p className="text-sm text-ink-2 lg:text-base">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-none items-center gap-3">{actions}</div> : null}
    </div>
  );
}
