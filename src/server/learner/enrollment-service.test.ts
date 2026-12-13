import { describe, expect, it, vi } from "vitest";
import { createMockProvider } from "@/server/payments/mock-provider";
import { SIGNATURE_HEADER, signPayload } from "@/server/payments/signature";
import { createMemoryEnrollmentStore, type MemoryData } from "./enrollment-store";
import { createEnrollmentService } from "./enrollment-service";
import { demoEnrollmentData } from "./enrollment.mock";

const SECRET = "w".repeat(40);
const PROGRAM = "cali-classic-english";
const FEB = "classic-2027-02";
/** Gombe, Matin 08:00 : 12 places. */
const SLOT_12 = `${FEB}-gombe-1`;
/** Gombe, Matin 10:00 : 3 places. */
const SLOT_3 = `${FEB}-gombe-2`;
/** Gombe, Après-midi : complet. */
const SLOT_FULL = `${FEB}-gombe-3`;

function setup(options: { hasLevel?: boolean; data?: MemoryData } = {}) {
  const data = options.data ?? demoEnrollmentData(options.hasLevel ?? true);
  const store = createMemoryEnrollmentStore(data);
  const clock = { t: new Date("2026-12-13T10:00:00Z") };
  const who = { id: "learner-1" as string | null };
  let seq = 0;
  const joinClassChannel = vi.fn(() => Promise.resolve());
  const provider = createMockProvider({
    secret: () => SECRET,
    deliver: async () => {},
    now: () => clock.t,
    confirmMs: 60 * 60_000,
  });
  const service = createEnrollmentService({
    currentUser: () => Promise.resolve(who.id),
    store,
    provider: () => provider,
    now: () => clock.t,
    newId: () => `id${++seq}`,
    joinClassChannel,
  });
  const advance = (minutes: number) => {
    clock.t = new Date(clock.t.getTime() + minutes * 60_000);
  };
  const as = (id: string) => {
    who.id = id;
  };
  const hold = (slotId = SLOT_12) =>
    service.holdSeat({ programId: PROGRAM, sessionId: FEB, campusId: "gombe", slotId });
  const pay = (reservationId: string, msisdn = "812345678") =>
    service.startPayment({
      reservationId,
      method: "mobile_money",
      operator: "mpesa",
      msisdn,
      returnUrl: (id) => `/retour/${id}`,
    });
  /** Webhook signé, tel que l'enverrait le prestataire. */
  const webhook = async (paymentId: string, status: "succeeded" | "failed", reason?: string) => {
    const p = data.payments.get(paymentId);
    const body = JSON.stringify({
      providerRef: p?.providerRef,
      reference: p?.reservationId,
      status,
      reason,
    });
    return service.handleWebhook(
      new Request("http://test/api/payments/webhook", {
        method: "POST",
        body,
        headers: { [SIGNATURE_HEADER]: signPayload(SECRET, body, clock.t) },
      }),
    );
  };
  const slotRemaining = async (slotId: string) => {
    const flow = await service.getFlow({
      programId: PROGRAM,
      sessionId: FEB,
      campusId: "gombe",
    });
    if (flow.kind !== "flow") throw new Error(flow.kind);
    return flow.slots.find((s) => s.id === slotId)?.remaining;
  };
  /** Service du même store pour un autre apprenant (requêtes concurrentes). */
  const serviceFor = (learnerId: string) =>
    createEnrollmentService({
      currentUser: () => Promise.resolve(learnerId),
      store,
      provider: () => provider,
      now: () => clock.t,
    });
  return {
    data,
    service,
    serviceFor,
    advance,
    as,
    hold,
    pay,
    webhook,
    slotRemaining,
    joinClassChannel,
  };
}

function unwrap<T>(result: { ok: true; data: T } | { ok: false; error: string }): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

