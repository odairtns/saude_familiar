export const BLOOD_TYPES = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
  "Não informado"
] as const;

export type BloodType = (typeof BLOOD_TYPES)[number];

export const RELATIONSHIPS = [
  "Titular (Eu)",
  "Filho(a)",
  "Cônjuge / Parceiro(a)",
  "Pai",
  "Mãe",
  "Irmão(ã)",
  "Avô/Avó",
  "Neto(a)",
  "Outro"
] as const;

export const SEX_OPTIONS = [
  "Feminino",
  "Masculino",
  "Outro",
  "Prefiro não informar"
] as const;

export const BIRTH_TYPES = [
  { value: "normal", label: "Normal" },
  { value: "cesarea", label: "Cesárea" },
  { value: "forceps", label: "Fórceps" },
  { value: "outro", label: "Outro" }
] as const;

export const MEDICAL_SPECIALTIES = [
  "Pediatra",
  "Endocrinologista",
  "Hematologista",
  "Otorrinolaringologista",
  "Clínico Geral",
  "Cardiologista",
  "Neurologista",
  "Neuropediatra",
  "Oftalmologista",
  "Dermatologista",
  "Ortopedista",
  "Ginecologista / Obstetra",
  "Pneumologista",
  "Gastroenterologista",
  "Psiquiatra",
  "Geneticista",
  "Alergista / Imunologista",
  "Urologista",
  "Outra"
] as const;

export const THERAPY_SPECIALTIES = [
  "Fisioterapia",
  "Fonoaudiologia",
  "Terapia Ocupacional (TO)",
  "Psicologia",
  "Nutrição",
  "Psicopedagogia",
  "Musicoterapia",
  "Equoterapia",
  "Outra"
] as const;

export const DENTAL_SPECIALTIES = [
  "Dentista Clínico Geral",
  "Odontopediatra",
  "Ortodontista",
  "Endodontista",
  "Periodontista",
  "Cirurgião Bucomaxilofacial",
  "Implantodontista",
  "Outra"
] as const;

export const REGISTRY_TYPES = [
  "CRM",
  "CRP",
  "CREFITO",
  "CRFa",
  "CRN",
  "CRO",
  "Outro"
] as const;

export interface ExamTypeOption {
  code: string;
  label: string;
  defaultCategory: "lab" | "imaging" | "clinical_report";
}

export const EXAM_TYPES: readonly ExamTypeOption[] = [
  { code: "PAINEL_MULTIPLO", label: "Painel / Múltiplos Exames (Opcional)", defaultCategory: "lab" },
  { code: "HEMOGRAMA_COMPLETO", label: "Hemograma Completo", defaultCategory: "lab" },
  { code: "PERFIL_TIREOIDIANO", label: "Perfil Tireoidiano (TSH / T4 Livre)", defaultCategory: "lab" },
  { code: "PERFIL_LIPIDICO", label: "Perfil Lipídico", defaultCategory: "lab" },
  { code: "GLICEMIA_HBA1C", label: "Glicemia / HbA1c", defaultCategory: "lab" },
  { code: "VITAMINAS_FERRO", label: "Vitaminas e Ferro (Vit D, B12, Ferritina)", defaultCategory: "lab" },
  { code: "FUNCAO_RENAL_HEPATICA", label: "Função Renal e Hepática", defaultCategory: "lab" },
  { code: "URINA_FEZES", label: "Urina / Fezes", defaultCategory: "lab" },
  { code: "RAIO_X", label: "Raio-X", defaultCategory: "imaging" },
  { code: "ULTRASSONOGRAFIA", label: "Ultrassonografia", defaultCategory: "imaging" },
  { code: "RESSONANCIA_MAGNETICA", label: "Ressonância Magnética", defaultCategory: "imaging" },
  { code: "TOMOGRAFIA", label: "Tomografia", defaultCategory: "imaging" },
  { code: "ECG_ECOCARDIOGRAMA", label: "Eletrocardiograma / Ecocardiograma", defaultCategory: "imaging" },
  { code: "AUDIOMETRIA_BERA", label: "Audiometria / BERA", defaultCategory: "clinical_report" },
  { code: "LAUDO_RELATORIO", label: "Laudo Médico / Relatório Terapêutico", defaultCategory: "clinical_report" },
  { code: "OUTRO", label: "Outro", defaultCategory: "lab" }
] as const;

export const DEFAULT_LABS: readonly { name: string; type: "lab" | "imaging_center" | "hospital" | "clinic" }[] = [
  { name: "Fleury", type: "lab" },
  { name: "Delboni", type: "lab" },
  { name: "Lavoisier", type: "lab" },
  { name: "Sabin", type: "lab" },
  { name: "Dasa", type: "lab" },
  { name: "Hermes Pardini", type: "lab" },
  { name: "Rede Pública / SUS", type: "clinic" }
] as const;

export const FAMILY_HISTORY_CONDITIONS = [
  { code: "DIABETES", label: "Diabetes" },
  { code: "HIPERTENSAO", label: "Hipertensão" },
  { code: "CARDIOPATIA", label: "Cardiopatia" },
  { code: "CANCER", label: "Câncer" },
  { code: "TIREOIDE", label: "Tireoide" },
  { code: "ASMA_ALERGIA", label: "Asma / Alergia" },
  { code: "AUTOIMUNE", label: "Autoimune" },
  { code: "HEMATOLOGICA", label: "Hematológica" },
  { code: "NEUROLOGICA", label: "Neurológica" },
  { code: "SAUDE_MENTAL", label: "Saúde Mental" },
  { code: "OUTRA", label: "Outra" }
] as const;

export const KINSHIP_DEGREES = [
  "Pai",
  "Mãe",
  "Irmão(ã)",
  "Avô Materno",
  "Avó Materna",
  "Avô Paterno",
  "Avó Paterna",
  "Tio(a) Materno(a)",
  "Tio(a) Paterno(a)",
  "Outro"
] as const;

export const FAMILY_LINEAGES = [
  { value: "maternal", label: "Lado Materno (Mãe)", shortLabel: "Lado Materno" },
  { value: "paternal", label: "Lado Paterno (Pai)", shortLabel: "Lado Paterno" },
  { value: "direct", label: "Não se aplica / Direto", shortLabel: "Direto" }
] as const;

export type FamilyLineage = (typeof FAMILY_LINEAGES)[number]["value"];

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp"
] as const;

export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_BATCH_UPLOAD_FILES = 10;

export const NON_DIAGNOSTIC_DISCLAIMER =
  "Este software tem finalidade estritamente organizacional. Ele não realiza diagnóstico médico, não interpreta exames clinicamente e não substitui orientação de profissionais de saúde.";
