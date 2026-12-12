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

/** Squelettes aux formes de Mes cours : choix du cours, fiche, 4 indicateurs, tableau. */
export default function Loading() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-5">
      <div className="flex gap-2 overflow-hidden">
        {[0, 1, 2].map((i) => (
          <Bar key={i} className="h-9 w-52 flex-none" />
        ))}
      </div>
      <div className={cn(card, "flex flex-col gap-4 p-5")}>
        <div className="flex flex-col gap-2">
          <Bar className="h-4 w-36" />
          <Bar className="h-7 w-56" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:flex lg:gap-10">
          {[0, 1, 2, 3, 4].map((i) => (
            <Bar key={i} className="h-9 w-28" />
          ))}
        </div>
        <Bar className="h-2 w-full rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn(card, "flex flex-col gap-2 px-4.5 py-4")}>
            <Bar className="h-4 w-20" />
            <Bar className="h-7 w-24" />
            <Bar className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="flex gap-6 border-b border-shell-line pb-3">
        <Bar className="h-5 w-36" />
        <Bar className="h-5 w-32" />
      </div>
      <div className={cn(card, "flex flex-col gap-3 p-4")}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Bar key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}
