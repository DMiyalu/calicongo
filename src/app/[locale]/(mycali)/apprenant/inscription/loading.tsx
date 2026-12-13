import { cn } from "@/lib/utils";

function Bar({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block animate-pulse rounded-shell-btn bg-skeleton", className)}
    />
  );
}

const card = "rounded-shell-card border border-shell-line bg-surface";

/** Squelettes aux formes du parcours : barre d'étapes, étape, récapitulatif. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-5">
      <div className={cn(card, "hidden items-center gap-4 px-5 py-4.5 lg:flex")}>
        {[0, 1, 2, 3].map((i) => (
          <Bar key={i} className="h-6 flex-1" />
        ))}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className={cn(card, "flex flex-col gap-4 p-6")}>
          <Bar className="h-6 w-56" />
          <Bar className="h-4 w-80 max-w-full" />
          <Bar className="h-20 w-full" />
          <Bar className="h-14 w-full" />
          <Bar className="h-14 w-full" />
        </div>
        <div className={cn(card, "flex flex-col gap-3 p-4.5")}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Bar key={i} className="h-4 w-full" />
          ))}
          <Bar className="h-7 w-24 self-end" />
        </div>
      </div>
    </div>
  );
}
