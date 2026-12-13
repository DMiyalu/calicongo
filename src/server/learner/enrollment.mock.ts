import { CLASSIC_PROGRAM, CLASSIC_PROGRAM_ID } from "@/config/pricing";
import {
  createMemoryEnrollmentStore,
  emptyMemoryData,
  type EnrollmentStore,
  type MemoryData,
  type StoredCampus,
  type StoredSlot,
} from "./enrollment-store";
import type { Enrollment, LevelGrant, Period, Weekday } from "./enrollment-types";

/**
 * Adaptateur de DÉMONSTRATION de l'inscription : les données des maquettes
 * (docs/06-student-enrollment/design/), dans un état EN MÉMOIRE partagé par le processus
 * (globalThis), pour que réservations, paiements et inscriptions persistent pendant la démo.
 * À remplacer par un store SQL (ou l'API CALI) qui implémente `EnrollmentStore`.
 *
 * Tout apprenant connecté a le Level 3 accordé le 5 décembre 2026 (sauf
 * ENROLLMENT_DEMO=no_level). Les places déjà prises le sont par d'autres apprenants fictifs.
 */

const KINSHASA = "Africa/Kinshasa";
const LUBUMBASHI = "Africa/Lubumbashi";
/** Capacité d'une classe de la démo. */
const CAPACITY = 20;

const levelLabels = [
  { id: "classic-foundation", label: CLASSIC_PROGRAM.firstLevel },
  ...Array.from({ length: CLASSIC_PROGRAM.levels - 1 }, (_, i) => ({
    id: `classic-level-${i + 1}`,
    label: `Level ${i + 1}`,
  })),
];

const campuses: StoredCampus[] = [
  {
    id: "gombe",
    name: "Gombe",
    address: "81 bis, avenue Goma",
    city: "Kinshasa",
    timeZone: KINSHASA,
  },
  {
    id: "limete",
    name: "Limete",
    address: "3, avenue Saint Christophe · Bibliothèque urbaine",
    city: "Kinshasa",
    timeZone: KINSHASA,
  },
  {
    id: "pigeon",
    name: "Pigeon",
    address: "41, avenue Kananga · ASCITECH",
    city: "Kinshasa",
    timeZone: KINSHASA,
  },
  {
    id: "kinkole",
    name: "Kinkole",
    address: "2, avenue Mpongo · Nsele",
    city: "Kinshasa",
    timeZone: KINSHASA,
  },
  {
    id: "lubumbashi",
    name: "Lubumbashi",
    address: "Avenue Tabora / Mama Yemo · imm. Hypnose",
    city: "Lubumbashi",
    timeZone: LUBUMBASHI,
  },
];

const MWF: Weekday[] = ["mon", "wed", "fri"];
const TTS: Weekday[] = ["tue", "thu", "sat"];

/** Vacation : période, jours, heures et places restantes affichées par la maquette. */
type SlotSeed = [Period, Weekday[], string, string, number];

const MORNING_1: [Period, Weekday[], string, string] = ["morning", MWF, "08:00", "09:50"];
const MORNING_2: [Period, Weekday[], string, string] = ["morning", MWF, "10:00", "11:50"];
const AFTERNOON: [Period, Weekday[], string, string] = ["afternoon", TTS, "14:00", "15:50"];
const EVENING: [Period, Weekday[], string, string] = ["evening", MWF, "17:30", "19:20"];

/** Session de février 2027 (maquettes) : Gombe 12/3/complet/8, Pigeon complet… */
const february: Record<string, SlotSeed[]> = {
  gombe: [
    [...MORNING_1, 12],
    [...MORNING_2, 3],
    [...AFTERNOON, 0],
    [...EVENING, 8],
  ],
  limete: [
    [...MORNING_1, 4],
    [...EVENING, 5],
  ],
  pigeon: [
    [...MORNING_1, 0],
    [...EVENING, 0],
  ],
  kinkole: [
    [...MORNING_1, 10],
    [...AFTERNOON, 5],
  ],
  lubumbashi: [
    [...MORNING_1, 10],
    [...EVENING, 8],
  ],
};

/** Session d'avril 2027 : tout est libre. */
const april: Record<string, SlotSeed[]> = Object.fromEntries(
  campuses.map((c) => [
    c.id,
    [
      [...MORNING_1, CAPACITY],
      [...EVENING, CAPACITY],
    ] as SlotSeed[],
  ]),
);

