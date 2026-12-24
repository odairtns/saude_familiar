import type {
  Appointment,
  AuditLog,
  Exam,
  ExamResult,
  Family,
  FamilyHistoryItem,
  FamilyInvite,
  HealthDocument,
  HealthProfile,
  Lab,
  Medication,
  Professional,
  SurgeryHospitalization,
  Vaccine
} from "../schemas/index.js";

export interface DemoStoreState {
  families: Family[];
  invites: Record<string, FamilyInvite[]>;
  profiles: Record<string, HealthProfile[]>;
  professionals: Record<string, Professional[]>;
  labs: Record<string, Lab[]>;
  exams: Record<string, Exam[]>;
  examResults: Record<string, ExamResult[]>;
  medications: Record<string, Medication[]>;
  vaccines: Record<string, Vaccine[]>;
  appointments: Record<string, Appointment[]>;
  surgeriesHospitalizations: Record<string, SurgeryHospitalization[]>;
  familyHistory: Record<string, FamilyHistoryItem[]>;
  documents: Record<string, HealthDocument[]>;
  auditLogs: Record<string, AuditLog[]>;
}

export const DEMO_USER = {
  uid: "demo_user_admin",
  displayName: "Responsável Demonstração",
  email: "demo@saudefamiliar.local"
};

