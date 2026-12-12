import { z } from "zod";
import { campuses } from "@/content/campuses";
import { paymentMethods, registrationPrograms, registrationSlots } from "@/content/registration";

/** Numéro congolais sans le 0 initial : 9 chiffres, commençant par 8 ou 9. */
const drcPhone = /^[89]\d{8}$/;

const ids = <T extends { id: string }>(items: readonly T[]) =>
  items.map((i) => i.id) as [T["id"], ...T["id"][]];

/**
 * Les messages d'erreur sont des clés (`registration.errors.<clé>`),
 * traduites à l'affichage.
 */
export const registrationSchema = z
  .strictObject({
    program: z.enum(ids(registrationPrograms)),
    campus: z.enum(campuses.map((c) => c.slug) as [string, ...string[]]),
    slot: z
      .enum(ids(registrationSlots))
      .refine((id) => (registrationSlots.find((s) => s.id === id)?.left ?? 0) > 0, {
        message: "slotFull",
      }),
    method: z.enum(ids(paymentMethods)),
    payerPhone: z.string().max(20),
  })
  .superRefine((v, ctx) => {
    const kind = paymentMethods.find((m) => m.id === v.method)?.kind;
    if (kind === "mobile" && !drcPhone.test(v.payerPhone.replace(/\s/g, ""))) {
      ctx.addIssue({ code: "custom", path: ["payerPhone"], message: "phone" });
    }
  });

export type RegistrationValues = z.infer<typeof registrationSchema>;

export const registrationSteps: (keyof RegistrationValues)[][] = [
  ["program"],
  ["campus", "slot"],
  ["method", "payerPhone"],
];

export const registrationDefaults: RegistrationValues = {
  program: "classic",
  campus: "gombe",
  slot: "h6",
  method: "mpesa",
  payerPhone: "",
};
