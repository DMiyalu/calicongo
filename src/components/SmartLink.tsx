import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";

type Props = Omit<ComponentProps<"a">, "href"> & { href: string };

/**
 * Lien interne localisé (next-intl) pour les chemins de l'application,
 * simple <a> pour les ancres, liens externes, tel: et mailto:.
 */
export function SmartLink({ href, ...props }: Props) {
  const isRaw = /^(#|https?:|tel:|mailto:)/.test(href);
  if (isRaw) {
    const external = href.startsWith("http");
    return (
      // eslint-disable-next-line jsx-a11y/anchor-has-content -- le contenu arrive via {...props}.children
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...props}
      />
    );
  }
  return <Link href={href} {...props} />;
}
