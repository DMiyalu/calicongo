import { cn } from "@/lib/utils";

function Bar({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block animate-pulse rounded-shell-btn bg-skeleton", className)}
    />
  );
}

/** Squelette de la conversation : en-tête, messages, zone d'écriture. */
export function ConversationSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex min-w-0 flex-1 flex-col max-lg:hidden">
      <div className="flex h-15 items-center gap-3 border-b border-shell-line px-5">
        <Bar className="h-5 w-56" />
      </div>
      <div className="flex flex-1 flex-col justify-end gap-5 px-5 py-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3">
            <span className="size-9 flex-none animate-pulse rounded-full bg-skeleton" />
            <span className="flex flex-1 flex-col gap-2">
              <Bar className="h-3.5 w-32" />
              <Bar className={cn("h-3.5", i % 2 ? "w-2/3" : "w-1/2")} />
            </span>
          </div>
        ))}
      </div>
      <div className="px-5 pb-4">
        <Bar className="h-20 w-full rounded-shell-card" />
      </div>
    </div>
  );
}

/** Squelette de la liste des canaux (colonne ordinateur, écran liste mobile). */
export function ChannelListSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("flex flex-col gap-2.5 p-3", className)}>
      <Bar className="h-5 w-20" />
      <Bar className="h-9 w-full" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-2.5 py-1.5">
          <Bar className="size-5 flex-none" />
          <span className="flex flex-1 flex-col gap-1.5">
            <Bar className="h-3.5 w-40" />
            <Bar className="h-3 w-24" />
          </span>
        </div>
      ))}
    </div>
  );
}

/** Squelette complet (pendant le chargement des canaux). */
export function ChatsSkeleton() {
  return (
    <div className="flex bg-surface lg:h-[calc(100dvh-67px-40px)] lg:min-h-140 lg:overflow-hidden lg:rounded-shell-card lg:border lg:border-shell-line">
      <ChannelListSkeleton className="w-full lg:w-68 lg:border-r lg:border-shell-line" />
      <ConversationSkeleton />
    </div>
  );
}
