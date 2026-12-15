import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { learnerHomeDemo } from "@/env.server";
import { buildLearnerHome } from "@/lib/learner-home";
import { readSession, SESSION_COOKIE } from "@/lib/session";
import { enrollmentHomeData } from "./enrollment";
import { demoLearnerHomeSource } from "./home.mock";
import type { LearnerHome, LearnerHomeSource, NotificationFeedItem, RawEnrollment } from "./types";

/**
 * Service SERVEUR de l'accueil Apprenant : tout l'accueil en un seul appel.
 * Les règles (état, prochaine séance, tri, fil) sont dans src/lib/learner-home.ts ;
 * les données viennent d'un adaptateur `LearnerHomeSource`.
 *
 * L'API CALI n'expose pas encore les inscriptions, les annonces ni les offres : on
 * utilise l'adaptateur de démonstration. Brancher le vrai backend = écrire un
 * `home.api.ts` qui implémente `LearnerHomeSource`, et le renvoyer ici.
 */
function source(): LearnerHomeSource {
  return demoLearnerHomeSource(learnerHomeDemo());
}

/**
 * Accueil de l'apprenant connecté. `cache` : un seul calcul par requête, partagé entre
 * la page, le sous-titre du header (slot @heading) et la coque (cloche, carte profil).
 */
export const getLearnerHome = cache(async (): Promise<LearnerHome> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // readSession (expiration) et l'accueil (prochaine séance) lisent l'heure : à la requête.
  await io();
  const session = readSession(token);
  const learnerId = session?.sub ?? "";
  const src = source();
  const [enrollments, notifications, messages, offers, enrolled] = await Promise.all([
    src.enrollments(learnerId),
    src.notifications(learnerId),
    src.channelLastMessages(learnerId),
    src.publishedOffers(),
    enrollmentHomeData(),
  ]);
  return buildLearnerHome(
    {
      enrollments: [...enrollments, ...enrolled.enrollments.map(toRawEnrollment)],
      notifications: [...notifications, ...enrolled.notifications.map(toFeedNotification)],
      messages,
      offers,
    },
    new Date(),
  );
});

/**
 * Programmes ouverts à l'inscription, quel que soit l'état de l'apprenant : page Onboarding,
 * où un apprenant déjà inscrit peut souscrire à un autre programme.
 */
export const getProgramOffers = cache(async () => source().publishedOffers());

type EnrolledItem = Awaited<ReturnType<typeof enrollmentHomeData>>["enrollments"][number];
type EnrollmentNotification = Awaited<
  ReturnType<typeof enrollmentHomeData>
>["notifications"][number];

/**
 * Inscriptions faites par le parcours d'inscription (module 06) : l'accueil passe « inscrit »
 * dès le paiement. Le futur backend les renverra directement dans `enrollments`.
 */
function toRawEnrollment(item: EnrolledItem): RawEnrollment {
  const { enrollment: e } = item;
  return {
    id: e.id,
    program: item.program,
    shortProgram: item.shortProgram,
    level: item.level,
    classCode: e.classId ?? "",
    room: e.roomName,
    place: { campus: item.campus, city: item.city },
    periodStart: item.periodStart,
    periodEnd: item.periodEnd,
    learnersCount: 0,
    status: e.status,
    timeZone: item.timeZone,
    sessions: [],
  };
}

const NOTIFICATION_SOURCE = {
  enrollment_confirmed: "Inscription",
  enrollment_assigned: "Inscription",
  refund_pending: "Paiements",
} as const;

function toFeedNotification(n: EnrollmentNotification): NotificationFeedItem {
  return {
    kind: "notification",
    id: n.id,
    source: NOTIFICATION_SOURCE[n.kind],
    text: n.text,
    href: n.href,
    at: n.at,
    unread: n.unread,
  };
}
