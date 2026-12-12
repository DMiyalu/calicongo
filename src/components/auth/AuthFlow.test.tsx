import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../../messages/fr.json";
import { AuthFlow, type AuthMode } from "./AuthFlow";

const actions = vi.hoisted(() => ({
  requestLoginCode: vi.fn(),
  requestSignupCode: vi.fn(),
  verifyLoginCode: vi.fn(),
  verifySignupCode: vi.fn(),
  completeSignup: vi.fn(),
  recoverIdentifier: vi.fn(),
}));

vi.mock("@/lib/actions/auth", () => actions);
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("next/image", () => ({
  default: ({
    unoptimized: _u,
    alt,
    ...props
  }: ComponentProps<"img"> & { unoptimized?: boolean }) => (
    // eslint-disable-next-line @next/next/no-img-element -- simple doublure de test
    <img alt={alt} {...props} />
  ),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...props }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...props}>
      {children}
    </a>
  ),
}));

function renderFlow(mode: AuthMode) {
  return render(
    <NextIntlClientProvider locale="fr" messages={messages}>
      <AuthFlow mode={mode} />
    </NextIntlClientProvider>,
  );
}

const phoneInput = () => screen.getByLabelText("Suite du numéro, chiffres uniquement");
const sendButton = () => screen.getByRole("button", { name: /Recevoir mon code/ });

/** Clic puis attente de l'action serveur (simulée) et de la transition React. */
async function clickAndSettle(element: Element) {
  await act(async () => {
    fireEvent.click(element);
    await Promise.resolve();
  });
}

function paste(element: Element, text: string) {
  fireEvent.paste(element, { clipboardData: { getData: () => text } });
}

const idInput = () => screen.getByLabelText("Identifiant CALI");

/** Création de compte avec le profil « Apprenant » déjà choisi. */
function renderSignup() {
  renderFlow("signup");
  fireEvent.click(screen.getByRole("radio", { name: /Apprenant/ }));
}

async function goToOtp(mode: AuthMode) {
  actions.requestLoginCode.mockResolvedValue({ ok: true, resendIn: 60 });
  actions.requestSignupCode.mockResolvedValue({ ok: true, resendIn: 60 });
  if (mode === "signup") {
    renderSignup();
    fireEvent.change(phoneInput(), { target: { value: "812345678" } });
  } else {
    renderFlow("login");
    fireEvent.change(idInput(), { target: { value: "ce27-00042" } });
  }
  await clickAndSettle(sendButton());
  return screen.getByLabelText("Code de vérification à 6 chiffres");
}

async function verifySignup(result: object) {
  const code = await goToOtp("signup");
  actions.verifySignupCode.mockResolvedValueOnce(result);
  fireEvent.change(code, { target: { value: "222222" } });
  await clickAndSettle(screen.getByRole("button", { name: /Vérifier et continuer/ }));
}

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("champ numéro (création de compte)", () => {
  it("refuse les lettres et les espaces", () => {
    renderSignup();
    fireEvent.change(phoneInput(), { target: { value: "81a 2-3 4" } });
    expect(phoneInput()).toHaveValue("81234");
  });

  it("ne garde que les chiffres d'un numéro collé, sans l'indicatif", () => {
    renderSignup();
    paste(phoneInput(), "+243 81 234 5678");
    expect(phoneInput()).toHaveValue("812345678");
  });

  it("annonce un numéro incomplet après la perte du focus", () => {
    renderSignup();
    fireEvent.change(phoneInput(), { target: { value: "81234" } });
    fireEvent.blur(phoneInput());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Numéro incomplet : 9 chiffres attendus après +243.",
    );
  });

  it("changer de pays vide le numéro et change la longueur attendue", () => {
    renderSignup();
    fireEvent.change(phoneInput(), { target: { value: "812345678" } });
    expect(phoneInput()).toHaveAttribute("maxLength", "9");

    fireEvent.click(screen.getByRole("button", { name: /Indicatif du pays/ }));
    fireEvent.click(screen.getByRole("option", { name: /Royaume-Uni/ }));

    expect(phoneInput()).toHaveValue("");
    expect(phoneInput()).toHaveAttribute("maxLength", "10");
    expect(phoneInput()).toHaveAttribute("placeholder", "7400123456");
  });
});

