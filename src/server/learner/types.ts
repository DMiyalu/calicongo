/**
 * Modèle de données de l'accueil Apprenant (docs/03-layout-student-home/PROMPT.md §5).
 * Types seuls : importables par les composants client comme par le service serveur.
 * Dates : ISO 8601 avec fuseau pour les séances et les messages, AAAA-MM-JJ pour les
 * périodes et les sessions.
 */

export type EnrollmentStatus = "en_cours" | "suspendu" | "acheve";

/**
 * Statut d'une ligne de « Mes programmes » : en plus, une inscription payée qui attend son
 * affectation dans une classe et une salle (module 06).
 */
export type RowStatus = EnrollmentStatus | "pending_assignment";

/** `online` : séance ou programme « En ligne (Zoom) », sans ville ni salle. */
export interface Place {
  campus: string;
  city: string | null;
  online?: boolean;
}

export interface NextSession {
  enrollmentId: string;
  program: string;
  level: string;
  classCode: string;
  place: Place;
  /** Salle de la séance (elle peut changer ponctuellement). */
  room: string | null;
  /** Salle CALI de la classe (« Boston »), qui la nomme ; null en ligne ou inconnue. */
  classRoom: string | null;
  start: string;
  end: string;
  /** Fuseau du campus (« Africa/Kinshasa », « Africa/Lubumbashi ») : affichage des heures. */
  timeZone: string;
}

export interface EnrollmentRow {
  id: string;
  program: string;
  level: string;
  classCode: string;
  /** Salle CALI de la classe (« Boston »), qui la nomme ; null en ligne ou inconnue. */
  room: string | null;
  place: Place;
  periodStart: string;
  periodEnd: string;
  learnersCount: number;
  status: RowStatus;
}

export interface ChatFeedItem {
  kind: "chat";
  id: string;
  channelId: string;
  /** « #général », « #classic-level-3-boston ». */
  channelName: string;
  author: { name: string; initials: string; role: "admin" | "formateur" | "apprenant" };
  text: string;
  at: string;
  unread: boolean;
}

export interface NotificationFeedItem {
  kind: "notification";
  id: string;
  source: string;
  text: string;
  href: string;
  at: string;
  unread: boolean;
}

export type FeedItem = ChatFeedItem | NotificationFeedItem;

/** Libellé des frais : clé de traduction `home.fee.*`. */
export type FeeKind = "perLevel" | "perSession" | "perTest" | "levelTest";

export interface OfferSession {
  /** Identifiant de session, transmis au parcours d'inscription. */
  id: string;
  start: string;
  /** Absente pour une date de test (TOEFL & GRE). */
  end?: string;
  registrationOpen: boolean;
  full?: boolean;
}

export interface ProgramOffer {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  /** Campus et villes, affichés groupés par ville (« Gombe, Limete (Kinshasa) · Lubumbashi »). */
  places: Place[];
  /** TOEFL & GRE = 'test' : « Prochain test » / « Test suivant ». */
  kind: "cours" | "test";
  current: OfferSession | null;
  next: OfferSession | null;
  /** `amount: null` → « [PRIX] » tant que l'école ne l'a pas fixé. */
  fees: { label: FeeKind; amount: number | null; currency: "USD" }[];
  /** Page du programme sur le site public (chemin sans locale). */
  detailsUrl: string;
}

export type LearnerHome =
  | { state: "sans_programme"; programs: ProgramOffer[]; unreadNotifications: number }
  | {
      state: "inscrit";
      nextSession: NextSession | null;
      enrollments: EnrollmentRow[];
      feed: FeedItem[];
      feedUnread: number;
      activeCount: number;
      unreadNotifications: number;
      /** Inscription en cours la plus récente : sous-titre de la carte profil. */
      current: { program: string; level: string } | null;
    };

/* --- Données brutes fournies par un adaptateur (démo ou API) ---------------------- */

export interface RawSessionSlot {
  start: string;
  end: string;
  room: string | null;
  cancelled: boolean;
}

export interface RawEnrollment extends EnrollmentRow {
  /** Nom court du programme pour la carte profil (« Classic »). */
  shortProgram: string;
  timeZone: string;
  sessions: RawSessionSlot[];
}

/**
 * Source des données de l'accueil. L'adaptateur de démonstration (home.mock.ts) sera
 * remplacé par un adaptateur du vrai backend, sans toucher aux règles ni à l'affichage.
 */
export interface LearnerHomeSource {
  enrollments(learnerId: string): Promise<RawEnrollment[]>;
  notifications(learnerId: string): Promise<NotificationFeedItem[]>;
  /** Dernier message de chaque canal dont l'apprenant est membre. */
  channelLastMessages(learnerId: string): Promise<ChatFeedItem[]>;
  /** Programmes publiés, ouverts ou non à l'inscription. */
  publishedOffers(): Promise<ProgramOffer[]>;
}