const DEMO_GRANT_DATE = "2026-12-05T10:00:00+01:00";

function seed(grantFor: MemoryData["grantFor"]): MemoryData {
  const data = emptyMemoryData();
  data.programs.push({
    id: CLASSIC_PROGRAM_ID,
    name: "CALI Classic English",
    shortName: "Classic English",
    levels: CLASSIC_PROGRAM.levels,
    firstLevel: CLASSIC_PROGRAM.firstLevel,
    lastLevel: CLASSIC_PROGRAM.lastLevel,
    weeksPerLevel: CLASSIC_PROGRAM.weeksPerLevel,
    channelPrefix: "classic",
    levelLabels,
  });
  data.sessions.push(
    {
      id: "classic-2026-11",
      programId: CLASSIC_PROGRAM_ID,
      start: "2026-11-23",
      end: "2027-01-30",
      weeks: 10,
      open: false,
    },
    {
      id: "classic-2027-02",
      programId: CLASSIC_PROGRAM_ID,
      start: "2027-02-08",
      end: "2027-04-17",
      weeks: 10,
      open: true,
    },
    {
      id: "classic-2027-04",
      programId: CLASSIC_PROGRAM_ID,
      start: "2027-04-26",
      end: "2027-07-02",
      weeks: 10,
      open: true,
    },
  );
  data.campuses.push(...campuses);

  for (const [sessionId, plan] of [
    ["classic-2027-02", february],
    ["classic-2027-04", april],
  ] as const) {
    for (const [campusId, seeds] of Object.entries(plan)) {
      seeds.forEach(([period, days, start, end, remaining], i) => {
        const slot: StoredSlot = {
          id: `${sessionId}-${campusId}-${i + 1}`,
          sessionId,
          campusId,
          period,
          days,
          start,
          end,
          capacity: CAPACITY,
        };
        data.slots.push(slot);
        // Places déjà prises par d'autres apprenants (fictifs).
        for (let n = 0; n < CAPACITY - remaining; n++) {
          const enrollment: Enrollment = {
            id: `insc-demo-${slot.id}-${n}`,
            learnerId: `demo-learner-${slot.id}-${n}`,
            programId: CLASSIC_PROGRAM_ID,
            levelId: "classic-level-3",
            sessionId,
            campusId,
            slotId: slot.id,
            paymentId: `pay-demo-${slot.id}-${n}`,
            receiptNumber: "",
            status: "pending_assignment",
            classId: null,
            roomName: null,
            createdAt: "2026-12-01T09:00:00Z",
          };
          data.enrollments.set(enrollment.id, enrollment);
        }
      });
    }
  }

  // Le prochain reçu de 2026 est le n° 04821 (maquette).
  data.receiptCounters.set(2026, 4820);
  data.grantFor = grantFor;
  return data;
}

/** Level 3 accordé le 5 déc. 2026, pour tout apprenant de la démo. */
export function demoGrant(learnerId: string, programId: string): LevelGrant | null {
  if (programId !== CLASSIC_PROGRAM_ID) return null;
  return {
    id: `grant-${learnerId}-classic-3`,
    learnerId,
    programId,
    levelId: "classic-level-3",
    label: "Level 3",
    grantedAt: DEMO_GRANT_DATE,
  };
}

/* --- État partagé ----------------------------------------------------------------- */

interface Demo {
  data: MemoryData;
  store: EnrollmentStore;
}

const KEY = Symbol.for("cali.enrollment.demo-store");

/**
 * Store de démonstration, un par processus (pages, actions, webhook). `hasLevel` est lu à
 * chaque appel (ENROLLMENT_DEMO).
 */
export function demoEnrollmentStore(hasLevel: () => boolean): EnrollmentStore {
  const holder = globalThis as typeof globalThis & { [KEY]?: Demo };
  if (!holder[KEY]) {
    const data = seed((learnerId, programId) =>
      hasLevel() ? demoGrant(learnerId, programId) : null,
    );
    holder[KEY] = { data, store: createMemoryEnrollmentStore(data) };
  }
  return holder[KEY].store;
}

/** Données de démonstration toutes neuves (tests). */
export function demoEnrollmentData(hasLevel = true): MemoryData {
  return seed((learnerId, programId) => (hasLevel ? demoGrant(learnerId, programId) : null));
}