describe("bouton « Recevoir mon code »", () => {
  it("reste désactivé tant que le numéro est invalide", () => {
    renderSignup();
    expect(sendButton()).toBeDisabled();
    fireEvent.change(phoneInput(), { target: { value: "8123" } });
    expect(sendButton()).toBeDisabled();
    fireEvent.change(phoneInput(), { target: { value: "812345678" } });
    expect(sendButton()).toBeEnabled();
  });

  it("reste désactivé tant que l'e-mail est invalide", () => {
    renderSignup();
    fireEvent.mouseDown(screen.getByRole("tab", { name: /E-mail/ }));
    const email = screen.getByLabelText("Adresse e-mail");
    fireEvent.change(email, { target: { value: "jean@cali" } });
    expect(sendButton()).toBeDisabled();
    fireEvent.blur(email);
    expect(screen.getByRole("alert")).toHaveTextContent("n’est pas valide");
    fireEvent.change(email, { target: { value: " jean@cali.cd " } });
    expect(sendButton()).toBeEnabled();
  });

  it("à la création, reste désactivé tant qu'aucun profil n'est choisi", () => {
    renderFlow("signup");
    fireEvent.change(phoneInput(), { target: { value: "812345678" } });
    expect(sendButton()).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: /Apprenant/ }));
    expect(sendButton()).toBeEnabled();
  });

  it("formateur et entreprise ne peuvent pas encore s'inscrire", () => {
    renderFlow("signup");
    expect(screen.getByRole("radio", { name: /Formateur/ })).toBeDisabled();
    expect(screen.getByRole("radio", { name: /Entreprise/ })).toBeDisabled();
    expect(screen.getAllByText("Bientôt disponible")).toHaveLength(2);
  });

  it("affiche l'erreur de format renvoyée par le serveur, sans bloquer les essais suivants", async () => {
    actions.requestSignupCode.mockResolvedValueOnce({ error: "phone" });
    renderSignup();
    fireEvent.change(phoneInput(), { target: { value: "812345678" } });
    await clickAndSettle(sendButton());
    expect(screen.getByText("Numéro invalide pour ce pays.")).toBeInTheDocument();
    actions.requestSignupCode.mockResolvedValueOnce({ ok: true, resendIn: 60 });
    await clickAndSettle(sendButton());
    expect(screen.getByLabelText("Code de vérification à 6 chiffres")).toBeInTheDocument();
  });

  it("annonce le délai à attendre après trop de demandes", async () => {
    actions.requestLoginCode.mockResolvedValueOnce({ error: "tooMany", retryAfter: 150 });
    renderFlow("login");
    fireEvent.change(idInput(), { target: { value: "CE27-00042" } });
    await clickAndSettle(sendButton());
    expect(screen.getByRole("alert")).toHaveTextContent("Réessayez dans 3 min.");
  });
});

describe("connexion par identifiant CALI", () => {
  it("un seul champ, sans profil ni canal, avec « Rester connecté »", () => {
    renderFlow("login");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Rester connecté/ })).toBeChecked();
  });

  it("accepte minuscules et tiret oublié, refuse un autre format", () => {
    renderFlow("login");
    fireEvent.change(idInput(), { target: { value: "+243812345678" } });
    fireEvent.blur(idInput());
    expect(sendButton()).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Format attendu : CE27-00042.");
    fireEvent.change(idInput(), { target: { value: "ce2700042" } });
    expect(sendButton()).toBeEnabled();
  });

  it("après l'envoi, un texte neutre : rien n'indique si le compte existe", async () => {
    await goToOtp("login");
    expect(actions.requestLoginCode).toHaveBeenCalledWith("ce27-00042", true);
    expect(screen.getByText(/Si le compte/)).toHaveTextContent("CE27-00042");
  });

  it("identifiant oublié : contact, puis message neutre", async () => {
    actions.recoverIdentifier.mockResolvedValueOnce({ ok: true });
    renderFlow("login");
    fireEvent.click(screen.getByRole("button", { name: "Identifiant oublié ?" }));
    fireEvent.change(phoneInput(), { target: { value: "812345678" } });
    await clickAndSettle(screen.getByRole("button", { name: /Recevoir mon identifiant/ }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Si un compte correspond à +243 812345678",
    );
    fireEvent.click(screen.getByRole("button", { name: /Retour à la connexion/ }));
    expect(idInput()).toBeInTheDocument();
  });
});

