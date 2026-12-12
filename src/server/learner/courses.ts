import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { GRADING } from "@/config/grading";
import { learnerHomeDemo } from "@/env.server";
import { buildCourseView, sortCourses } from "@/lib/learner-courses";
import { readSession, SESSION_COOKIE, type Session } from "@/lib/session";
import type { CourseSource, CourseSummary, CourseView, ReportCardFile } from "./course-types";
import { demoCourseSource } from "./courses.mock";

/**
 * Service SERVEUR de « Mes cours ». Les règles (statut des semaines, présence, moyennes,
 * avancement) sont dans src/lib/learner-courses.ts ; les règles à confirmer par l'école
 * dans src/config/grading.ts ; les données viennent d'un adaptateur `CourseSource`.
 *
 * L'API CALI n'expose pas encore les présences ni les notes : on utilise l'adaptateur de
 * démonstration. Brancher le vrai backend = écrire un `courses.api.ts` qui implémente
 * `CourseSource`, et le renvoyer ici.
 */
function source(): CourseSource {
  return demoCourseSource(learnerHomeDemo());
}

/** Session apprenant de la requête (le proxy et le layout l'ont déjà vérifiée). */
const learnerSession = cache(async (): Promise<Session | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // readSession lit l'heure (expiration) : à la requête.
  await io();
  const session = readSession(token);
  return session?.role === "apprenant" ? session : null;
});

/** Inscriptions de l'apprenant connecté, triées pour le choix du cours. */
export const getLearnerCourses = cache(async (): Promise<CourseSummary[]> => {
  const session = await learnerSession();
  if (!session) return [];
  return sortCourses(await source().courses(session.sub));
});

/**
 * Un cours, en UN seul appel à la source, avec ses calculs. null si l'inscription
 * n'appartient pas à l'apprenant. `cache` : partagé par la page, le sous-titre du header
 * et la route du bulletin, et par les deux onglets (aucun appel au changement d'onglet).
 */
export const getCourse = cache(async (enrollmentId: string): Promise<CourseView | null> => {
  const session = await learnerSession();
  if (!session) return null;
  const detail = await source().course(session.sub, enrollmentId);
  if (!detail) return null;
  // Statut des semaines et présence : calculés au jour de la requête.
  return buildCourseView(detail, new Date(), GRADING);
});

/**
 * Bulletin d'une inscription de l'apprenant connecté. `unauthorized` sans session
 * apprenant, `not_found` si l'inscription n'est pas la sienne, `locked` tant que
 * l'examen final n'est pas publié.
 */
export async function getReportCard(
  enrollmentId: string,
): Promise<
  | { ok: true; file: ReportCardFile }
  | { ok: false; reason: "unauthorized" | "not_found" | "locked" }
> {
  const session = await learnerSession();
  if (!session) return { ok: false, reason: "unauthorized" };
  const course = await getCourse(enrollmentId);
  if (!course) return { ok: false, reason: "not_found" };
  if (!course.reportCardReady) return { ok: false, reason: "locked" };
  const file = await source().reportCard(session.sub, enrollmentId);
  return file ? { ok: true, file } : { ok: false, reason: "not_found" };
}