describe("conditions d'accès", () => {
  it("sans level accordé : pas de parcours", async () => {
    const { service, hold } = setup({ hasLevel: false });
    const flow = await service.getFlow({ programId: PROGRAM, sessionId: FEB });
    expect(flow.kind).toBe("no_level");
    expect(await hold()).toEqual({ ok: false, error: "no_level" });
  });

  it("avec un level : le parcours s'ouvre sur la session demandée", async () => {
    const { service } = setup();
    const flow = await service.getFlow({ programId: PROGRAM, sessionId: "classic-2027-04" });
    expect(flow.kind).toBe("flow");
    if (flow.kind !== "flow") return;
    expect(flow.offer.grantedLevel.label).toBe("Level 3");
    expect(flow.offer.price).toEqual({ amount: 30500, currency: "USD" });
    expect(flow.choices.sessionId).toBe("classic-2027-04");
    // Seules les sessions ouvertes.
    expect(flow.offer.sessions.map((s) => s.id)).toEqual([FEB, "classic-2027-04"]);
  });

  it("villes, campus et créneaux avec les places des maquettes", async () => {
    const { service } = setup();
    const flow = await service.getFlow({ programId: PROGRAM, sessionId: FEB, campusId: "gombe" });
    if (flow.kind !== "flow") throw new Error(flow.kind);
    expect(flow.cities).toEqual(["Kinshasa", "Lubumbashi"]);
    expect(
      flow.campuses.filter((c) => c.city === "Kinshasa").map((c) => [c.name, c.remaining]),
    ).toEqual([
      ["Gombe", 23],
      ["Limete", 9],
      ["Pigeon", 0],
      ["Kinkole", 15],
    ]);
    expect(flow.slots.map((s) => s.remaining)).toEqual([12, 3, 0, 8]);
  });

  it("un campus complet ou un créneau complet n'est pas retenu", async () => {
    const { service } = setup();
    const flow = await service.getFlow({
      programId: PROGRAM,
      sessionId: FEB,
      campusId: "pigeon",
    });
    if (flow.kind !== "flow") throw new Error(flow.kind);
    expect(flow.choices.campusId).toBeNull();
    const slot = await service.getFlow({
      programId: PROGRAM,
      sessionId: FEB,
      campusId: "gombe",
      slotId: SLOT_FULL,
    });
    if (slot.kind !== "flow") throw new Error(slot.kind);
    expect(slot.choices.slotId).toBeNull();
  });
});