export function createDemoSeedState(): DemoStoreState {
  const now = "2026-12-20T10:00:00.000Z";
  const familyId = "fam_demo_01";
  const childProfileId = "prof_demo_child";
  const adultProfileId = "prof_demo_adult";

  const family: Family = {
    id: familyId,
    name: "Família Exemplo",
    createdBy: DEMO_USER.uid,
    memberIds: [DEMO_USER.uid, "demo_user_editor"],
    members: {
      [DEMO_USER.uid]: {
        role: "admin",
        displayName: DEMO_USER.displayName,
        email: DEMO_USER.email,
        joinedAt: now
      },
      demo_user_editor: {
        role: "editor",
        displayName: "Segundo Responsável (Demo)",
        email: "coresponsavel@saudefamiliar.local",
        joinedAt: now
      }
    },
    createdAt: now,
    updatedAt: now
  };

  const profiles: HealthProfile[] = [
    {
      id: childProfileId,
      familyId,
      profileType: "child",
      name: "Lucas Exemplo",
      birthDate: "2022-05-14",
      relationship: "Filho(a)",
      sex: "Masculino",
      bloodType: "O+",
      allergies: ["Dipirona", "Proteína do leite (leve)"],
      chronicConditions: ["Hipotireoidismo congênito", "Rinite alérgica"],
      emergencyContact: {
        name: "Camila Exemplo",
        phone: "(11) 99999-0001",
        relationship: "Mãe"
      },
      perinatalHistory: {
        gestation: {
          gestationWeeks: 38,
          complications: "Diabetes gestacional controlada com dieta.",
          prenatalNotes: "Pré-natal completo sem internações."
        },
        birth: {
          birthType: "cesarea",
          birthWeightGrams: 3120,
          birthLengthCm: 48.5,
          headCircumferenceCm: 34.0,
          apgar1: 8,
          apgar5: 9,
          neededNicu: false,
          nicuNotes: "",
          neonatalScreenings: {
            pezinho: "Alteração inicial de TSH confirmada em recoleta",
            orelhinha: "Normal bilateral",
            coracaozinho: "Normal",
            olhinho: "Reflexo vermelho presente"
          }
        }
      },
      showPerinatalInSummary: true,
      notes: "Acompanhamento multidisciplinar com pediatra, endócrino e fonoaudiologia.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: adultProfileId,
      familyId,
      profileType: "adult",
      name: "Camila Exemplo",
      birthDate: "1990-08-22",
      relationship: "Titular (Eu)",
      sex: "Feminino",
      bloodType: "A+",
      allergies: ["Nenhuma alergia conhecida"],
      chronicConditions: ["Enxaqueca episódica"],
      emergencyContact: {
        name: "Rafael Exemplo",
        phone: "(11) 99999-0002",
        relationship: "Cônjuge / Parceiro(a)"
      },
      perinatalHistory: null,
      showPerinatalInSummary: false,
      notes: "Check-up anual em dia.",
      createdAt: now,
      updatedAt: now
    }
  ];

  const professionals: Professional[] = [
    {
      id: "spec_01",
      category: "medical",
      name: "Dra. Marina Fictícia",
      specialty: "Pediatra",
      registryType: "CRM",
      registryNumber: "123456-SP",
      phone: "(11) 3000-1001",
      whatsapp: "5511999991001",
      email: "marina@clinicaexemplo.local",
      address: "Av. Exemplo, 400 - Sala 12",
      rating: 5,
      notes: "Pediatra principal desde o nascimento.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "spec_02",
      category: "medical",
      name: "Dr. Carlos Exemplo",
      specialty: "Endocrinologista",
      registryType: "CRM",
      registryNumber: "234567-SP",
      phone: "(11) 3000-1002",
      whatsapp: "5511999991002",
      email: "carlos@endocrinoexemplo.local",
      address: "Rua Saúde, 150",
      rating: 5,
      notes: "Acompanha TSH e T4 Livre semestralmente.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "spec_03",
      category: "therapy",
      name: "Ft. Ana Terapeuta",
      specialty: "Fonoaudiologia",
      registryType: "CRFa",
      registryNumber: "2-19876",
      phone: "(11) 3000-1003",
      whatsapp: "5511999991003",
      email: "ana@fonoexemplo.local",
      address: "Clínica Integrar - Sala 5",
      rating: 5,
      notes: "Sessões semanais às terças-feiras.",
      createdAt: now,
      updatedAt: now
    }
  ];

  const labs: Lab[] = [
    { id: "lab_01", name: "Fleury", type: "lab", notes: "Unidade Paraíso", createdAt: now, updatedAt: now },
    { id: "lab_02", name: "Delboni", type: "lab", notes: "Unidade Vila Mariana", createdAt: now, updatedAt: now },
    { id: "lab_03", name: "Sabin", type: "lab", notes: "", createdAt: now, updatedAt: now }
  ];

  const exams: Exam[] = [
    {
      id: "exam_01",
      profileId: childProfileId,
      professionalId: "spec_02",
      professionalName: "Dr. Carlos Exemplo",
      labId: "lab_01",
      labName: "Fleury",
      category: "lab",
      examTypeCode: "PERFIL_TIREOIDIANO",
      examTypeLabel: "Perfil Tireoidiano (TSH / T4 Livre)",
      title: "Controle Tireoidiano + Ferritina (Jan/2026)",
      examDate: "2026-01-18",
      summary: "TSH levemente acima da referência; ajuste acompanhado pelo endocrinologista.",
      notes: "Coleta em jejum de 4 horas.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "exam_02",
      profileId: childProfileId,
      professionalId: "spec_02",
      professionalName: "Dr. Carlos Exemplo",
      labId: "lab_01",
      labName: "Fleury",
      category: "lab",
      examTypeCode: "PERFIL_TIREOIDIANO",
      examTypeLabel: "Perfil Tireoidiano (TSH / T4 Livre)",
      title: "Controle Tireoidiano + Vitaminas (Jul/2026)",
      examDate: "2026-07-12",
      summary: "TSH normalizado dentro da faixa; Vitamina D adequada.",
      notes: "",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "exam_03",
      profileId: childProfileId,
      professionalId: "spec_02",
      professionalName: "Dr. Carlos Exemplo",
      labId: "lab_02",
      labName: "Delboni",
      category: "lab",
      examTypeCode: "PERFIL_TIREOIDIANO",
      examTypeLabel: "Perfil Tireoidiano (TSH / T4 Livre)",
      title: "Controle Tireoidiano + Ferritina (Nov/2026)",
      examDate: "2026-11-20",
      summary: "TSH estável; Ferritina levemente baixa para revisar em consulta.",
      notes: "",
      createdAt: now,
      updatedAt: now
    }
  ];

  const examResults: ExamResult[] = [
    {
      id: "res_01",
      examId: "exam_01",
      profileId: childProfileId,
      labId: "lab_01",
      labName: "Fleury",
      biomarkerCode: "TSH",
      biomarkerStandardName: "TSH",
      rawName: "TSH Ultra-sensível",
      valueNumeric: 5.4,
      valueText: "5,40",
      unit: "µUI/mL",
      refMin: 0.7,
      refMax: 4.5,
      isOutOfRange: true,
      measuredAt: "2026-01-18",
      createdAt: now
    },
    {
      id: "res_02",
      examId: "exam_02",
      profileId: childProfileId,
      labId: "lab_01",
      labName: "Fleury",
      biomarkerCode: "TSH",
      biomarkerStandardName: "TSH",
      rawName: "Hormônio Tireoestimulante (TSH)",
      valueNumeric: 2.8,
      valueText: "2,80",
      unit: "µUI/mL",
      refMin: 0.7,
      refMax: 4.5,
      isOutOfRange: false,
      measuredAt: "2026-07-12",
      createdAt: now
    },
    {
      id: "res_03",
      examId: "exam_03",
      profileId: childProfileId,
      labId: "lab_02",
      labName: "Delboni",
      biomarkerCode: "TSH",
      biomarkerStandardName: "TSH",
      rawName: "TSH",
      valueNumeric: 2.35,
      valueText: "2,35",
      unit: "µUI/mL",
      refMin: 0.7,
      refMax: 4.5,
      isOutOfRange: false,
      measuredAt: "2026-11-20",
      createdAt: now
    },
    {
      id: "res_04",
      examId: "exam_03",
      profileId: childProfileId,
      labId: "lab_02",
      labName: "Delboni",
      biomarkerCode: "FERRITINA",
      biomarkerStandardName: "Ferritina",
      rawName: "Ferritina Sérica",
      valueNumeric: 18,
      valueText: "18",
      unit: "ng/mL",
      refMin: 25,
      refMax: 140,
      isOutOfRange: true,
      measuredAt: "2026-11-20",
      createdAt: now
    },
    {
      id: "res_05",
      examId: "exam_02",
      profileId: childProfileId,
      labId: "lab_01",
      labName: "Fleury",
      biomarkerCode: "VITAMINA_D",
      biomarkerStandardName: "Vitamina D (25-OH)",
      rawName: "25-Hidroxivitamina D",
      valueNumeric: 36,
      valueText: "36",
      unit: "ng/mL",
      refMin: 20,
      refMax: 60,
      isOutOfRange: false,
      measuredAt: "2026-07-12",
      createdAt: now
    }
  ];

  const medications: Medication[] = [
    {
      id: "med_01",
      profileId: childProfileId,
      professionalId: "spec_02",
      professionalName: "Dr. Carlos Exemplo",
      name: "Levotiroxina Sódica",
      dosage: "25 mcg",
      frequency: "1x ao dia em jejum",
      startDate: "2026-02-01",
      endDate: "",
      isActive: true,
      sideEffects: "Sem reações adversas relatadas.",
      notes: "Aguardar 30 minutos antes do café da manhã.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "med_02",
      profileId: childProfileId,
      professionalId: "spec_01",
      professionalName: "Dra. Marina Fictícia",
      name: "Anti-histamínico Exemplo",
      dosage: "2,5 mL",
      frequency: "1x à noite por 7 dias",
      startDate: "2026-09-10",
      endDate: "2026-09-17",
      isActive: false,
      sideEffects: "Causou sonolência leve nos primeiros 3 dias.",
      notes: "Usado durante crise de rinite.",
      createdAt: now,
      updatedAt: now
    }
  ];

  const vaccines: Vaccine[] = [
    {
      id: "vac_01",
      profileId: childProfileId,
      name: "Tríplice Viral (SCR)",
      dose: "2ª dose / Reforço",
      appliedDate: "2023-08-20",
      nextDoseDate: "2027-01-10",
      lot: "LOT-EX-991",
      manufacturer: "Bio-Manguinhos",
      location: "UBS Exemplo",
      notes: "Sem febre após aplicação.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "vac_02",
      profileId: childProfileId,
      name: "Influenza (Gripe)",
      dose: "Dose anual 2026",
      appliedDate: "2026-04-15",
      nextDoseDate: "2027-04-15",
      lot: "FLU-2026-04",
      manufacturer: "Instituto Butantan",
      location: "Clínica Vacina Exemplo",
      notes: "",
      createdAt: now,
      updatedAt: now
    }
  ];

  const appointments: Appointment[] = [
    {
      id: "appt_01",
      profileId: childProfileId,
      professionalId: "spec_02",
      professionalName: "Dr. Carlos Exemplo",
      startsAt: "2027-01-15T14:30",
      location: "Rua Saúde, 150",
      reason: "Revisão de TSH e Ferritina",
      conductSummary: "",
      status: "scheduled",
      notes: "Levar exames de Nov/2026.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "appt_02",
      profileId: childProfileId,
      professionalId: "spec_01",
      professionalName: "Dra. Marina Fictícia",
      startsAt: "2026-10-05T10:00",
      location: "Av. Exemplo, 400",
      reason: "Puericultura semestral",
      conductSummary: "Crescimento adequado; manter acompanhamento fonoaudiológico.",
      status: "completed",
      notes: "",
      createdAt: now,
      updatedAt: now
    }
  ];

  const surgeriesHospitalizations: SurgeryHospitalization[] = [
    {
      id: "sh_01",
      profileId: childProfileId,
      professionalId: "spec_01",
      professionalName: "Dra. Marina Fictícia",
      type: "hospitalization",
      title: "Observação por bronquiolite viral",
      startDate: "2023-06-02",
      endDate: "2023-06-04",
      hospital: "Hospital Infantil Exemplo",
      reason: "Desconforto respiratório leve necessitando inalação",
      complications: "Nenhuma complicação.",
      summary: "Alta em bom estado geral após 48h de suporte.",
      notes: "",
      createdAt: now,
      updatedAt: now
    }
  ];

  const familyHistory: FamilyHistoryItem[] = [
    {
      id: "fh_01",
      profileId: childProfileId,
      conditionCode: "TIREOIDE",
      conditionLabel: "Tireoide",
      kinshipDegree: "Avó Materna",
      notes: "Hipotireoidismo em tratamento contínuo.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "fh_02",
      profileId: childProfileId,
      conditionCode: "HIPERTENSAO",
      conditionLabel: "Hipertensão",
      kinshipDegree: "Avô Paterno",
      notes: "Controlada com medicação.",
      createdAt: now,
      updatedAt: now
    },
    {
      id: "fh_03",
      profileId: adultProfileId,
      conditionCode: "TIREOIDE",
      conditionLabel: "Tireoide",
      kinshipDegree: "Mãe",
      notes: "Hipotireoidismo.",
      createdAt: now,
      updatedAt: now
    }
  ];

  return {
    families: [family],
    invites: { [familyId]: [] },
    profiles: { [familyId]: profiles },
    professionals: { [familyId]: professionals },
    labs: { [familyId]: labs },
    exams: { [familyId]: exams },
    examResults: { [familyId]: examResults },
    medications: { [familyId]: medications },
    vaccines: { [familyId]: vaccines },
    appointments: { [familyId]: appointments },
    surgeriesHospitalizations: { [familyId]: surgeriesHospitalizations },
    familyHistory: { [familyId]: familyHistory },
    documents: { [familyId]: [] },
    auditLogs: {
      [familyId]: [
        {
          id: "audit_demo_01",
          userId: DEMO_USER.uid,
          action: "create",
          entity: "family",
          entityId: familyId,
          createdAt: now
        }
      ]
    }
  };
}
