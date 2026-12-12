import { z } from "zod";
import { roles } from "@/lib/session";

// eslint-disable-next-line security/detect-unsafe-regex -- motif ancré, longueur bornée, sans quantificateurs imbriqués
const phonePattern = /^(\+?243|0)?[89]\d{8}$/;

/** Téléphone congolais (+243…, 0…, ou 9 chiffres) ou adresse e-mail. */
export const identifierSchema = z.string().refine(
  (v) => {
    const compact = v.replace(/[\s.-]/g, "");
    return phonePattern.test(compact) || z.email().safeParse(v.trim()).success;
  },
  { message: "identifier" },
);

/** Messages d'erreur = clés de `login.errors`. */
export const loginSchema = z
  .object({
    role: z.enum(roles),
    method: z.enum(["otp", "password"]),
    identifier: identifierSchema,
    password: z.string(),
    code: z.string(),
    remember: z.boolean(),
    next: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.method === "password" && v.password.length < 6) {
      ctx.addIssue({ code: "custom", path: ["password"], message: "password" });
    }
  });

export type LoginValues = z.infer<typeof loginSchema>;

export const loginDefaults: LoginValues = {
  role: "apprenant",
  method: "otp",
  identifier: "",
  password: "",
  code: "",
  remember: true,
  next: "",
};
