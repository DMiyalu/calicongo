import { campuses } from "@/content/campuses";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Onglets de la maquette, devenus des liens vers les 5 pages statiques. */
export function CampusTabs({ current, label }: { current: string; label: string }) {
  return (
    <nav aria-label={label} className="mb-6">
      <ul className="flex flex-wrap gap-2">
        {campuses.map((c) => {
          const active = c.slug === current;
          return (
            <li key={c.id}>
              <Link
                href={`/campus/${c.slug}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex rounded-full border-[1.5px] px-[18px] py-2.5 text-sm font-semibold transition-colors duration-300",
                  active
                    ? "border-navy bg-navy text-white"
                    : "border-stone bg-white text-navy hover:border-navy hover:bg-navy hover:text-white",
                )}
              >
                {c.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
