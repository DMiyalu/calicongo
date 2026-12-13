/**
 * Opérateurs de mobile money en RDC (docs/06-student-enrollment/PROMPT.md §2 et §5).
 * Les couleurs sont celles des vignettes (carré de 30 px avec l'initiale) ; si le
 * prestataire fournit les logos officiels, ils les remplaceront.
 */

export const OPERATORS = ["mpesa", "orange", "airtel", "afrimoney"] as const;
export type Operator = (typeof OPERATORS)[number];

export interface OperatorInfo {
  name: string;
  /** Réseau mobile (ligne secondaire de la vignette). */
  network: string;
  initial: string;
  /** Classe Tailwind de la vignette (tokens `operator-*` de globals.css). */
  tileClass: string;
  /**
   * Préfixes usuels (2 premiers chiffres après +243). INDICE seulement, jamais bloquant :
   * la portabilité des numéros les rend peu fiables. TODO école : à confirmer.
   */
  prefixHints: readonly string[];
}

export const OPERATOR_INFO: Record<Operator, OperatorInfo> = {
  mpesa: {
    name: "M-Pesa",
    network: "Vodacom",
    initial: "M",
    tileClass: "bg-operator-mpesa",
    prefixHints: ["81", "82", "83"],
  },
  orange: {
    name: "Orange Money",
    network: "Orange",
    initial: "O",
    tileClass: "bg-operator-orange",
    prefixHints: ["84", "85", "89"],
  },
  airtel: {
    name: "Airtel Money",
    network: "Airtel",
    initial: "A",
    tileClass: "bg-operator-airtel",
    prefixHints: ["97", "98", "99"],
  },
  afrimoney: {
    name: "Afrimoney",
    network: "Africell",
    initial: "A",
    tileClass: "bg-operator-afrimoney",
    prefixHints: ["90", "91"],
  },
};

/** Indicatif de la RDC. */
export const COUNTRY_CODE = "+243";

/** 9 chiffres après +243, sans 0 initial. */
export const MSISDN_LOCAL_PATTERN = /^[1-9]\d{8}$/;
