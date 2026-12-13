import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { Suspense } from "react";
import Loading from "./loading";

/**
 * Parcours d'inscription : les données dépendent de la session et de l'URL (rendu à la
 * requête, dans un <Suspense>), et les textes du parcours partent dans le navigateur
 * pour les composants client (étapes, compte à rebours, paiement).
 */
export default function EnrollLayout({ children }: LayoutProps<"/[locale]/apprenant/inscription">) {
  return (
    <Suspense fallback={<Loading />}>
      <EnrollMessages>{children}</EnrollMessages>
    </Suspense>
  );
}

async function EnrollMessages({ children }: { children: React.ReactNode }) {
  const messages = await getMessages();
  return (
    <NextIntlClientProvider
      messages={{ enroll: messages.enroll, pay: messages.pay, recap: messages.recap }}
    >
      {children}
    </NextIntlClientProvider>
  );
}
