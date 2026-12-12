"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { channelHref } from "./ChannelList";

/**
 * /apprenant/chats : sur ordinateur, ouvre le canal par défaut (premier canal de classe
 * avec des non-lus, sinon #général). Sur mobile, la page reste la liste des canaux. Le
 * serveur ne connaît pas la largeur d'écran : la décision se prend ici.
 */
export function DesktopRedirect({ slug }: { slug: string | null }) {
  const router = useRouter();
  useEffect(() => {
    if (slug && window.matchMedia("(min-width: 64rem)").matches) {
      router.replace(channelHref(slug));
    }
  }, [router, slug]);
  return null;
}
