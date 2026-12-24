export interface BiomarkerCatalogEntry {
  code: string;
  standardName: string;
  defaultUnit: string;
  aliases: string[];
}

export const BIOMARKER_CATALOG: readonly BiomarkerCatalogEntry[] = [
  {
    code: "TSH",
    standardName: "TSH",
    defaultUnit: "µUI/mL",
    aliases: [
      "tsh",
      "tsh ultra-sensivel",
      "tsh ultrassensivel",
      "hormonio tireoestimulante",
      "hormonio tireoestimulante (tsh)",
      "tireotrofina"
    ]
  },
  {
    code: "T4_LIVRE",
    standardName: "T4 Livre",
    defaultUnit: "ng/dL",
    aliases: ["t4 livre", "tiroxina livre", "ft4", "t4l", "tiroxina (t4) livre"]
  },
  {
    code: "VITAMINA_D",
    standardName: "Vitamina D (25-OH)",
    defaultUnit: "ng/mL",
    aliases: ["vitamina d", "25-hidroxivitamina d", "25 oh vitamina d", "vitamina d 25-oh", "calcidiol"]
  },
  {
    code: "VITAMINA_B12",
    standardName: "Vitamina B12",
    defaultUnit: "pg/mL",
    aliases: ["vitamina b12", "cobalamina", "cianocobalamina", "b12"]
  },
  {
    code: "FERRITINA",
    standardName: "Ferritina",
    defaultUnit: "ng/mL",
    aliases: ["ferritina", "ferritina serica"]
  },
  {
    code: "FERRO_SERICO",
    standardName: "Ferro Sérico",
    defaultUnit: "µg/dL",
    aliases: ["ferro serico", "ferro"]
  },
  {
    code: "HEMOGLOBINA",
    standardName: "Hemoglobina",
    defaultUnit: "g/dL",
    aliases: ["hemoglobina", "hb", "hgb"]
  },
  {
    code: "HEMATOCRITO",
    standardName: "Hematócrito",
    defaultUnit: "%",
    aliases: ["hematocrito", "ht", "hct"]
  },
  {
    code: "LEUCOCITOS",
    standardName: "Leucócitos",
    defaultUnit: "/mm³",
    aliases: ["leucocitos", "globulos brancos", "wbc"]
  },
  {
    code: "PLAQUETAS",
    standardName: "Plaquetas",
    defaultUnit: "/mm³",
    aliases: ["plaquetas", "contagem de plaquetas", "plt"]
  },
  {
    code: "GLICOSE",
    standardName: "Glicose em Jejum",
    defaultUnit: "mg/dL",
    aliases: ["glicose", "glicemia", "glicemia de jejum", "glicose em jejum"]
  },
  {
    code: "HBA1C",
    standardName: "Hemoglobina Glicada (HbA1c)",
    defaultUnit: "%",
    aliases: ["hba1c", "hemoglobina glicada", "a1c", "hemoglobina glicosilada"]
  },
  {
    code: "INSULINA",
    standardName: "Insulina",
    defaultUnit: "µUI/mL",
    aliases: ["insulina", "insulina basal", "insulina de jejum"]
  },
  {
    code: "COLESTEROL_TOTAL",
    standardName: "Colesterol Total",
    defaultUnit: "mg/dL",
    aliases: ["colesterol total", "colesterol"]
  },
  {
    code: "LDL",
    standardName: "Colesterol LDL",
    defaultUnit: "mg/dL",
    aliases: ["ldl", "colesterol ldl", "ldl-c", "ldl colesterol"]
  },
  {
    code: "HDL",
    standardName: "Colesterol HDL",
    defaultUnit: "mg/dL",
    aliases: ["hdl", "colesterol hdl", "hdl-c", "hdl colesterol"]
  },
  {
    code: "TRIGLICERIDEOS",
    standardName: "Triglicerídeos",
    defaultUnit: "mg/dL",
    aliases: ["triglicerideos", "triglicerides", "tg"]
  },
  {
    code: "CREATININA",
    standardName: "Creatinina",
    defaultUnit: "mg/dL",
    aliases: ["creatinina", "creatinina serica"]
  },
  {
    code: "UREIA",
    standardName: "Ureia",
    defaultUnit: "mg/dL",
    aliases: ["ureia", "ureia serica"]
  },
  {
    code: "TGO_AST",
    standardName: "TGO (AST)",
    defaultUnit: "U/L",
    aliases: ["tgo", "ast", "tgo (ast)", "aspartato aminotransferase", "transaminase oxalacetica"]
  },
  {
    code: "TGP_ALT",
    standardName: "TGP (ALT)",
    defaultUnit: "U/L",
    aliases: ["tgp", "alt", "tgp (alt)", "alanina aminotransferase", "transaminase piruvica"]
  },
  {
    code: "PCR",
    standardName: "Proteína C Reativa (PCR)",
    defaultUnit: "mg/L",
    aliases: ["pcr", "proteina c reativa", "pcr ultrassensivel", "pcr quantitativa"]
  },
  {
    code: "CALCIO",
    standardName: "Cálcio Total",
    defaultUnit: "mg/dL",
    aliases: ["calcio", "calcio total", "calcio serico"]
  },
  {
    code: "ZINCO",
    standardName: "Zinco",
    defaultUnit: "µg/dL",
    aliases: ["zinco", "zinco serico"]
  },
  {
    code: "ACIDO_URICO",
    standardName: "Ácido Úrico",
    defaultUnit: "mg/dL",
    aliases: ["acido urico", "urato"]
  },
  {
    code: "SODIO",
    standardName: "Sódio",
    defaultUnit: "mEq/L",
    aliases: ["sodio", "na"]
  },
  {
    code: "POTASSIO",
    standardName: "Potássio",
    defaultUnit: "mEq/L",
    aliases: ["potassio", "k"]
  },
  {
    code: "BILIRRUBINA_TOTAL",
    standardName: "Bilirrubina Total",
    defaultUnit: "mg/dL",
    aliases: ["bilirrubina total", "bilirrubinas totais"]
  },
  {
    code: "IGE_TOTAL",
    standardName: "IgE Total",
    defaultUnit: "UI/mL",
    aliases: ["ige total", "imunoglobulina e", "ige"]
  },
  {
    code: "CORTISOL",
    standardName: "Cortisol Basal",
    defaultUnit: "µg/dL",
    aliases: ["cortisol", "cortisol basal", "cortisol matinal"]
  }
];

