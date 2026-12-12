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

/** Squelettes aux formes de l'accueil : prochaine séance, tableau, fil. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6.5">
      <div className="flex flex-col gap-3">
        <Bar className="h-6 w-48" />
        <div className={cn(card, "flex items-center gap-4 p-4")}>
          <span
            aria-hidden="true"
            className="h-17 w-16 flex-none animate-pulse rounded-shell-item bg-skeleton"
          />
          <div className="flex flex-1 flex-col gap-2">
            <Bar className="h-7 w-44" />
            <Bar className="h-4 w-32" />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <Bar className="h-6 w-40" />
        <div className={cn(card, "flex flex-col gap-3 p-4")}>
          {[0, 1, 2].map((i) => (
            <Bar key={i} className="h-8 w-full" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Bar className="h-6 w-36" />
        {[0, 1, 2].map((i) => (
          <div key={i} className={cn(card, "flex gap-3 px-4 py-3.5")}>
            <span
              aria-hidden="true"
              className="size-9 flex-none animate-pulse rounded-full bg-skeleton"
            />
            <div className="flex flex-1 flex-col gap-2">
              <Bar className="h-4 w-40" />
              <Bar className="h-4 w-3/4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