describe("code à 6 chiffres", () => {
  it("n'accepte que des chiffres, 6 au plus", async () => {
    const code = await goToOtp("login");
    fireEvent.change(code, { target: { value: "12a3 4" } });
    expect(code).toHaveValue("1234");
    fireEvent.change(code, { target: { value: "123456789" } });
    expect(code).toHaveValue("123456");
  });

  it("accepte le collage d'un code complet", async () => {
    const code = await goToOtp("login");
    const submit = screen.getByRole("button", { name: /Se connecter/ });
    expect(submit).toBeDisabled();
    paste(code, "Votre code : 482 913");
    expect(code).toHaveValue("482913");
    expect(submit).toBeEnabled();
  });

  it("revient à l'identifiant avec « Modifier l'identifiant »", async () => {
    await goToOtp("login");
    fireEvent.click(screen.getByRole("button", { name: /Modifier l’identifiant/ }));
    expect(idInput()).toHaveValue("ce27-00042");
  });

  it("revient au numéro avec « Modifier le numéro » (création)", async () => {
    await goToOtp("signup");
    fireEvent.click(screen.getByRole("button", { name: /Modifier le numéro/ }));
    expect(phoneInput()).toHaveValue("812345678");
  });
});

describe("création de compte", () => {
  it("ne passe à l'étape 2 qu'après un code valide", async () => {
    const code = await goToOtp("signup");
    actions.verifySignupCode.mockResolvedValueOnce({ error: "code" });
    fireEvent.change(code, { target: { value: "111111" } });
    await clickAndSettle(screen.getByRole("button", { name: /Vérifier et continuer/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Code incorrect");
    expect(screen.queryByText("Faisons connaissance")).not.toBeInTheDocument();

    actions.verifySignupCode.mockResolvedValueOnce({ ok: true });
    fireEvent.change(code, { target: { value: "222222" } });
    await clickAndSettle(screen.getByRole("button", { name: /Vérifier et continuer/ }));
    expect(screen.getByRole("heading", { name: "Faisons connaissance" })).toBeInTheDocument();
  });

  it("contact déjà inscrit : identifiant proposé et lien vers la connexion", async () => {
    await verifySignup({ ok: true, existing: "CE27-00042" });
    expect(screen.getByRole("heading", { name: "Vous avez déjà un compte" })).toBeInTheDocument();
    expect(screen.getByText("CE27-00042")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Se connecter avec cet identifiant/ })).toHaveAttribute(
      "href",
      expect.stringContaining("CE27-00042"),
    );
  });

  function fillInfo() {
    const select = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    fireEvent.change(screen.getByLabelText("Prénom"), { target: { value: "Grâce" } });
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Mbuyi" } });
    select("Commune de résidence", "Gombe");
    select("Jour", "28");
    select("Mois", "2");
    select("Année", "2000");
    return { select, submit: screen.getByRole("button", { name: /Créer mon compte/ }) };
  }

  it("étape 2 : post-nom facultatif, date impossible refusée", async () => {
    await verifySignup({ ok: true });
    const { select, submit } = fillInfo();
    select("Jour", "31");
    expect(screen.getByRole("alert")).toHaveTextContent("Cette date n’existe pas");
    expect(submit).toBeDisabled();

    select("Jour", "28");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(submit).toBeEnabled();
  });

  it("compte créé : l'identifiant CALI s'affiche avant d'entrer dans l'espace", async () => {
    await verifySignup({ ok: true });
    const { submit } = fillInfo();
    actions.completeSignup.mockResolvedValueOnce({
      ok: true,
      identifier: "CE27-00043",
      href: "/apprenant",
    });
    await act(async () => {
      fireEvent.click(submit);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByRole("heading", { name: "Votre compte est créé" })).toBeInTheDocument();
    expect(screen.getByText("CE27-00043")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Accéder à mon espace/ })).toHaveAttribute(
      "href",
      "/apprenant",
    );
  });
});