function stripAccents(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s()-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeBiomarkerName(rawName: string): {
  biomarkerCode: string;
  biomarkerStandardName: string;
  defaultUnit?: string;
} {
  const normalized = stripAccents(rawName);
  for (const entry of BIOMARKER_CATALOG) {
    if (
      stripAccents(entry.standardName) === normalized ||
      entry.aliases.some((alias) => stripAccents(alias) === normalized)
    ) {
      return {
        biomarkerCode: entry.code,
        biomarkerStandardName: entry.standardName,
        defaultUnit: entry.defaultUnit
      };
    }
  }

  for (const entry of BIOMARKER_CATALOG) {
    if (
      entry.aliases.some(
        (alias) => alias.length >= 4 && normalized.includes(stripAccents(alias))
      )
    ) {
      return {
        biomarkerCode: entry.code,
        biomarkerStandardName: entry.standardName,
        defaultUnit: entry.defaultUnit
      };
    }
  }

  const fallbackCode = normalized
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .toUpperCase()
    .slice(0, 40) || "CUSTOM";

  return {
    biomarkerCode: fallbackCode,
    biomarkerStandardName: rawName.trim()
  };
}

export function computeIsOutOfRange(
  valueNumeric: number | null | undefined,
  refMin: number | null | undefined,
  refMax: number | null | undefined
): boolean {
  if (typeof valueNumeric !== "number" || Number.isNaN(valueNumeric)) {
    return false;
  }
  if (typeof refMin === "number" && !Number.isNaN(refMin) && valueNumeric < refMin) {
    return true;
  }
  if (typeof refMax === "number" && !Number.isNaN(refMax) && valueNumeric > refMax) {
    return true;
  }
  return false;
}
