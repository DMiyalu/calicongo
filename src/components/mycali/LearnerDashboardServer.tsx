import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import { cookies } from "next/headers";
import { fetchLearnerDashboard, queryKeys } from "@/lib/mock-api";
import { decodeSession, SESSION_COOKIE } from "@/lib/session";
import { LearnerDashboard } from "./LearnerDashboard";

/**
 * Prépare les données du tableau de bord côté serveur : la page arrive déjà
 * remplie (affichage rapide sur réseau mobile), puis TanStack Query prend le
 * relais côté client pour les rafraîchissements.
 *
 * Avec la vraie API : utiliser la session ci-dessous pour l'appel authentifié.
 */
export async function LearnerDashboardServer() {
  const session = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  void session; // la maquette ne dépend pas encore de l'identifiant

  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({
    queryKey: queryKeys.learnerDashboard,
    queryFn: fetchLearnerDashboard,
  });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LearnerDashboard />
    </HydrationBoundary>
  );
}
