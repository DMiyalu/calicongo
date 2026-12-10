import { z } from "zod";
import { campuses } from "@/content/campuses";
import { paymentMethods, registrationPrograms, registrationSlots } from "@/content/registration";

/** Numéro congolais sans le 0 initial : 9 chiffres, commençant par 8 ou 9. */
export const drcPhone = z
  .string()
  .refine((v) => /^[89]\d{8}$/.test(v.replace(/\s/g, "")), { message: "phone" });

const ids = <T extends { id: string }>(items: readonly T[]) =>
  items.map((i) => i.id) as [T["id"], ...T["id"][]];

/**
 * Les messages d'erreur sont des clés (`registration.errors.<clé>`),
 * traduites à l'affichage.
 */
export const registrationSchema = z
  .object({
    program: z.enum(ids(registrationPrograms)),
    campus: z.enum(campuses.map((c) => c.slug) as [string, ...string[]]),
    slot: z
      .enum(ids(registrationSlots))
      .refine((id) => (registrationSlots.find((s) => s.id === id)?.left ?? 0) > 0, {
        message: "slotFull",
      }),
    firstName: z.string().trim().min(1, { message: "required" }),
    lastName: z.string().trim().min(1, { message: "required" }),
    phone: drcPhone,
    email: z.union([z.literal(""), z.email({ message: "email" })]),
    code: z.string().regex(/^\d{6}$/, { message: "code" }),
    method: z.enum(ids(paymentMethods)),
    payerPhone: z.string(),
  })
  .superRefine((v, ctx) => {
    const kind = paymentMethods.find((m) => m.id === v.method)?.kind;
    if (kind === "mobile" && !/^[89]\d{8}$/.test(v.payerPhone.replace(/\s/g, ""))) {
      ctx.addIssue({ code: "custom", path: ["payerPhone"], message: "phone" });
    }
  });

export type RegistrationValues = z.infer<typeof registrationSchema>;

export const registrationSteps: (keyof RegistrationValues)[][] = [
  ["program"],
  ["campus", "slot"],
  ["firstName", "lastName", "phone", "email", "code"],
  ["method", "payerPhone"],
];

export const registrationDefaults: RegistrationValues = {
  program: "classic",
  campus: "gombe",
  slot: "h6",
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  code: "",
  method: "mpesa",
  payerPhone: "",
};
