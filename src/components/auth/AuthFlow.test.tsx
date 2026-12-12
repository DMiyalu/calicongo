import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import messages from "../../../messages/fr.json";
import { AuthFlow, type AuthMode } from "./AuthFlow";

const actions = vi.hoisted(() => ({
  requestCode: vi.fn(),
  verifyLoginCode: vi.fn(),
  verifySignupCode: vi.fn(),
  completeSignup: vi.fn(),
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
    <a href={String(href)} {...props}>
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

async function goToOtp(mode: AuthMode) {
  actions.requestCode.mockResolvedValue({ ok: true, resendIn: 45 });
  renderFlow(mode);
  if (mode === "signup") fireEvent.click(screen.getByRole("radio", { name: /Apprenant/ }));
  fireEvent.change(phoneInput(), { target: { value: "812345678" } });
  await clickAndSettle(sendButton());
  return screen.getByLabelText("Code de vérification à 6 chiffres");
}

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(cleanup);

describe("champ numéro", () => {
  it("refuse les lettres et les espaces", () => {
    renderFlow("login");
    fireEvent.change(phoneInput(), { target: { value: "81a 2-3 4" } });
    expect(phoneInput()).toHaveValue("81234");
  });

  it("ne garde que les chiffres d'un numéro collé, sans l'indicatif", () => {
    renderFlow("login");
    paste(phoneInput(), "+243 81 234 5678");
    expect(phoneInput()).toHaveValue("812345678");
  });

  it("annonce un numéro incomplet après la perte du focus", () => {
    renderFlow("login");
    fireEvent.change(phoneInput(), { target: { value: "81234" } });
    fireEvent.blur(phoneInput());
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Numéro incomplet : 9 chiffres attendus après +243.",
    );
  });

  it("changer de pays vide le numéro et change la longueur attendue", () => {
    renderFlow("login");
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
    renderFlow("login");
    expect(sendButton()).toBeDisabled();
    fireEvent.change(phoneInput(), { target: { value: "8123" } });
    expect(sendButton()).toBeDisabled();
    fireEvent.change(phoneInput(), { target: { value: "812345678" } });
    expect(sendButton()).toBeEnabled();
  });

  it("reste désactivé tant que l'e-mail est invalide", () => {
    renderFlow("login");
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
    fireEvent.click(screen.getByRole("radio", { name: /Formateur/ }));
    expect(sendButton()).toBeEnabled();
  });

  it("affiche l'erreur de format renvoyée par le serveur, sans bloquer les essais suivants", async () => {
    actions.requestCode.mockResolvedValueOnce({ error: "phone" });
    renderFlow("login");
    fireEvent.change(phoneInput(), { target: { value: "812345678" } });
    await clickAndSettle(sendButton());
    expect(screen.getByText("Numéro invalide pour ce pays.")).toBeInTheDocument();
    actions.requestCode.mockResolvedValueOnce({ ok: true, resendIn: 45 });
    await clickAndSettle(sendButton());
    expect(screen.getByLabelText("Code de vérification à 6 chiffres")).toBeInTheDocument();
  });

  it("la connexion ne demande pas de profil et propose « Rester connecté »", () => {
    renderFlow("login");
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: /Rester connecté/ })).toBeChecked();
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

  it("revient à l'identifiant et vide le code avec « Modifier le numéro »", async () => {
    const code = await goToOtp("login");
    fireEvent.change(code, { target: { value: "123" } });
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

  it("étape 2 : post-nom facultatif, date impossible refusée", async () => {
    const code = await goToOtp("signup");
    actions.verifySignupCode.mockResolvedValueOnce({ ok: true });
    fireEvent.change(code, { target: { value: "222222" } });
    await clickAndSettle(screen.getByRole("button", { name: /Vérifier et continuer/ }));

    const submit = screen.getByRole("button", { name: /Créer mon compte/ });
    const select = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });

    fireEvent.change(screen.getByLabelText("Prénom"), { target: { value: "Grâce" } });
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Mbuyi" } });
    select("Commune de résidence", "Gombe");
    select("Jour", "31");
    select("Mois", "2");
    select("Année", "2000");
    expect(screen.getByRole("alert")).toHaveTextContent("Cette date n’existe pas");
    expect(submit).toBeDisabled();

    select("Jour", "28");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(submit).toBeEnabled();
  });
});
