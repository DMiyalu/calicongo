import { describe, expect, it } from "vitest";
import {
  availability,
  classChannelSlug,
  elides,
  flowHref,
  formatCountdown,
  formatMoney,
  formatMsisdn,
  isActiveHold,
  isExpired,
  isValidMsisdn,
  normalizeMsisdn,
  parseStep,
  reachableStep,
  receiptNumber,
  remainingSeats,
  secondsLeft,
  sessionMonth,
  formatSessionDates,
  toE164,
  usd,
} from "./enrollment";

const NOW = new Date("2026-12-13T10:00:00Z");
const inMin = (m: number) => new Date(NOW.getTime() + m * 60_000).toISOString();

describe("places restantes", () => {
  const holds = [
    { id: "a", status: "held" as const, expiresAt: inMin(10) },
    { id: "b", status: "held" as const, expiresAt: inMin(-1) }, // dépassée : ne compte plus
    { id: "c", status: "cancelled" as const, expiresAt: inMin(10) },
    { id: "d", status: "paid" as const, expiresAt: inMin(10) }, // comptée comme inscription
  ];

  it("capacité − inscriptions payées − réservations gardées non expirées", () => {
    expect(remainingSeats({ capacity: 20, paidEnrollments: 12, holds, now: NOW })).toBe(7);
  });

  it("exclut la réservation que l'apprenant remplace", () => {
    expect(
      remainingSeats({
        capacity: 20,
        paidEnrollments: 12,
        holds,
        now: NOW,
        excludeReservationId: "a",
      }),
    ).toBe(8);
  });

  it("n'est jamais négatif", () => {
    expect(remainingSeats({ capacity: 2, paidEnrollments: 5, holds, now: NOW })).toBe(0);
  });

  it("pastille : complet, peu de places (≤ 5), places", () => {
    expect(availability(0)).toBe("full");
    expect(availability(5)).toBe("few");
    expect(availability(1)).toBe("few");
    expect(availability(6)).toBe("ok");
    expect(availability(3, 2)).toBe("ok");
  });
});

describe("expiration d'une réservation", () => {
  it("expire à la date limite incluse", () => {
    expect(isExpired({ expiresAt: inMin(1) }, NOW)).toBe(false);
    expect(isExpired({ expiresAt: NOW.toISOString() }, NOW)).toBe(true);
    expect(isExpired({ expiresAt: inMin(-5) }, NOW)).toBe(true);
  });

  it("seule une réservation `held` non expirée retient une place", () => {
    expect(isActiveHold({ status: "held", expiresAt: inMin(1) }, NOW)).toBe(true);
    expect(isActiveHold({ status: "held", expiresAt: inMin(-1) }, NOW)).toBe(false);
    expect(isActiveHold({ status: "paid", expiresAt: inMin(1) }, NOW)).toBe(false);
  });

  it("compte à rebours mm:ss", () => {
    expect(secondsLeft(inMin(19.7), NOW)).toBe(1182);
    expect(formatCountdown(1182)).toBe("19:42");
    expect(formatCountdown(secondsLeft(inMin(-2), NOW))).toBe("00:00");
  });
});

describe("numéro de mobile money", () => {
  it("9 chiffres après +243, sans 0 initial", () => {
    expect(isValidMsisdn("812345678")).toBe(true);
    expect(isValidMsisdn("912345678")).toBe(true);
    expect(isValidMsisdn("012345678")).toBe(false);
    expect(isValidMsisdn("81234567")).toBe(false);
    expect(isValidMsisdn("8123456789")).toBe(false);
    expect(isValidMsisdn("81234567a")).toBe(false);
  });

  it("ne bloque pas sur les préfixes des opérateurs", () => {
    expect(isValidMsisdn("112345678")).toBe(true);
  });

  it("normalise la saisie (espaces, 0 initial, indicatif)", () => {
    expect(normalizeMsisdn("81 234 5678")).toBe("812345678");
    expect(normalizeMsisdn("0812345678")).toBe("812345678");
    expect(normalizeMsisdn("+243 81 234 5678")).toBe("812345678");
    expect(normalizeMsisdn("00243812345678")).toBe("812345678");
    expect(normalizeMsisdn("243812345678")).toBe("812345678");
    expect(normalizeMsisdn("12345")).toBeNull();
  });

  it("formate pour l'affichage", () => {
    expect(toE164("812345678")).toBe("+243812345678");
    expect(formatMsisdn("+243812345678", true)).toBe("+243 81 234 5678");
    expect(formatMsisdn("812345678")).toBe("81 234 5678");
  });
});

describe("montants, reçus, canaux, étapes", () => {
  it("dollars sans décimales", () => {
    expect(formatMoney(usd(305), "fr").replace(/\s/g, " ")).toBe("305 $");
    expect(formatMoney(usd(305), "en")).toBe("$305");
    expect(formatMoney({ amount: 30550, currency: "USD" }, "en")).toBe("$305.50");
  });

  it("numéro de reçu séquentiel par année", () => {
    expect(receiptNumber(2026, 4821)).toBe("CALI-2026-04821");
    expect(receiptNumber(2027, 1)).toBe("CALI-2027-00001");
  });

  it("canal `programme-level-salle`", () => {
    expect(classChannelSlug("classic", "Level 3", "Boston")).toBe("classic-level-3-boston");
    expect(classChannelSlug("classic", "Foundation", "São Paulo")).toBe(
      "classic-foundation-sao-paulo",
    );
  });

  it("étape lue dans l'URL, sans sauter de choix", () => {
    expect(parseStep("campus")).toBe("campus");
    expect(parseStep("x")).toBe("session");
    expect(parseStep(null)).toBe("session");
    const none = { session: true, campus: false, slot: false, reservation: false };
    expect(reachableStep("paiement", none)).toBe("campus");
    expect(reachableStep("creneau", { ...none, campus: true })).toBe("creneau");
    expect(
      reachableStep("paiement", { session: true, campus: true, slot: true, reservation: false }),
    ).toBe("creneau");
    expect(
      reachableStep("paiement", { session: true, campus: true, slot: true, reservation: true }),
    ).toBe("paiement");
    expect(reachableStep("session", none)).toBe("session");
  });

  it("mois de la session et élision", () => {
    expect(sessionMonth("2027-02-08", "fr")).toBe("février 2027");
    expect(sessionMonth("2027-04-26", "en")).toBe("April 2027");
    // Mêmes espaces côté serveur et navigateur (pas d'espace fine ni insécable).
    expect(formatSessionDates("2027-02-08", "2027-04-17", "fr")).toBe("8 févr. – 17 avr. 2027");
    expect(formatSessionDates("2027-02-08", "2027-04-17", "fr")).not.toMatch(
      /[\u00a0\u2009\u202f]/,
    );
    expect(elides("avril")).toBe(true);
    expect(elides("février")).toBe(false);
  });
});

describe("URL du parcours", () => {
  it("garde l'étape et les choix utiles à l'étape", () => {
    const choices = { sessionId: "s1", city: "Kinshasa", campusId: "gombe", slotId: "c1" };
    expect(flowHref("p", "session", choices)).toBe(
      "/apprenant/inscription?programme=p&session=s1&etape=session",
    );
    expect(flowHref("p", "creneau", choices)).toBe(
      "/apprenant/inscription?programme=p&session=s1&ville=Kinshasa&campus=gombe&etape=creneau",
    );
    expect(flowHref("p", "paiement", choices)).toContain("&creneau=c1&etape=paiement");
    expect(flowHref("p", "campus")).toBe("/apprenant/inscription?programme=p&etape=campus");
  });
});