describe("réservation de place", () => {
  it("garde la place 20 minutes et la retire aux autres", async () => {
    const { hold, as, slotRemaining } = setup();
    const r = unwrap(await hold());
    expect(Date.parse(r.expiresAt) - Date.parse("2026-12-13T10:00:00Z")).toBe(20 * 60_000);
    as("learner-2");
    expect(await slotRemaining(SLOT_12)).toBe(11);
  });

  it("refuse un créneau complet", async () => {
    const { hold } = setup();
    expect(await hold(SLOT_FULL)).toEqual({ ok: false, error: "full" });
  });

  it("une nouvelle réservation remplace l'ancienne", async () => {
    const { hold, data, as, slotRemaining } = setup();
    const first = unwrap(await hold(SLOT_12));
    const second = unwrap(await hold(SLOT_3));
    expect(data.reservations.get(first.id)?.status).toBe("cancelled");
    expect(data.reservations.get(second.id)?.status).toBe("held");
    const held = [...data.reservations.values()].filter(
      (r) => r.learnerId === "learner-1" && r.status === "held",
    );
    expect(held).toHaveLength(1);
    as("learner-2");
    expect(await slotRemaining(SLOT_12)).toBe(12);
    expect(await slotRemaining(SLOT_3)).toBe(2);
  });

  it("la même place, toujours gardée, est reprise sans prolongation", async () => {
    const { hold, advance } = setup();
    const first = unwrap(await hold());
    advance(5);
    const again = unwrap(await hold());
    expect(again.id).toBe(first.id);
    expect(again.expiresAt).toBe(first.expiresAt);
  });

  it("pas de surréservation : 5 demandes simultanées pour 3 places", async () => {
    const { serviceFor } = setup();
    const learners = ["a", "b", "c", "d", "e"];
    const results = await Promise.all(
      learners.map((id) =>
        serviceFor(id).holdSeat({
          programId: PROGRAM,
          sessionId: FEB,
          campusId: "gombe",
          slotId: SLOT_3,
        }),
      ),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(3);
    expect(results.filter((r) => !r.ok && r.error === "full")).toHaveLength(2);
  });

  it("expire après 20 minutes : la place est libérée, le paiement refusé", async () => {
    const { hold, advance, as, slotRemaining, pay, service } = setup();
    const r = unwrap(await hold());
    advance(21);
    expect(await pay(r.id)).toEqual({ ok: false, error: "expired" });
    as("learner-2");
    expect(await slotRemaining(SLOT_12)).toBe(12);
    as("learner-1");
    const flow = await service.getFlow({ programId: PROGRAM, sessionId: FEB });
    expect(flow.kind === "flow" && flow.reservation).toBeNull();
  });

  it("la tâche d'expiration passe les réservations dépassées à `expired`", async () => {
    const { hold, advance, service, data } = setup();
    const r = unwrap(await hold());
    advance(20);
    expect(await service.expireHolds()).toBe(1);
    expect(data.reservations.get(r.id)?.status).toBe("expired");
  });

  it("une réservation en cours rouvre le parcours sur ses choix", async () => {
    const { hold, service } = setup();
    const r = unwrap(await hold(SLOT_3));
    const flow = await service.getFlow({ programId: PROGRAM });
    if (flow.kind !== "flow") throw new Error(flow.kind);
    expect(flow.reservation?.id).toBe(r.id);
    expect(flow.choices).toEqual({
      sessionId: FEB,
      city: "Kinshasa",
      campusId: "gombe",
      slotId: SLOT_3,
    });
  });
});

describe("paiement et webhook", () => {
  it("valide le numéro et l'opérateur", async () => {
    const { hold, pay, service } = setup();
    const r = unwrap(await hold());
    expect(await pay(r.id, "0812345678")).toEqual({ ok: false, error: "invalid" });
    expect(
      await service.startPayment({
        reservationId: r.id,
        method: "mobile_money",
        msisdn: "812345678",
        returnUrl: () => "",
      }),
    ).toEqual({ ok: false, error: "invalid" });
  });

  it("une seule Payment pending par réservation (double clic)", async () => {
    const { hold, pay, data } = setup();
    const r = unwrap(await hold());
    const [a, b] = [unwrap(await pay(r.id)), unwrap(await pay(r.id))];
    expect(a.paymentId).toBe(b.paymentId);
    const p = data.payments.get(a.paymentId);
    expect(p?.status).toBe("pending");
    expect(p?.msisdn).toBe("+243812345678");
    expect(p?.amount).toEqual({ amount: 30500, currency: "USD" });
  });

  it("changer de moyen de paiement remplace la demande en attente", async () => {
    const { hold, pay, service, data } = setup();
    const r = unwrap(await hold());
    const mobile = unwrap(await pay(r.id));
    const card = unwrap(
      await service.startPayment({
        reservationId: r.id,
        method: "card",
        returnUrl: (id) => `/retour/${id}`,
      }),
    );
    expect(card.redirectUrl).toMatch(/^\/api\/payments\/mock-checkout\?ref=/);
    expect(data.payments.get(mobile.paymentId)?.status).toBe("expired");
    expect(data.payments.get(card.paymentId)?.status).toBe("pending");
  });

  it("le webhook est signé : sinon 401", async () => {
    const { service } = setup();
    const res = await service.handleWebhook(
      new Request("http://test", {
        method: "POST",
        body: "{}",
        headers: { [SIGNATURE_HEADER]: "t=1,v1=00" },
      }),
    );
    expect(res.status).toBe(401);
  });

  it("idempotent : un webhook rejoué ne crée qu'une inscription et un reçu", async () => {
    const { hold, pay, webhook, data, service } = setup();
    const r = unwrap(await hold());
    const { paymentId } = unwrap(await pay(r.id));
    const first = await webhook(paymentId, "succeeded");
    const second = await webhook(paymentId, "succeeded");
    expect(first.status).toBe(200);
    expect(first.outcome?.outcome).toBe("enrolled");
    expect(second.outcome?.outcome).toBe("noop");

    const mine = [...data.enrollments.values()].filter((e) => e.learnerId === "learner-1");
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({
      status: "pending_assignment",
      receiptNumber: "CALI-2026-04821",
    });
    expect(data.receipts.size).toBe(1);
    expect(data.reservations.get(r.id)?.status).toBe("paid");
    expect(data.notifications.filter((n) => n.learnerId === "learner-1")).toHaveLength(1);

    const status = unwrap(await service.paymentStatus(paymentId));
    expect(status).toMatchObject({ status: "succeeded", enrollmentId: mine[0]?.id });
    // Déjà inscrit : le parcours renvoie vers la confirmation.
    expect(await service.getFlow({ programId: PROGRAM, sessionId: FEB })).toEqual({
      kind: "enrolled",
      enrollmentId: mine[0]?.id,
    });
  });

  it("numéros de reçu séquentiels", async () => {
    const { hold, pay, webhook, as, data } = setup();
    for (const id of ["l1", "l2"]) {
      as(id);
      const r = unwrap(await hold());
      await webhook(unwrap(await pay(r.id)).paymentId, "succeeded");
    }
    expect([...data.receipts.keys()]).toEqual(["CALI-2026-04821", "CALI-2026-04822"]);
  });

  it("paiement refusé : motif gardé, réservation toujours gardée pour réessayer", async () => {
    const { hold, pay, webhook, data } = setup();
    const r = unwrap(await hold());
    const { paymentId } = unwrap(await pay(r.id));
    await webhook(paymentId, "failed", "Solde insuffisant");
    expect(data.payments.get(paymentId)).toMatchObject({
      status: "failed",
      failureReason: "Solde insuffisant",
    });
    expect(data.reservations.get(r.id)?.status).toBe("held");
    const retry = unwrap(await pay(r.id));
    expect(retry.paymentId).not.toBe(paymentId);
  });

  it("paiement réussi après l'expiration, place encore libre : honoré", async () => {
    const { hold, pay, webhook, advance, data } = setup();
    const r = unwrap(await hold());
    const { paymentId } = unwrap(await pay(r.id));
    advance(25);
    const res = await webhook(paymentId, "succeeded");
    expect(res.outcome?.outcome).toBe("enrolled");
    expect(data.reservations.get(r.id)?.status).toBe("paid");
    expect(data.payments.get(paymentId)?.refund).toBeUndefined();
  });

  it("paiement réussi après l'expiration, plus de place : à rembourser", async () => {
    const { hold, pay, webhook, advance, as, data } = setup();
    const r = unwrap(await hold(SLOT_3));
    const { paymentId } = unwrap(await pay(r.id));
    advance(21);
    // Les 3 places sont prises entre-temps.
    for (const id of ["x", "y", "z"]) {
      as(id);
      const other = unwrap(await hold(SLOT_3));
      await webhook(unwrap(await pay(other.id)).paymentId, "succeeded");
    }
    const res = await webhook(paymentId, "succeeded");
    expect(res.outcome?.outcome).toBe("refund");
    expect(data.payments.get(paymentId)).toMatchObject({
      status: "succeeded",
      refund: "to_refund",
    });
    expect([...data.enrollments.values()].some((e) => e.learnerId === "learner-1")).toBe(false);
    expect(data.notifications.find((n) => n.learnerId === "learner-1")?.kind).toBe(
      "refund_pending",
    );
  });
});

describe("affectation", () => {
  it("assignEnrollment : en cours, canal de la classe, notification", async () => {
    const { hold, pay, webhook, service, data, joinClassChannel } = setup();
    const r = unwrap(await hold());
    const { paymentId } = unwrap(await pay(r.id));
    const res = await webhook(paymentId, "succeeded");
    const enrollmentId = res.outcome?.outcome === "enrolled" ? res.outcome.enrollmentId : "";

    const before = await service.getConfirmation(enrollmentId);
    expect(before?.enrollment.status).toBe("pending_assignment");
    expect(before?.channelSlug).toBeNull();

    unwrap(await service.assignEnrollment(enrollmentId, { classId: "3B", roomName: "Boston" }));
    expect(data.enrollments.get(enrollmentId)).toMatchObject({
      status: "en_cours",
      classId: "3B",
      roomName: "Boston",
    });
    expect(joinClassChannel).toHaveBeenCalledWith(
      expect.objectContaining({ learnerId: "learner-1", slug: "classic-level-3-boston" }),
    );
    expect((await service.getConfirmation(enrollmentId))?.channelSlug).toBe(
      "classic-level-3-boston",
    );
    expect(data.notifications.at(-1)?.kind).toBe("enrollment_assigned");
  });

  it("la confirmation et le reçu ne sont visibles que par leur apprenant", async () => {
    const { hold, pay, webhook, service, as } = setup();
    const r = unwrap(await hold());
    const res = await webhook(unwrap(await pay(r.id)).paymentId, "succeeded");
    const id = res.outcome?.outcome === "enrolled" ? res.outcome.enrollmentId : "";
    expect(await service.getReceipt(id)).not.toBeNull();
    as("intrus");
    expect(await service.getConfirmation(id)).toBeNull();
    expect(await service.getReceipt(id)).toBeNull();
  });
});
