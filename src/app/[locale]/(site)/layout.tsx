import { MisterZolaLazy } from "@/components/MisterZola/MisterZolaLazy";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

/** Pages publiques : header TASOK, footer Harvard et Mister Zola. */
export default function SiteLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <>
      <SiteHeader />
      {children}
      <SiteFooter />
      <MisterZolaLazy />
    </>
  );
}
