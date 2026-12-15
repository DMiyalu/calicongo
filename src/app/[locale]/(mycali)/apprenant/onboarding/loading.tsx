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

/** Squelettes aux formes de l'offre : titre de section puis grille de cartes. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-3">
      <Bar className="h-6 w-52" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={cn(card, "flex flex-col overflow-hidden")}>
            <span aria-hidden="true" className="h-40 w-full animate-pulse bg-skeleton" />
            <div className="flex flex-col gap-2 p-4">
              <Bar className="h-6 w-40" />
              <Bar className="h-4 w-full" />
              <Bar className="h-4 w-3/4" />
              <Bar className="mt-2 h-10 w-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
