import Image from "next/image";
import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

/** En-tête sobre des parcours (inscription) : logo couleur et aide. */
export async function FlowHeader({ aside }: { aside?: ReactNode }) {
  const tc = await getTranslations("common");
  return (
    <header className="border-b border-stone-line bg-white">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 md:px-6">
        <Link href="/" className="flex">
          <Image
            src="/images/brand/logo-cali-horizontal.png"
            alt={tc("logoHomeAlt")}
            width={552}
            height={66}
            preload
            loading="eager"
            sizes="300px"
            className="h-7 w-auto md:h-9"
          />
        </Link>
        {aside}
      </div>
    </header>
  );
}
