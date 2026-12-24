import { describe, expect, it } from "vitest";
import { computeIsOutOfRange, normalizeBiomarkerName } from "../src/index.js";

describe("biomarker normalization and reference range checks", () => {
  it("normalizes Brazilian lab aliases for TSH and Vitamin D", () => {
    expect(normalizeBiomarkerName("TSH Ultra-sensível")).toMatchObject({
      biomarkerCode: "TSH",
      biomarkerStandardName: "TSH"
    });
    expect(normalizeBiomarkerName("Hormônio Tireoestimulante (TSH)")).toMatchObject({
      biomarkerCode: "TSH",
      biomarkerStandardName: "TSH"
    });
    expect(normalizeBiomarkerName("25-Hidroxivitamina D")).toMatchObject({
      biomarkerCode: "VITAMINA_D",
      biomarkerStandardName: "Vitamina D (25-OH)"
    });
  });

  it("creates deterministic fallback code for unknown custom biomarkers", () => {
    const custom = normalizeBiomarkerName("Marcador Especial XYZ");
    expect(custom.biomarkerCode).toBe("MARCADOR_ESPECIAL_XYZ");
    expect(custom.biomarkerStandardName).toBe("Marcador Especial XYZ");
  });

  it("computes out-of-range accurately against refMin and refMax", () => {
    expect(computeIsOutOfRange(5.4, 0.7, 4.5)).toBe(true);
    expect(computeIsOutOfRange(0.3, 0.7, 4.5)).toBe(true);
    expect(computeIsOutOfRange(2.4, 0.7, 4.5)).toBe(false);
    expect(computeIsOutOfRange(null, 0.7, 4.5)).toBe(false);
  });
});
