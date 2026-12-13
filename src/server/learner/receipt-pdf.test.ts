import { describe, expect, it } from "vitest";
import { receiptPdf } from "./receipt-pdf";

describe("reçu PDF", () => {
  const pdf = new TextDecoder().decode(
    receiptPdf({
      title: "Reçu n° CALI-2026-04821",
      subtitle: "CALI Classic English · Level 3",
      lines: [{ label: "Campus", value: "Gombe (Kinshasa)" }],
      total: { label: "Total", value: "305 $" },
      footer: "Paiement unique, en dollars américains.",
    }),
  );

  it("est un PDF ASCII complet, accents échappés en WinAnsi", () => {
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdf).toContain("(Re\\347u n\\260 CALI-2026-04821)");
    expect(pdf).toContain("(Gombe \\(Kinshasa\\))");
    expect(/^[\x00-\x7f]*$/.test(pdf)).toBe(true);
  });

  it("table xref : chaque offset pointe sur son objet", () => {
    const start = Number(/startxref\n(\d+)/.exec(pdf)?.[1]);
    const rows = pdf.slice(start).split("\n").slice(3, 9);
    rows.forEach((row, i) => {
      const offset = Number(row.slice(0, 10));
      expect(pdf.slice(offset, offset + 7)).toBe(`${i + 1} 0 obj`);
    });
  });
});
