/**
 * Reçu en PDF d'une page, sans dépendance (Helvetica, encodage WinAnsi). Sert la démo ; le
 * vrai backend fournira son propre fichier, comme pour le bulletin (octets ou URL signée).
 */

/** Caractères hors Latin-1 courants en français, vers leur code WinAnsi. */
const WIN_ANSI: Record<string, number> = {
  "’": 0x92,
  "‘": 0x91,
  "“": 0x93,
  "”": 0x94,
  "–": 0x96,
  "—": 0x97,
  "•": 0x95,
  "€": 0x80,
  " ": 0x20,
  " ": 0x20,
};

/** Chaîne PDF littérale : ASCII imprimable tel quel, le reste en octal WinAnsi. */
function pdfString(text: string): string {
  let out = "(";
  for (const ch of text) {
    const code = WIN_ANSI[ch] ?? ch.codePointAt(0) ?? 63;
    if (ch === "(" || ch === ")" || ch === "\\") out += `\\${ch}`;
    else if (code >= 32 && code < 127) out += ch;
    else if (code < 256) out += `\\${code.toString(8).padStart(3, "0")}`;
    else out += "?";
  }
  return `${out})`;
}

export interface ReceiptLine {
  label: string;
  value: string;
}

/** PDF A4 : titre, numéro, lignes « libellé : valeur », total et mention de bas de page. */
export function receiptPdf(input: {
  title: string;
  subtitle: string;
  lines: ReceiptLine[];
  total: ReceiptLine;
  footer: string;
}): Uint8Array {
  const ops: string[] = [];
  const text = (x: number, y: number, size: number, bold: boolean, value: string) =>
    ops.push(`BT /${bold ? "F2" : "F1"} ${size} Tf ${x} ${y} Td ${pdfString(value)} Tj ET`);

  text(56, 770, 20, true, input.title);
  text(56, 748, 11, false, input.subtitle);
  ops.push("0.88 0.89 0.93 RG 1 w 56 730 m 539 730 l S");
  let y = 700;
  for (const line of input.lines) {
    text(56, y, 11, false, line.label);
    text(220, y, 11, true, line.value);
    y -= 22;
  }
  ops.push(`56 ${y + 6} m 539 ${y + 6} l S`);
  y -= 18;
  text(56, y, 13, true, input.total.label);
  text(220, y, 13, true, input.total.value);
  text(56, 80, 9, false, input.footer);

  const stream = ops.join("\n");
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 4 0 R/F2 5 0 R>>>>/Contents 6 0 R>>",
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>",
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>",
    `<</Length ${stream.length}>>\nstream\n${stream}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`;
  // Tout est ASCII (les autres caractères sont échappés) : un octet par caractère.
  return new TextEncoder().encode(pdf);
}
