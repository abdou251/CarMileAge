import { describe, expect, it } from "vitest";
import { calculerStatut, today } from "../src/utils";

const piece = { id: "p", intervalleKm: 1000, intervalleMois: 0 };
const statut = (kmActuel, r = { km: 0, date: today() }) =>
  calculerStatut(piece, r ? { p: r } : {}, kmActuel).statut;

describe("calculerStatut", () => {
  it("est inconnu sans remplacement", () => expect(statut(5000, null)).toBe("inconnu"));
  it("passe de ok à bientôt (80 %) puis urgent (100 %)", () => {
    expect(statut(799)).toBe("ok");
    expect(statut(800)).toBe("bientot");
    expect(statut(1000)).toBe("urgent");
  });
  it("tient compte de la durée", () => {
    const p = { id: "p", intervalleKm: 0, intervalleMois: 12 };
    expect(calculerStatut(p, { p: { km: 0, date: "2000-01-01" } }, 0).statut).toBe("urgent");
  });
});
